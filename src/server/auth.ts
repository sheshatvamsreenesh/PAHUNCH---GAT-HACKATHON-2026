/**
 * Authentication: scrypt password hashing, opaque session tokens stored
 * hashed in SQLite, delivered as an httpOnly cookie.
 */
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";
import type { AuthUser, Role } from "./context";

export const SESSION_COOKIE = "pahunch_session";
const SESSION_DAYS = 7;
const SCRYPT = { N: 16384, r: 8, p: 1 };

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, SCRYPT);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltB64, hashB64] = stored.split("$");
  if (scheme !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = crypto.scryptSync(password, Buffer.from(saltB64, "base64"), expected.length, SCRYPT);
  return crypto.timingSafeEqual(actual, expected);
}

const tokenHash = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

export interface UserRow {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: AuthUser["status"];
  patient_id: string | null;
  staff_id: string | null;
  hospital_id: string | null;
  password_hash: string;
  created_at: string;
  last_login_at: string | null;
}

export function toAuthUser(r: UserRow): AuthUser {
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    role: r.role,
    status: r.status,
    patientId: r.patient_id,
    staffId: r.staff_id,
    hospitalId: r.hospital_id,
  };
}

export function findUserByEmail(email: string): UserRow | undefined {
  return getDb().prepare("SELECT * FROM users WHERE email = ?").get(email.trim()) as UserRow | undefined;
}

export function createSession(userId: string): { token: string; expires: Date } {
  const token = crypto.randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString());
  db.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)").run(
    tokenHash(token),
    userId,
    new Date().toISOString(),
    expires.toISOString(),
  );
  db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(new Date().toISOString(), userId);
  return { token, expires };
}

export function destroySession(token: string | undefined) {
  if (token) getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash(token));
}

export function userForToken(token: string | undefined): AuthUser | null {
  if (!token) return null;
  const row = getDb()
    .prepare("SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?")
    .get(tokenHash(token), new Date().toISOString()) as UserRow | undefined;
  return row ? toAuthUser(row) : null;
}

/** For server components and route handlers. */
export async function getSessionUser(): Promise<AuthUser | null> {
  const jar = await cookies();
  return userForToken(jar.get(SESSION_COOKIE)?.value);
}

export function sessionCookieOptions(expires: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "true",
    path: "/",
    expires,
  };
}
