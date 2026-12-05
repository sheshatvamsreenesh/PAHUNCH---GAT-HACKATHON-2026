import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, userForToken } from "@/server/auth";
import { getDb } from "@/server/db";
import { writeDomainSeed } from "@/server/seed";

export const runtime = "nodejs";

/** Restore all domain data to the synthetic seed. Admins only; user accounts are kept. */
export async function POST(req: NextRequest) {
  const user = userForToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!user || user.role !== "admin" || user.status !== "active")
    return NextResponse.json({ error: "Only a signed-in Pahunch admin can reset the demo data." }, { status: 403 });
  writeDomainSeed(getDb());
  return NextResponse.json({ ok: true });
}
