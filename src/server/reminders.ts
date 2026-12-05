/**
 * Test reminders from the hospital's clinician-approved rule.
 *
 * - Idempotent: each reminder has a deterministic id (test, due date, offset, recipient) and is
 *   inserted with ON CONFLICT DO NOTHING, so running the job again never duplicates.
 * - Persistent: rows live in the existing `reminders` table, so they survive restarts.
 * - Stops: when a test is taken (sample collected or later), cancelled, or its due date changes,
 *   its active reminders are marked cancelled and no new ones are created for it.
 * - Caregiver copies only when the patient has turned caregiver reminders on (their opt-in).
 * - In-app only. Nothing is sent by SMS, WhatsApp or call.
 * Runs: POST /api/jobs/reminders (CRON_SECRET), the hospital "Generate reminders now" button,
 * and before a patient's reminders are listed.
 */
import { getDb } from "./db";
import { addDays, today as todayIst } from "@/lib/format";
import type { Patient, PrescribedTest, Reminder, TestType } from "@/types";

export const DEFAULT_OFFSETS = [3, 1, 0];

export interface ReminderRule {
  hospitalId: string;
  offsets: number[];
  includeOverdue: boolean;
  approvedBy: string | null;
  approvedByName: string | null;
  approvedAt: string | null;
  updatedAt: string;
}

type RuleRow = { hospital_id: string; offsets: string; include_overdue: number; approved_by: string | null; approved_by_name: string | null; approved_at: string | null; updated_at: string };

const toRule = (r: RuleRow): ReminderRule => ({
  hospitalId: r.hospital_id,
  offsets: JSON.parse(r.offsets),
  includeOverdue: Boolean(r.include_overdue),
  approvedBy: r.approved_by,
  approvedByName: r.approved_by_name,
  approvedAt: r.approved_at,
  updatedAt: r.updated_at,
});

/** The hospital's rule; an unapproved default (3 days, 1 day, due date, overdue) when none is saved. */
export function getRule(hospitalId: string): ReminderRule {
  const row = getDb().prepare("SELECT * FROM reminder_rules WHERE hospital_id = ?").get(hospitalId) as RuleRow | undefined;
  return row ? toRule(row) : { hospitalId, offsets: DEFAULT_OFFSETS, includeOverdue: true, approvedBy: null, approvedByName: null, approvedAt: null, updatedAt: "" };
}

export function ruleAudit(hospitalId: string) {
  return getDb()
    .prepare("SELECT at, actor_name AS actorName, action, detail FROM reminder_rule_audit WHERE hospital_id = ? ORDER BY id DESC LIMIT 20")
    .all(hospitalId) as { at: string; actorName: string; action: string; detail: string }[];
}

/** Approve (or re-approve with changes) the rule. Records who approved it and when, with an audit entry. */
export function approveRule(hospitalId: string, actor: { id: string; name: string }, input: { offsets: number[]; includeOverdue: boolean }) {
  const offsets = [...new Set(input.offsets.map(Number))].filter((n) => [7, 3, 1, 0].includes(n)).sort((a, b) => b - a);
  if (!offsets.length && !input.includeOverdue) throw new Error("Choose at least one reminder time.");
  const now = new Date().toISOString();
  const db = getDb();
  const before = getRule(hospitalId);
  db.transaction(() => {
    db.prepare(
      `INSERT INTO reminder_rules (hospital_id, offsets, include_overdue, approved_by, approved_by_name, approved_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(hospital_id) DO UPDATE SET offsets = excluded.offsets, include_overdue = excluded.include_overdue, approved_by = excluded.approved_by,
       approved_by_name = excluded.approved_by_name, approved_at = excluded.approved_at, updated_at = excluded.updated_at`,
    ).run(hospitalId, JSON.stringify(offsets), input.includeOverdue ? 1 : 0, actor.id, actor.name, now, now);
    db.prepare("INSERT INTO reminder_rule_audit (hospital_id, at, actor_id, actor_name, action, detail) VALUES (?, ?, ?, ?, ?, ?)").run(
      hospitalId,
      now,
      actor.id,
      actor.name,
      before.approvedAt ? "modified-and-approved" : "approved",
      JSON.stringify({ before: { offsets: before.offsets, includeOverdue: before.includeOverdue }, after: { offsets, includeOverdue: input.includeOverdue } }),
    );
  })();
  return getRule(hospitalId);
}

