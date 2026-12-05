import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, userForToken } from "@/server/auth";
import { runAs, type Role } from "@/server/context";
import * as admin from "@/server/services/admin";
import * as hospital from "@/server/services/hospital";
import * as patient from "@/server/services/patient";
import { ApiError } from "@/server/services/store";

export const runtime = "nodejs";

/** Each portal's service module. Only its exported functions are callable, and only by that role. */
const SERVICES: Record<Role, Record<string, unknown>> = { patient, hospital, admin };
const MAX_BODY = 1_000_000;

const fail = (status: number, error: string, code: string) => NextResponse.json({ error, code }, { status });

export async function POST(req: NextRequest, ctx: { params: Promise<{ portal: string; fn: string }> }) {
  const { portal, fn } = await ctx.params;
  if (!(portal in SERVICES)) return fail(404, "Unknown API", "not_found");
  const service = SERVICES[portal as Role];
  const handler = Object.prototype.hasOwnProperty.call(service, fn) ? service[fn] : undefined;
  if (typeof handler !== "function") return fail(404, "Unknown API", "not_found");

  const user = userForToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return fail(401, "Please sign in.", "unauthenticated");
  if (user.status !== "active")
    return fail(403, user.status === "pending" ? "Your account is waiting for approval by the Pahunch team." : "Your account is suspended.", "inactive");
  if (user.role !== portal) return fail(403, "You do not have access to this portal.", "forbidden");

  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return fail(413, "Request too large", "too_large");
  const body = (await req.json().catch(() => null)) as { args?: unknown } | null;
  if (!body || !Array.isArray(body.args) || body.args.length > 6) return fail(400, "Invalid request", "bad_request");

  try {
    const { result, mutated } = await runAs(user, () => Promise.resolve((handler as (...a: unknown[]) => unknown)(...body.args as unknown[])));
    const res = NextResponse.json({ data: result ?? null });
    if (mutated) res.headers.set("x-pahunch-mutated", "1");
    return res;
  } catch (e) {
    if (e instanceof ApiError) return fail(e.status, e.message, e.code);
    const message = e instanceof Error ? e.message : "Unexpected error";
    // Known service-level validation errors are plain Errors with user-facing text.
    if (/not found|must|required|invalid|choose|enter/i.test(message)) return fail(400, message, "bad_request");
    console.error(`[rpc] ${portal}.${fn} failed`, e);
    return fail(500, "Something went wrong on the server.", "server_error");
  }
}
