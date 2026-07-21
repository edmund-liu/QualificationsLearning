import crypto from "crypto";
import { promises as fs } from "fs";
import path from "path";
import type { NextRequest } from "next/server";

/**
 * Learner accounts for the portal, signed in with Google.
 *
 * Users are stored in data/users.json (gitignored). Sessions are a compact
 * signed token in an httpOnly cookie — HMAC keyed by AUTH_SECRET (falls back
 * to a key derived from ADMIN_PASSWORD so the portal works out of the box).
 */

export const SESSION_COOKIE = "portal_session";
const SESSION_DAYS = 30;

export interface Purchase {
  /** "course" | "bundle" — what was bought. */
  type: "course" | "bundle";
  /** Course id or pillar id. */
  refId: string;
  at: string;
}

export interface PortalUser {
  /** Google account id (the `sub` claim). */
  id: string;
  email: string;
  name: string;
  picture?: string;
  createdAt: string;
  purchases: Purchase[];
  subscription?: {
    active: boolean;
    stripeSubscriptionId?: string;
    since?: string;
  };
}

const USERS_PATH = path.join(process.cwd(), "data", "users.json");

export async function loadUsers(): Promise<PortalUser[]> {
  try {
    const raw = await fs.readFile(USERS_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.users) ? parsed.users : [];
  } catch {
    return [];
  }
}

export async function saveUsers(users: PortalUser[]): Promise<void> {
  await fs.mkdir(path.dirname(USERS_PATH), { recursive: true });
  await fs.writeFile(USERS_PATH, JSON.stringify({ users }, null, 2), "utf-8");
}

export async function upsertUser(
  profile: Pick<PortalUser, "id" | "email" | "name" | "picture">
): Promise<PortalUser> {
  const users = await loadUsers();
  let user = users.find((u) => u.id === profile.id);
  if (user) {
    user.email = profile.email;
    user.name = profile.name;
    user.picture = profile.picture;
  } else {
    user = {
      ...profile,
      createdAt: new Date().toISOString(),
      purchases: [],
    };
    users.push(user);
  }
  await saveUsers(users);
  return user;
}

export async function getUserById(id: string): Promise<PortalUser | null> {
  const users = await loadUsers();
  return users.find((u) => u.id === id) ?? null;
}

export async function updateUser(
  id: string,
  mutate: (user: PortalUser) => void
): Promise<PortalUser | null> {
  const users = await loadUsers();
  const user = users.find((u) => u.id === id);
  if (!user) return null;
  mutate(user);
  await saveUsers(users);
  return user;
}

// ---- Session tokens -------------------------------------------------------

function secret(): Buffer {
  const s = process.env.AUTH_SECRET || `portal:${process.env.ADMIN_PASSWORD || "admin"}`;
  return crypto.createHash("sha256").update(s).digest();
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Date.now() + SESSION_DAYS * 86400_000 })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string): string | null {
  const dot = token.lastIndexOf(".");
  if (dot < 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = sign(payload);
  if (
    sig.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  ) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof data.uid !== "string" || typeof data.exp !== "number") return null;
    if (Date.now() > data.exp) return null;
    return data.uid;
  } catch {
    return null;
  }
}

export async function sessionUser(req: NextRequest): Promise<PortalUser | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const uid = verifySessionToken(token);
  if (!uid) return null;
  return getUserById(uid);
}

/** Read the session from a server component (next/headers cookie store). */
export async function sessionUserFromCookie(
  token: string | undefined
): Promise<PortalUser | null> {
  if (!token) return null;
  const uid = verifySessionToken(token);
  if (!uid) return null;
  return getUserById(uid);
}
