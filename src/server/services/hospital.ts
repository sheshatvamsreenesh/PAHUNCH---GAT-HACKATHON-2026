/**
 * Hospital admin portal data access.
 */
import type { DischargePlan, DischargePlanInput, FollowUpStatus, Patient, ReportStatus } from "@/types";
import { currentUser, markMutated, session as DEMO_SESSION } from "../context";
import { approveRule, generateReminders, getRule, ruleAudit } from "../reminders";
import { daysFromToday, formatDate, now, today } from "@/lib/format";
import { ApiError, mutate, newId, readDb, respond, type DemoDB } from "./store";
import { followUpView, isTestDone, prescribedTestView, reportView, testByCode, type PrescribedTestView } from "./views";

const hospitalPatients = (db: DemoDB) => db.patients.filter((p) => p.hospitalId === DEMO_SESSION.hospitalId);
const ownsPatient = (db: DemoDB, patientId: string) => db.patients.some((p) => p.id === patientId && p.hospitalId === DEMO_SESSION.hospitalId);
function assertOwnsPatient(db: DemoDB, patientId: string) {
  if (!ownsPatient(db, patientId)) throw new ApiError("Patient not found at this hospital", "not_found", 404);
}

export interface PatientRow {
  patient: Patient;
  doctorName: string;
  testsDone: number;
  testsTotal: number;
  overdueTests: number;
  nextDue?: PrescribedTestView;
  planStatus?: DischargePlan["status"];
}

