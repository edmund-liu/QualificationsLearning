import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, createSessionToken, upsertUser } from "@/lib/portal/users";

export const runtime = "nodejs";

/** Completes Google Sign-In: exchanges the code, upserts the learner, sets the session cookie. */
export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const cookieState = req.cookies.get("portal_oauth_state")?.value;

  const fail = (reason: string) =>
    NextResponse.redirect(new URL(`/portal?auth_error=${encodeURIComponent(reason)}`, req.nextUrl.origin));

  if (!clientId || !clientSecret) return fail("not_configured");
  if (!code || !state || !cookieState || state !== cookieState) return fail("state_mismatch");

  const redirectUri = new URL("/api/auth/google/callback", req.nextUrl.origin).toString();

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return fail("token_exchange_failed");
  const tokens = (await tokenRes.json()) as { access_token?: string };
  if (!tokens.access_token) return fail("no_access_token");

  const infoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  if (!infoRes.ok) return fail("userinfo_failed");
  const info = (await infoRes.json()) as {
    sub?: string;
    email?: string;
    name?: string;
    picture?: string;
  };
  if (!info.sub || !info.email) return fail("incomplete_profile");

  const user = await upsertUser({
    id: info.sub,
    email: info.email,
    name: info.name || info.email,
    picture: info.picture,
  });

  const res = NextResponse.redirect(new URL("/portal", req.nextUrl.origin));
  res.cookies.set(SESSION_COOKIE, createSessionToken(user.id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 86400,
  });
  res.cookies.set("portal_oauth_state", "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
