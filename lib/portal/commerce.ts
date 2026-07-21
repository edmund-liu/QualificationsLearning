import crypto from "crypto";
import type { Course, PortalData } from "./types";
import type { PortalUser } from "./users";

/**
 * Selling logic. Three models — one-time course purchase, pillar bundle,
 * site-wide subscription — each independently switchable from the backend.
 * Payments run through Stripe Checkout, called via plain REST so no SDK
 * dependency is needed; set STRIPE_SECRET_KEY (and STRIPE_WEBHOOK_SECRET
 * for fulfilment) to go live.
 */

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function courseIsPaid(data: PortalData, course: Course): boolean {
  return (
    data.commerce.enabled &&
    typeof course.priceCents === "number" &&
    course.priceCents > 0
  );
}

/** Can this (possibly anonymous) learner watch this course's lessons? */
export function hasAccess(
  data: PortalData,
  course: Course,
  user: PortalUser | null
): boolean {
  if (!courseIsPaid(data, course)) return true;
  if (!user) return false;
  if (data.commerce.subscriptionEnabled && user.subscription?.active) return true;
  return user.purchases.some(
    (p) =>
      (p.type === "course" && p.refId === course.id) ||
      (data.commerce.bundlesEnabled &&
        p.type === "bundle" &&
        p.refId === course.pillarId)
  );
}

// ---- Stripe REST helpers --------------------------------------------------

async function stripePost(
  endpoint: string,
  params: Record<string, string>
): Promise<Record<string, unknown>> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Stripe is not configured");
  const res = await fetch(`https://api.stripe.com/v1/${endpoint}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(params),
  });
  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const err = json.error as { message?: string } | undefined;
    throw new Error(err?.message || `Stripe error (${res.status})`);
  }
  return json;
}

export interface CheckoutRequest {
  type: "course" | "bundle" | "subscription";
  refId: string;
  userId: string;
  origin: string;
}

/** Creates a Stripe Checkout Session and returns its redirect URL. */
export async function createCheckout(
  data: PortalData,
  req: CheckoutRequest
): Promise<string> {
  const { commerce } = data;
  let name: string;
  let amount: number;
  let mode: "payment" | "subscription" = "payment";

  if (req.type === "course") {
    const course = data.courses.find((c) => c.id === req.refId);
    if (!course || !commerce.oneTimeEnabled || !courseIsPaid(data, course)) {
      throw new Error("This course is not for sale");
    }
    name = course.title;
    amount = course.priceCents!;
  } else if (req.type === "bundle") {
    const pillar = data.pillars.find((p) => p.id === req.refId);
    if (
      !pillar ||
      !commerce.bundlesEnabled ||
      !pillar.bundlePriceCents ||
      pillar.bundlePriceCents <= 0
    ) {
      throw new Error("This bundle is not for sale");
    }
    name = `${pillar.title} — Full Pillar Bundle`;
    amount = pillar.bundlePriceCents;
  } else {
    if (!commerce.subscriptionEnabled || commerce.subscriptionPriceCents <= 0) {
      throw new Error("Subscriptions are not enabled");
    }
    name = commerce.subscriptionName || "All-Access Membership";
    amount = commerce.subscriptionPriceCents;
    mode = "subscription";
  }

  const params: Record<string, string> = {
    mode,
    success_url: `${req.origin}/portal?purchase=success`,
    cancel_url: `${req.origin}/portal?purchase=cancelled`,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": commerce.currency || "sgd",
    "line_items[0][price_data][unit_amount]": String(amount),
    "line_items[0][price_data][product_data][name]": name,
    "metadata[userId]": req.userId,
    "metadata[type]": req.type,
    "metadata[refId]": req.refId,
  };
  if (mode === "subscription") {
    params["line_items[0][price_data][recurring][interval]"] = "month";
    params["subscription_data[metadata][userId]"] = req.userId;
  }

  const session = await stripePost("checkout/sessions", params);
  if (typeof session.url !== "string") throw new Error("Stripe returned no checkout URL");
  return session.url;
}

/** Verifies a Stripe webhook signature (t=...,v1=... scheme). */
export function verifyStripeSignature(
  payload: string,
  header: string | null,
  secret: string
): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((kv) => kv.split("=") as [string, string])
  );
  const t = parts.t;
  const v1 = parts.v1;
  if (!t || !v1) return false;
  // Reject events older than 5 minutes to limit replay.
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${t}.${payload}`)
    .digest("hex");
  if (v1.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(v1), Buffer.from(expected));
}