function patientRows(db: DemoDB): PatientRow[] {
  return hospitalPatients(db).map((p) => {
    const tests = db.prescribedTests.filter((t) => t.patientId === p.id).map((t) => prescribedTestView(db, t));
    const open = tests.filter((t) => !isTestDone(t)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    return {
      patient: p,
      doctorName: db.doctors.find((d) => d.id === p.assignedDoctorId)?.name ?? "—",
      testsDone: tests.length - open.length,
      testsTotal: tests.length,
      overdueTests: open.filter((t) => t.isOverdue).length,
      nextDue: open[0],
      planStatus: db.dischargePlans.find((dp) => dp.patientId === p.id)?.status,
    };
  });
}

function allTests(db: DemoDB) {
  const ids = new Set(hospitalPatients(db).map((p) => p.id));
  return db.prescribedTests.filter((t) => ids.has(t.patientId)).map((t) => prescribedTestView(db, t));
}

/** GET /hospital/dashboard */
export function getHospitalDashboard() {
  return respond(() => {
    const db = readDb();
    const patients = hospitalPatients(db);
    const tests = allTests(db);
    const pending = tests.filter((t) => !isTestDone(t));
    const reportsAwaiting = db.reports.filter((r) => ownsPatient(db, r.patientId) && (r.status === "uploaded" || r.status === "under-review"));
    const recentlyDischarged = [...patients]
      .filter((p) => daysFromToday(p.dischargeDate) >= -14)
      .sort((a, b) => b.dischargeDate.localeCompare(a.dischargeDate));
    const rows = patientRows(db);
    const attention = tests
      .filter((t) => !isTestDone(t) && (t.isOverdue || t.daysUntilDue <= 10))
      .sort((a, b) => a.daysUntilDue - b.daysUntilDue);
    return {
      user: db.staff.find((s) => s.id === DEMO_SESSION.hospitalUserId)!,
      hospital: db.hospitals.find((h) => h.id === DEMO_SESSION.hospitalId)!,
      metrics: {
        registered: patients.length,
        recentlyDischarged: recentlyDischarged.length,
        pendingTests: pending.length,
        overdueTests: pending.filter((t) => t.isOverdue).length,
        overduePatients: rows.filter((r) => r.overdueTests > 0).length,
        completedTests: tests.length - pending.length,
        reportsAwaiting: reportsAwaiting.length,
        upcomingFollowUps: db.followUps.filter((f) => ownsPatient(db, f.patientId) && f.status === "scheduled" && daysFromToday(f.date) >= 0 && daysFromToday(f.date) <= 7).length,
      },
      attention,
      recentlyDischarged: recentlyDischarged.slice(0, 5).map((p) => rows.find((r) => r.patient.id === p.id)!),
      pendingReviews: reportsAwaiting.map((r) => reportView(db, r)).sort((a, b) => (a.uploadedAt ?? "").localeCompare(b.uploadedAt ?? "")),
      followUps: db.followUps
        .filter((f) => ownsPatient(db, f.patientId) && f.status === "scheduled" && daysFromToday(f.date) >= 0)
        .map((f) => followUpView(db, f))
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
        .slice(0, 5),
      activity: db.hospitalActivity.slice(0, 6),
    };
  });
}

/** GET /hospital/patients */
export function listPatients(filters: { query?: string; status?: FollowUpStatus | "all"; doctorId?: string } = {}) {
  return respond(() => {
    const db = readDb();
    const q = filters.query?.trim().toLowerCase();
    const rows = patientRows(db)
      .filter((r) => (filters.status && filters.status !== "all" ? r.patient.followUpStatus === filters.status : true))
      .filter((r) => (filters.doctorId && filters.doctorId !== "all" ? r.patient.assignedDoctorId === filters.doctorId : true))
      .filter((r) =>
        q
          ? [r.patient.name, r.patient.id, r.patient.abhaId ?? "", r.patient.phone, r.patient.village, r.patient.block]
              .join(" ")
              .toLowerCase()
              .includes(q)
          : true,
      )
      .sort((a, b) => b.patient.dischargeDate.localeCompare(a.patient.dischargeDate));
    return { rows, doctors: db.doctors.filter((d) => d.hospitalId === DEMO_SESSION.hospitalId) };
  });
}

/** GET /hospital/patients/:id */
export function getPatientDetail(id: string) {
  return respond(() => {
    const db = readDb();
    const patient = db.patients.find((p) => p.id === id && p.hospitalId === DEMO_SESSION.hospitalId);
    if (!patient) return null;
    const plan = db.dischargePlans.find((p) => p.patientId === id);
    return {
      patient,
      doctor: db.doctors.find((d) => d.id === patient.assignedDoctorId)!,
      plan,
      tests: db.prescribedTests
        .filter((t) => t.patientId === id)
        .map((t) => prescribedTestView(db, t))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      followUps: db.followUps.filter((f) => f.patientId === id).map((f) => followUpView(db, f)),
      reports: db.reports.filter((r) => r.patientId === id).map((r) => reportView(db, r)),
      reminders: db.reminders.filter((r) => r.patientId === id).sort((a, b) => b.at.localeCompare(a.at)),
    };
  });
}

export interface NewPatientInput {
  name: string;
  age: number;
  sex: "M" | "F";
  phone: string;
  abhaId?: string;
  village: string;
  block: string;
  assignedDoctorId: string;
  admittedOn: string;
  diagnosis: string;
  caregiverName?: string;
  caregiverRelation?: string;
  caregiverPhone?: string;
}

/** POST /hospital/patients */
export function addPatient(input: NewPatientInput) {
  return mutate((db) => {
    const phone10 = String(input.phone ?? "").replace(/\D/g, "").slice(-10);
    if (!input.name?.trim() || input.name.trim().length < 2) throw new ApiError("Enter the patient's name");
    if (!Number.isInteger(Number(input.age)) || Number(input.age) < 0 || Number(input.age) > 120) throw new ApiError("Enter an age between 0 and 120");
    if (!["M", "F", "O"].includes(input.sex)) throw new ApiError("Choose the patient's sex");
    if (!/^[6-9]\d{9}$/.test(phone10)) throw new ApiError("Enter a valid 10-digit mobile number");
    if (db.patients.some((p) => p.phone.replace(/\D/g, "").slice(-10) === phone10))
      throw new ApiError("A patient with this mobile number is already registered", "conflict", 409);
    if (!db.doctors.some((d) => d.id === input.assignedDoctorId && d.hospitalId === DEMO_SESSION.hospitalId)) throw new ApiError("Choose the treating doctor");
    if (input.admittedOn && !/^\d{4}-\d{2}-\d{2}$/.test(input.admittedOn)) throw new ApiError("Enter a valid admission date");
    const hospital = db.hospitals.find((h) => h.id === DEMO_SESSION.hospitalId);
    const patient: Patient = {
      id: newId("p"),
      abhaId: input.abhaId || undefined,
      name: input.name.trim(),
      age: Number(input.age),
      sex: input.sex,
      phone: input.phone,
      village: input.village,
      block: input.block,
      district: hospital?.district && hospital.district !== "—" ? hospital.district : "Muzaffarpur",
      preferredLanguage: "hi",
      hospitalId: DEMO_SESSION.hospitalId,
      assignedDoctorId: input.assignedDoctorId,
      admittedOn: input.admittedOn,
      dischargeDate: today(),
      diagnosis: input.diagnosis,
      followUpStatus: "on-track",
      caregiver: input.caregiverName
        ? { name: input.caregiverName, relation: input.caregiverRelation ?? "", phone: input.caregiverPhone ?? "", notifications: true }
        : undefined,
      mapPos: { x: 30 + Math.round(Math.random() * 40), y: 30 + Math.round(Math.random() * 40) },
    };
    db.patients.unshift(patient);
    return patient;
  });
}

/** GET /hospital/discharge-plans/new: reference data for the form */
export function getDischargeFormData() {
  return respond(() => {
    const db = readDb();
    return {
      patients: hospitalPatients(db).map((p) => ({
        ...p,
        hasPlan: db.dischargePlans.some((dp) => dp.patientId === p.id && dp.status === "published"),
      })),
      doctors: db.doctors.filter((d) => d.hospitalId === DEMO_SESSION.hospitalId),
      testTypes: db.testTypes,
    };
  });
}

/**
 * POST /hospital/discharge-plans
 * Each prescribed test becomes a task in the patient's portal.
 */
export function publishDischargePlan(input: DischargePlanInput) {
  return mutate((db) => {
    assertOwnsPatient(db, input.patientId);
    if (!db.doctors.some((d) => d.id === input.doctorId && d.hospitalId === DEMO_SESSION.hospitalId)) throw new ApiError("Choose the treating doctor");
    if (!input.diagnosis?.trim()) throw new ApiError("Enter the diagnosis");
    if (!Array.isArray(input.tests) || input.tests.length === 0) throw new ApiError("Add at least one test");
    for (const t of input.tests) {
      if (!db.testTypes.some((x) => x.code === t.testCode)) throw new ApiError(`Unknown test ${t.testCode}`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(t.dueDate)) throw new ApiError("Each test needs a valid due date");
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dischargeDate ?? "")) throw new ApiError("Enter a valid discharge date");
    input.followUps = Array.isArray(input.followUps) ? input.followUps : [];
    input.medications = Array.isArray(input.medications) ? input.medications : [];
    input.warningSigns = Array.isArray(input.warningSigns) ? input.warningSigns : [];
    const planId = newId("dp");
    const tests = input.tests.map((t) => ({
      id: newId("t"),
      planId,
      patientId: input.patientId,
      testCode: t.testCode,
      dueDate: t.dueDate,
      status: (daysFromToday(t.dueDate) > 14 ? "pending" : "not-booked") as "pending" | "not-booked",
      instructions: t.instructions,
    }));
    const followUps = input.followUps.map((f) => ({
      ...f,
      id: newId("f"),
      patientId: input.patientId,
      status: "scheduled" as const,
    }));
    // A new plan replaces the patient's existing one in the prototype.
    db.dischargePlans = db.dischargePlans.filter((p) => p.patientId !== input.patientId || p.status === "published");
    const plan: DischargePlan = {
      id: planId,
      patientId: input.patientId,
      hospitalId: DEMO_SESSION.hospitalId,
      doctorId: input.doctorId,
      dischargeDate: input.dischargeDate,
      diagnosis: input.diagnosis,
      summary: input.summary,
      testIds: tests.map((t) => t.id),
      medications: input.medications.map((m) => ({ ...m, id: newId("m") })),
      followUpIds: followUps.map((f) => f.id),
      warningSigns: input.warningSigns,
      remindCaregiver: input.remindCaregiver,
      status: "published",
      publishedAt: now(),
    };
    db.dischargePlans.push(plan);
    db.prescribedTests.push(...tests);
    db.followUps.push(...followUps);
    const patient = db.patients.find((p) => p.id === input.patientId);
    if (patient) {
      patient.dischargeDate = input.dischargeDate;
      patient.diagnosis = input.diagnosis || patient.diagnosis;
      patient.assignedDoctorId = input.doctorId;
      patient.followUpStatus = "on-track";
    }
    db.reminders.unshift({
      id: newId("rm"),
      patientId: input.patientId,
      kind: "test",
      title: `${tests.length} new test${tests.length === 1 ? "" : "s"} from ${db.hospitals[0].shortName}`,
      body: tests.map((t) => `${testByCode(db, t.testCode).name} by ${formatDate(t.dueDate)}`).join(" · "),
      at: now(),
      channel: "app",
      recipient: "patient",
      acknowledged: false,
    });
    db.hospitalActivity.unshift({
      id: newId("h"),
      at: now(),
      actor: db.staff.find((s) => s.id === DEMO_SESSION.hospitalUserId)?.name ?? "Staff",
      text: `Published discharge plan for ${patient?.name} with ${tests.length} test${tests.length === 1 ? "" : "s"}.`,
      portal: "hospital",
      href: `/hospital/patients/${input.patientId}`,
    });
    return plan;
  });
}

