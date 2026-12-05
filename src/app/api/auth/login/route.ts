import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, createSession, findUserByEmail, sessionCookieOptions, toAuthUser, verifyPassword } from "@/server/auth";
import { rateLimit } from "@/server/rateLimit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`login:${ip}:${email}`, 8, 60_000))
    return NextResponse.json({ error: "Too many attempts. Wait a minute and try again." }, { status: 429 });

  const row = findUserByEmail(email);
  // Same message whether the email exists or not.
  if (!row || !verifyPassword(password, row.password_hash))
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  if (row.status === "suspended") return NextResponse.json({ error: "This account is suspended. Contact the Pahunch team." }, { status: 403 });
  if (row.status === "pending")
    return NextResponse.json({ error: "Your account is waiting for approval by the Pahunch team." }, { status: 403 });

  const { token, expires } = createSession(row.id);
  const user = toAuthUser(row);
  const res = NextResponse.json({ user: { name: user.name, email: user.email, role: user.role }, redirect: `/${user.role}` });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(expires));
  return res;
}
