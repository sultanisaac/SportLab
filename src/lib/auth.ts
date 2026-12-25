import crypto from "crypto";
import { cookies, headers } from "next/headers";
import { db } from "./redis";
import { Player, SessionData, UserRole } from "./types";

export const SESSION_COOKIE_NAME = "sportlab_session";
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export async function createSession(player: Player): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const session: SessionData = {
    userId: player.id,
    role: player.role,
    email: player.email,
    name: player.name,
  };
  await db.set(`sportlab:session:${token}`, session, { ex: SESSION_TTL_SECONDS });
  return token;
}

async function isSecureRequest(): Promise<boolean> {
  if (process.env.VERCEL === "1") return true;
  try {
    const h = await headers();
    const proto = h.get("x-forwarded-proto");
    if (proto === "https") return true;
    const host = h.get("host") || "";
    if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) return false;
  } catch {
    // Fallback
  }
  return process.env.NODE_ENV === "production";
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  const secure = await isSecureRequest();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const secure = await isSecureRequest();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await db.del(`sportlab:session:${token}`);
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const session = await db.get<SessionData>(`sportlab:session:${token}`);
  return session;
}

export async function getCurrentPlayer(): Promise<Player | null> {
  const session = await getCurrentSession();
  if (!session) return null;
  return await db.get<Player>(`sportlab:player:${session.userId}`);
}

export async function requireAuth(allowedRoles?: UserRole[]): Promise<
  | { ok: true; session: SessionData; player: Player }
  | { ok: false; status: number; error: string }
> {
  const session = await getCurrentSession();
  if (!session) {
    return { ok: false, status: 401, error: "Authentication required" };
  }
  const player = await db.get<Player>(`sportlab:player:${session.userId}`);
  if (!player) {
    return { ok: false, status: 401, error: "Session user not found" };
  }
  if (allowedRoles && !allowedRoles.includes(player.role)) {
    return { ok: false, status: 403, error: "Insufficient permissions" };
  }
  return { ok: true, session, player };
}

export async function requirePlayer() {
  return requireAuth(["player", "staff", "admin"]);
}

export async function requireStaff() {
  return requireAuth(["staff", "admin"]);
}

export async function requireAdmin() {
  return requireAuth(["admin"]);
}

