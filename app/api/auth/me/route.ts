import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, sessionUser } from "@/lib/portal/users";

export const runtime = "nodejs";

/** Current learner session (public: purchases summarised, no internal ids). */
export async function GET(req: NextRequest) {
  const user = await sessionUser(req);
  if (!user) return NextResponse.json({ user: null });
  return NextResponse.json({
    user: {
      name: user.name,
      email: user.email,
      picture: user.picture,
      purchases: user.purchases.map((p) => ({ type: p.type, refId: p.refId })),
      subscribed: user.subscription?.active === true,
    },
    googleConfigured: Boolean(process.env.GOOGLE_CLIENT_ID),
  });
}

/** Sign out. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
