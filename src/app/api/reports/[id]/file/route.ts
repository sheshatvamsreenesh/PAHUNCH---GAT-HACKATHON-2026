import fs from "node:fs";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, userForToken } from "@/server/auth";
import { UPLOAD_DIR, getDb } from "@/server/db";

export const runtime = "nodejs";

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** Download the latest uploaded file of a report: the patient, their hospital, or a Pahunch admin. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = userForToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return fail(401, "Please sign in.");
  if (user.status !== "active") return fail(403, "Account not active.");
  const sql = getDb();
  const owner = sql.prepare("SELECT r.patient_id AS patientId, p.hospital_id AS hospitalId FROM reports r JOIN patients p ON p.id = r.patient_id WHERE r.id = ?").get(id) as
    | { patientId: string; hospitalId: string }
    | undefined;
  if (!owner) return fail(404, "Report not found.");
  const allowed =
    user.role === "admin" ||
    (user.role === "patient" && user.patientId === owner.patientId) ||
    (user.role === "hospital" && user.hospitalId === owner.hospitalId);
  if (!allowed) return fail(404, "Report not found.");
  const up = sql.prepare("SELECT stored_name, original_name, mime FROM uploads WHERE report_id = ? ORDER BY created_at DESC LIMIT 1").get(id) as
    | { stored_name: string; original_name: string; mime: string }
    | undefined;
  const file = up && path.join(/* turbopackIgnore: true */ UPLOAD_DIR, path.basename(up.stored_name));
  if (!up || !file || !fs.existsSync(file)) return fail(404, "No file is stored for this report yet. Seeded demo reports only have their values.");
  return new NextResponse(fs.readFileSync(file), {
    headers: {
      "content-type": up.mime,
      "content-disposition": `attachment; filename="${up.original_name.replace(/"/g, "")}"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
