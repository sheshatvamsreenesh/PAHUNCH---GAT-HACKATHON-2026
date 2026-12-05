import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { generateReminders } from "@/server/reminders";

export const runtime = "nodejs";

/**
 * Scheduled job: create due in-app test reminders for every hospital with an approved rule.
 * Idempotent (safe to call repeatedly), state is in SQLite (survives restarts).
 * Protected by CRON_SECRET: `Authorization: Bearer <CRON_SECRET>`. Disabled when CRON_SECRET is unset.
 * Example (system cron, daily 08:30 IST):
 *   30 8 * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://<host>/api/jobs/reminders
 */
export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Reminder job is disabled: set CRON_SECRET." }, { status: 503 });
  const given = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const ok = given.length === secret.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  // Testing only: PAHUNCH_ALLOW_JOB_DATE=1 lets ?date=YYYY-MM-DD run the job "as of" another day.
  const date = req.nextUrl.searchParams.get("date");
  if (date && process.env.PAHUNCH_ALLOW_JOB_DATE === "1" && /^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json(generateReminders({}, date));
  return NextResponse.json(generateReminders());
}
