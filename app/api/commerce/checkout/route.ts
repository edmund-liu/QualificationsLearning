import { NextRequest, NextResponse } from "next/server";
import { createCheckout, stripeConfigured } from "@/lib/portal/commerce";
import { loadPortal } from "@/lib/portal/store";
import { sessionUser } from "@/lib/portal/users";

export const runtime = "nodejs";

/** Starts a Stripe Checkout for a course, pillar bundle, or subscription. */
export async function POST(req: NextRequest) {
  const user = await sessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Sign in to purchase" }, { status: 401 });
  }
  if (!stripeConfigured()) {
    return NextResponse.json(
      { error: "Payments are not configured yet. Set STRIPE_SECRET_KEY." },
      { status: 501 }
    );
  }

  let body: { type?: unknown; refId?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const type = body.type;
  if (type !== "course" && type !== "bundle" && type !== "subscription") {
    return NextResponse.json({ error: "Invalid purchase type" }, { status: 400 });
  }

  const data = await loadPortal();
  if (!data.commerce.enabled) {
    return NextResponse.json({ error: "Selling is not enabled" }, { status: 400 });
  }

  try {
    const url = await createCheckout(data, {
      type,
      refId: typeof body.refId === "string" ? body.refId : "",
      userId: user.id,
      origin: req.nextUrl.origin,
    });
    return NextResponse.json({ url });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Checkout failed" },
      { status: 400 }
    );
  }
}
