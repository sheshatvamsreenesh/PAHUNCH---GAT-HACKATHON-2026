import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, userForToken } from "@/server/auth";
import { runAs } from "@/server/context";
import { UPLOAD_DIR, getDb } from "@/server/db";
import { ApiError, mutate, newId } from "@/server/services/store";

export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024;
const TYPES: Record<string, string> = { "application/pdf": ".pdf", "image/jpeg": ".jpg", "image/png": ".png" };

/** Checks the file's first bytes, so a renamed file cannot pass as a PDF or image. */
function sniff(buf: Buffer): string | null {
  if (buf.subarray(0, 4).toString("latin1") === "%PDF") return "application/pdf";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  return null;
}

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** Patient uploads a photo or PDF of a paper report for one of their own booked tests. */
export async function POST(req: NextRequest) {
  const user = userForToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return fail(401, "Please sign in.");
  if (user.role !== "patient" || user.status !== "active" || !user.patientId) return fail(403, "Only patients can add reports here.");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES + 100_000) return fail(413, "The file is larger than 10 MB.");

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const testId = form?.get("prescribedTestId");
  if (!(file instanceof File) || typeof testId !== "string") return fail(400, "Choose a test and a file.");
  if (file.size === 0) return fail(400, "The file is empty.");
  if (file.size > MAX_BYTES) return fail(413, "The file is larger than 10 MB.");
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime) return fail(415, "Use a PDF, JPG or PNG file.");

  const originalName = path.basename(file.name).replace(/[^\w.\- ()]/g, "_").slice(0, 120) || `report${TYPES[mime]}`;
  const storedName = `${crypto.randomUUID()}${TYPES[mime]}`;

  try {
    const { result } = await runAs(user, () =>
      mutate((db) => {
        const test = db.prescribedTests.find((t) => t.id === testId && t.patientId === user.patientId);
        if (!test) throw new ApiError("Test not found", "not_found", 404);
        const booking = db.bookings.find((b) => b.id === test.bookingId && b.status !== "cancelled");
        if (!booking) throw new ApiError("Book this test first, so your doctor knows which centre did it.", "no_booking", 409);
        const at = new Date().toISOString();
        let report = db.reports.find((r) => r.prescribedTestId === test.id);
        if (report && report.uploadedBy === "centre" && report.status !== "pending")
          throw new ApiError("The centre has already sent this report.", "conflict", 409);
        if (!report) {
          report = {
            id: newId("r"),
            patientId: test.patientId,
            prescribedTestId: test.id,
            bookingId: booking.id,
            bookingRef: booking.ref,
            centreId: booking.centreId,
            testCode: test.testCode,
            testDate: booking.date,
            status: "uploaded",
            values: [],
            history: [],
          };
          db.reports.push(report);
        }
        report.status = "uploaded";
        report.uploadedAt = at;
        report.uploadedBy = "patient";
        report.fileName = originalName;
        report.pages = 1;
        report.history.push({ at, actor: user.name, action: "Patient added a photo of the paper report", note: originalName });
        test.reportId = report.id;
        test.status = "report-uploaded";
        return report.id;
      }),
    );
    fs.mkdirSync(/* turbopackIgnore: true */ UPLOAD_DIR, { recursive: true });
    fs.writeFileSync(path.join(/* turbopackIgnore: true */ UPLOAD_DIR, storedName), buf);
    getDb()
      .prepare("INSERT INTO uploads (id, report_id, stored_name, original_name, mime, size, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(newId("up"), result, storedName, originalName, mime, buf.length, user.id, new Date().toISOString());
    const res = NextResponse.json({ data: { reportId: result } });
    res.headers.set("x-pahunch-mutated", "1");
    return res;
  } catch (e) {
    if (e instanceof ApiError) return fail(e.status, e.message);
    console.error("[upload]", e);
    return fail(500, "Could not save the report. Try again.");
  }
}
