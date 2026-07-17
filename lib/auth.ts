import crypto from "crypto";
import type { NextRequest } from "next/server";

/**
 * Minimal cookie-based admin auth.
 *
 * The admin password comes from the ADMIN_PASSWORD environment variable
 * (default "admin" — the panel shows a warning until it is changed).
 * The session cookie holds an HMAC derived from the password, so changing
 * the password invalidates existing sessions.
 */

export const ADMIN_COOKIE = "ai_admin_token";

function adminPassword(): string {
  return process.env.ADMIN_PASSWORD || "admin";
}

export function isDefaultPassword(): boolean {
  return adminPassword() === "admin";
}

export function sessionToken(): string {
  return crypto
    .createHmac("sha256", adminPassword())
    .update("ai-employee-admin-session-v1")
    .digest("hex");
}

export function checkPassword(candidate: string): boolean {
  const a = crypto.createHash("sha256").update(candidate).digest();
  const b = crypto.createHash("sha256").update(adminPassword()).digest();
  return crypto.timingSafeEqual(a, b);
}

export function isAuthed(req: NextRequest): boolean {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  const expected = sessionToken();
  if (token.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}