/** GET /hospital/tests */
export function listTrackedTests() {
  return respond(() => {
    const db = readDb();
    return { tests: allTests(db).sort((a, b) => a.daysUntilDue - b.daysUntilDue), testTypes: db.testTypes };
  });
}

/** POST /reminders (DEMO: recorded locally, nothing is sent) */
export function sendReminders(prescribedTestIds: string[]) {
  return mutate((db) => {
    const sent: string[] = [];
    prescribedTestIds.forEach((id) => {
      const t = db.prescribedTests.find((x) => x.id === id);
      if (!t || !ownsPatient(db, t.patientId)) return;
      const test = testByCode(db, t.testCode);
      db.reminders.unshift({
        id: newId("rm"),
        patientId: t.patientId,
        kind: "test",
        title: `Reminder: book your ${test.name.toLowerCase()}`,
        body: `Due ${formatDate(t.dueDate)}. Sent by ${db.hospitals[0].shortName}.`,
        at: now(),
        channel: "sms",
        recipient: "patient",
        acknowledged: false,
      });
      sent.push(id);
    });
    return { count: sent.length };
  });
}

/** GET /hospital/reports */
export function listReports() {
  return respond(() => {
    const db = readDb();
    return db.reports
      .filter((r) => ownsPatient(db, r.patientId))
      .map((r) => reportView(db, r))
      .sort((a, b) => (b.uploadedAt ?? b.testDate).localeCompare(a.uploadedAt ?? a.testDate));
  });
}