const TAKEN = new Set(["sample-collected", "completed", "report-uploaded"]);

/** Generate due reminders. Optional scope limits it to one hospital or one patient. */
export function generateReminders(scope: { hospitalId?: string; patientId?: string } = {}, today = todayIst()) {
  const db = getDb();
  const rows = <T,>(sql: string, ...args: unknown[]) => (db.prepare(sql).all(...args) as { data: string }[]).map((r) => JSON.parse(r.data) as T);
  const patients = rows<Patient>("SELECT data FROM patients").filter((p) => (!scope.patientId || p.id === scope.patientId) && (!scope.hospitalId || p.hospitalId === scope.hospitalId));
  const tests = rows<PrescribedTest>("SELECT data FROM prescribed_tests");
  const types = new Map(rows<TestType>("SELECT data FROM test_types").map((t) => [t.code, t]));
  const existing = rows<Reminder>("SELECT data FROM reminders").filter((r) => r.auto);
  const insert = db.prepare("INSERT INTO reminders (id, patient_id, data, sort) VALUES (?, ?, ?, 0) ON CONFLICT(id) DO NOTHING");
  const update = db.prepare("UPDATE reminders SET data = ? WHERE id = ?");
  let created = 0;
  let cancelled = 0;

  db.transaction(() => {
    for (const p of patients) {
      const rule = getRule(p.hospitalId);
      const myTests = tests.filter((t) => t.patientId === p.id);
      // Stop reminders for tests that are done, removed, or whose due date changed.
      for (const r of existing.filter((x) => x.patientId === p.id && x.auto!.state === "active")) {
        const t = myTests.find((x) => x.id === r.auto!.testId);
        const consentWithdrawn = r.recipient === "caregiver" && !p.caregiver?.notifications;
        if (!t || TAKEN.has(t.status) || t.dueDate !== r.auto!.dueDate || consentWithdrawn) {
          update.run(JSON.stringify({ ...r, auto: { ...r.auto!, state: "cancelled" } }), r.id);
          cancelled++;
        }
      }
      if (!rule.approvedAt) continue; // nothing is generated until a clinician approves the rule
      const recipients: Reminder["recipient"][] = ["patient", ...(p.caregiver?.notifications ? (["caregiver"] as const) : [])];
      for (const t of myTests) {
        if (TAKEN.has(t.status)) continue;
        const name = types.get(t.testCode)?.name ?? t.testCode;
        // Before the due date only the latest timing that has arrived is created (no back-filled
        // "3 days before" when the rule is approved 1 day before); after it, the overdue one.
        const arrived = rule.offsets.filter((off) => addDays(t.dueDate, -off) <= today && today <= t.dueDate);
        const offsets = [...(arrived.length ? [Math.min(...arrived)] : []), ...(rule.includeOverdue && today > t.dueDate ? [-1] : [])];
        for (const off of offsets) {
          const on = off === -1 ? addDays(t.dueDate, 1) : addDays(t.dueDate, -off);
          for (const to of recipients) {
            const id = `auto:${t.id}:${t.dueDate}:${off}:${to}`;
            const r: Reminder = {
              id,
              patientId: p.id,
              kind: to === "caregiver" ? "caregiver" : "test",
              title: name,
              body: "",
              at: `${on}T09:00:00+05:30`,
              channel: "app",
              recipient: to,
              acknowledged: false,
              auto: { testId: t.id, testName: name, dueDate: t.dueDate, offsetDays: off, state: "active" },
            };
            created += insert.run(id, p.id, JSON.stringify(r)).changes;
          }
        }
      }
    }
  })();
  return { created, cancelled, today };
}
