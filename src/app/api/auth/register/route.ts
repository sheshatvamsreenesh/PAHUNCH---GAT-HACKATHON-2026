import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, createSession, findUserByEmail, hashPassword, sessionCookieOptions } from "@/server/auth";
import { getDb } from "@/server/db";
import { rateLimit } from "@/server/rateLimit";
import { mutate, newId } from "@/server/services/store";
import { initials } from "@/lib/format";

export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const str = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const digits10 = (v: string) => v.replace(/\D/g, "").slice(-10);

/**
 * Self-registration.
 * - patient: claims the patient record a hospital created at discharge (matched by mobile number). Active at once.
 * - hospital: staff account for a hospital; PENDING until a Pahunch admin approves it.
 * Admin accounts cannot self-register.
 */
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`register:${ip}`, 10, 60_000)) return bad("Too many attempts. Wait a minute and try again.", 429);

  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const role = str(b.role);
  const name = str(b.name);
  const email = str(b.email, 200).toLowerCase();
  const password = typeof b.password === "string" ? b.password : "";

  if (role !== "patient" && role !== "hospital") return bad("Choose patient or hospital.");
  if (name.length < 3) return bad("Enter your full name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return bad("Enter a valid email address.");
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password) || password.length > 200)
    return bad("Password must be at least 8 characters and include a letter and a number.");
  if (findUserByEmail(email)) return bad("An account with this email already exists.", 409);

  const sql = getDb();
  const now = new Date().toISOString();
  const userId = `usr-${crypto.randomUUID()}`;

  if (role === "patient") {
    const phone = digits10(str(b.phone, 20));
    if (!/^[6-9]\d{9}$/.test(phone)) return bad("Enter the 10-digit mobile number you gave the hospital.");
    const candidates = sql.prepare("SELECT id, phone FROM patients").all() as { id: string; phone: string }[];
    const match = candidates.find((p) => digits10(p.phone ?? "") === phone);
    if (!match) return bad("No discharge record uses this mobile number yet. Ask your hospital to register you, then sign up again.", 404);
    const taken = sql.prepare("SELECT 1 FROM users WHERE patient_id = ?").get(match.id);
    if (taken) return bad("This patient already has an account. Sign in instead.", 409);
    sql
      .prepare(
        "INSERT INTO users (id, email, password_hash, name, role, status, patient_id, created_at) VALUES (?, ?, ?, ?, 'patient', 'active', ?, ?)",
      )
      .run(userId, email, hashPassword(password), name, match.id, now);
    const { token, expires } = createSession(userId);
    const res = NextResponse.json({ status: "active", redirect: "/patient" });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(expires));
    return res;
  }

  // Hospital staff
  const hospitalName = str(b.hospitalName, 160);
  const title = str(b.title, 80) || "Hospital staff";
  if (hospitalName.length < 3) return bad("Enter your hospital's name.");
  const staffId = newId("u");
  const hospitalId = await mutate((db) => {
    let h = db.hospitals.find((x) => x.name.toLowerCase() === hospitalName.toLowerCase());
    if (!h) {
      h = { id: newId("h"), name: hospitalName, shortName: hospitalName.split(",")[0].slice(0, 40), district: str(b.district, 60) || "—", state: "Bihar" };
      db.hospitals.push(h);
    }
    db.staff.push({ id: staffId, name, initials: initials(name), role: "hospital", title, organisation: h.name });
    // A brand-new hospital has no doctors yet, and patients and discharge plans need one, so the first staff member is listed as its first doctor.
    const hid = h.id;
    if (!db.doctors.some((d) => d.hospitalId === hid))
      db.doctors.push({ id: newId("d"), hospitalId: hid, name, initials: initials(name), specialty: title });
    db.adminActivity.unshift({ id: newId("a"), at: now, actor: name, text: `New hospital account request from ${h.name}.`, portal: "admin", href: "/admin/users" });
    return h.id;
  });
  sql
    .prepare(
      "INSERT INTO users (id, email, password_hash, name, role, status, staff_id, hospital_id, created_at) VALUES (?, ?, ?, ?, 'hospital', 'pending', ?, ?, ?)",
    )
    .run(userId, email, hashPassword(password), name, staffId, hospitalId, now);
  return NextResponse.json({ status: "pending" });
}