function setReportStatus(db: DemoDB, id: string, status: ReportStatus, action: string, note?: string) {
  const r = db.reports.find((x) => x.id === id);
  if (!r || !ownsPatient(db, r.patientId)) throw new ApiError("Report not found", "not_found", 404);
  const actor = db.staff.find((s) => s.id === DEMO_SESSION.hospitalUserId)?.name ?? "Staff";
  r.status = status;
  if (status === "verified") r.reviewedBy = actor;
  r.history.push({ at: now(), actor, action, note: note || undefined });
  return r;
}

/** PATCH /reports/:id: mark reviewed */
export function markReportReviewed(id: string, note?: string) {
  return mutate((db) => setReportStatus(db, id, "verified", "Marked as reviewed", note));
}

/** PATCH /reports/:id: start review */
export function startReportReview(id: string) {
  return mutate((db) => setReportStatus(db, id, "under-review", "Opened for review"));
}

/** POST /reports/:id/flags: sends to Pahunch verification team */
export function flagReport(id: string, reason: string) {
  return mutate((db) => {
    const r = setReportStatus(db, id, "flagged", "Flagged as incorrect or mismatched", reason);
    db.adminActivity.unshift({
      id: newId("a"),
      at: now(),
      actor: db.hospitals.find((h) => h.id === DEMO_SESSION.hospitalId)?.shortName ?? "Hospital",
      text: `Report ${r.bookingRef ?? r.id} flagged for investigation: ${reason}`,
      portal: "admin",
    });
    return r;
  });
}

/** GET /hospital/follow-ups */
export function getFollowUpBoard() {
  return respond(() => {
    const db = readDb();
    const tests = allTests(db);
    const rows = patientRows(db);
    return {
      consultations: db.followUps
        .filter((f) => ownsPatient(db, f.patientId))
        .map((f) => followUpView(db, f))
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
      overdue: rows.filter((r) => r.overdueTests > 0),
      overdueTests: tests.filter((t) => t.isOverdue),
      pendingReports: db.reports
        .filter((r) => ownsPatient(db, r.patientId))
        .filter((r) => r.status === "pending" || r.status === "uploaded" || r.status === "under-review")
        .map((r) => reportView(db, r)),
      reminderLog: db.reminders
        .filter((r) => ownsPatient(db, r.patientId))
        .map((r) => ({ ...r, patient: db.patients.find((p) => p.id === r.patientId)! }))
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 12),
    };
  });
}

/** PATCH /follow-ups/:id */
export function updateFollowUpStatus(id: string, status: "completed" | "missed" | "cancelled") {
  return mutate((db) => {
    const f = db.followUps.find((x) => x.id === id);
    if (!f || !ownsPatient(db, f.patientId)) throw new ApiError("Follow-up not found", "not_found", 404);
    f.status = status;
    return true;
  });
}

/* ------------------------------------------------------------------ */
/* Clinician-approved reminder rule                                    */
/* ------------------------------------------------------------------ */

/** GET /hospital/reminder-rule */
export function getReminderRule() {
  return respond(() => {
    const hospitalId = DEMO_SESSION.hospitalId;
    return { rule: getRule(hospitalId), audit: ruleAudit(hospitalId) };
  });
}

/** POST /hospital/reminder-rule/approve: hospital staff only; records approver and time. */
export function approveReminderRule(input: { offsets: number[]; includeOverdue: boolean }) {
  return respond(() => {
    const u = currentUser();
    const hospitalId = DEMO_SESSION.hospitalId;
    let rule;
    try {
      rule = approveRule(hospitalId, { id: u.id, name: u.name }, input);
    } catch (e) {
      throw new ApiError((e as Error).message);
    }
    const run = generateReminders({ hospitalId });
    markMutated();
    return { rule, audit: ruleAudit(hospitalId), run };
  });
}

/** POST /hospital/reminders/run: same idempotent job as /api/jobs/reminders, for this hospital. */
export function runReminderJob() {
  return respond(() => {
    const run = generateReminders({ hospitalId: DEMO_SESSION.hospitalId });
    markMutated();
    return run;
  });
}
