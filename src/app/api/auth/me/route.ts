import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, userForToken } from "@/server/auth";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const user = userForToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user: { name: user.name, email: user.email, role: user.role, status: user.status } });
}
