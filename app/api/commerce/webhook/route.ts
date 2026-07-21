import { NextRequest, NextResponse } from "next/server";
import { verifyStripeSignature } from "@/lib/portal/commerce";
import { updateUser } from "@/lib/portal/users";

export const runtime = "nodejs";

/**
 * Stripe webhook: fulfils purchases after payment. Point a Stripe webhook at
 * /api/commerce/webhook with events checkout.session.completed and
 * customer.subscription.deleted, and set STRIPE_WEBHOOK_SECRET.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 501 });
  }

  const payload = await req.text();
  if (!verifyStripeSignature(payload, req.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: {
    type?: string;
    data?: { object?: Record<string, unknown> };
  };
  try {
    event = JSON.parse(payload);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const obj = event.data?.object ?? {};

  if (event.type === "checkout.session.completed") {
    const metadata = (obj.metadata ?? {}) as Record<string, string>;
    const { userId, type, refId } = metadata;
    if (userId && type === "subscription") {
      await updateUser(userId, (u) => {
        u.subscription = {
          active: true,
          stripeSubscriptionId:
            typeof obj.subscription === "string" ? obj.subscription : undefined,
          since: new Date().toISOString(),
        };
      });
    } else if (userId && (type === "course" || type === "bundle") && refId) {
      await updateUser(userId, (u) => {
        if (!u.purchases.some((p) => p.type === type && p.refId === refId)) {
          u.purchases.push({ type, refId, at: new Date().toISOString() });
        }
      });
    }
  }

  if (event.type === "customer.subscription.deleted") {
    const metadata = (obj.metadata ?? {}) as Record<string, string>;
    if (metadata.userId) {
      await updateUser(metadata.userId, (u) => {
        if (u.subscription) u.subscription.active = false;
      });
    }
  }

  return NextResponse.json({ received: true });
}
