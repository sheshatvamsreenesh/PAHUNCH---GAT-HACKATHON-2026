/**
 * Pahunch admin & verification portal data access.
 */
import type {
  ComplaintStatus,
  TrustComponentScores,
  VerificationInput,
  VerificationStatus,
  VisitReason,
} from "@/types";
import { currentUser, session as DEMO_SESSION } from "../context";
import { getDb } from "../db";
import { addDays, daysFromToday, formatDate, now, today } from "@/lib/format";
import { ApiError, mutate, newId, readDb, respond, type DemoDB } from "./store";
import {
  OPEN_COMPLAINT_STATUSES,
  centreById,
  centreSummary,
  complaintView,
  computeTrustScore,
  testByCode,
  visitView,
} from "./views";

const currentAdmin = (db: DemoDB) => db.staff.find((s) => s.id === DEMO_SESSION.adminUserId)!;

/** GET /admin/dashboard */
export function getAdminDashboard() {
  return respond(() => {
    const db = readDb();
    const centres = db.centres.map((c) => centreSummary(db, c));
    const open = db.complaints.filter((c) => OPEN_COMPLAINT_STATUSES.includes(c.status));
    const visits = db.visits.filter((v) => v.status === "scheduled").map((v) => visitView(db, v));
    const dueSoon = visits.filter((v) => v.isOverdue || daysFromToday(v.date) <= 7);
    const flagged = centres.filter((c) => c.verificationStatus === "flagged");
    const focus = [...flagged, ...centres].sort((a, b) => a.trustScore - b.trustScore)[0];
    const focusComplaints = open.filter((c) => c.centreId === focus?.id);
    return {
      user: currentAdmin(db),
      metrics: {
        totalCentres: centres.length,
        verifiedCentres: centres.filter((c) => c.verificationStatus === "verified").length,
        openComplaints: open.length,
        newComplaints: open.filter((c) => c.status === "new").length,
        visitsDue: dueSoon.length,
        overdueVisits: visits.filter((v) => v.isOverdue).length,
        flaggedCentres: flagged.length,
        blocks: new Set(centres.map((c) => c.block)).size,
      },
      centresByScore: [...centres].sort((a, b) => b.trustScore - a.trustScore),
      openComplaints: open
        .map((c) => complaintView(db, c))
        .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
        .slice(0, 5),
      upcomingVisits: dueSoon.sort((a, b) => a.date.localeCompare(b.date)),
      focus: focus && {
        centre: focus,
        complaints: focusComplaints.map((c) => complaintView(db, c)),
        firstComplaintDays: focusComplaints.length
          ? Math.max(...focusComplaints.map((c) => -daysFromToday(c.receivedAt)))
          : 0,
        visit: visits.find((v) => v.centreId === focus.id),
        model: db.trustScoreModel,
      },
      activity: db.adminActivity.slice(0, 6),
    };
  });
}

/** GET /admin/centres */
export function listCentresAdmin(filters: {
  query?: string;
  ownership?: "all" | "government" | "private";
  status?: "all" | VerificationStatus;
  testCode?: string;
} = {}) {
  return respond(() => {
    const db = readDb();
    const q = filters.query?.trim().toLowerCase();
    const rows = db.centres
      .map((c) => centreSummary(db, c))
      .filter((c) => (filters.ownership && filters.ownership !== "all" ? c.ownership === filters.ownership : true))
      .filter((c) => (filters.status && filters.status !== "all" ? c.verificationStatus === filters.status : true))
      .filter((c) => (filters.testCode && filters.testCode !== "all" ? c.offerings.some((o) => o.testCode === filters.testCode) : true))
      .filter((c) => (q ? [c.name, c.code, c.block, c.address].join(" ").toLowerCase().includes(q) : true))
      .sort((a, b) => b.trustScore - a.trustScore);
    return { rows, testTypes: db.testTypes };
  });
}

/** GET /admin/centres/:id */
export function getCentreAdmin(id: string) {
  return respond(() => {
    const db = readDb();
    const centre = centreById(db, id);
    if (!centre) return null;
    return {
      centre,
      offerings: centre.offerings.map((o) => ({ ...o, test: testByCode(db, o.testCode) })),
      model: db.trustScoreModel,
      records: db.verificationRecords
        .filter((r) => r.centreId === id)
        .sort((a, b) => b.visitDate.localeCompare(a.visitDate))
        .map((r) => ({ ...r, officer: db.staff.find((s) => s.id === r.officerId) })),
      complaints: db.complaints
        .filter((c) => c.centreId === id)
        .map((c) => complaintView(db, c))
        .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)),
      visits: db.visits
        .filter((v) => v.centreId === id && v.status === "scheduled")
        .map((v) => visitView(db, v)),
      reviews: db.reviews.filter((r) => r.centreId === id),
    };
  });
}

/** PATCH /admin/centres/:id/visibility */
export function setAvailableTodayVisibility(id: string, hidden: boolean, reason?: string) {
  return mutate((db) => {
    const c = db.centres.find((x) => x.id === id);
    if (!c) return false;
    c.hiddenFromAvailableToday = hidden;
    c.hiddenReason = hidden ? reason : undefined;
    db.adminActivity.unshift({
      id: newId("a"),
      at: now(),
      actor: currentAdmin(db).name,
      text: `${hidden ? "Hid" : "Restored"} ${c.name} ${hidden ? "from" : "to"} “Available today”.`,
      portal: "admin",
      href: `/admin/centres/${c.id}`,
    });
    return true;
  });
}

/** GET /admin/verification/new */
export function getVerificationFormData(centreId?: string) {
  return respond(() => {
    const db = readDb();
    return {
      centres: db.centres.map((c) => centreSummary(db, c)),
      staff: db.staff.filter((s) => s.role === "admin"),
      testTypes: db.testTypes,
      selected: centreId ? centreById(db, centreId) : undefined,
      scheduledVisit: centreId
        ? db.visits.find((v) => v.centreId === centreId && v.status === "scheduled")
        : undefined,
      history: db.verificationRecords
        .map((r) => ({
          ...r,
          centre: centreById(db, r.centreId)!,
          officer: db.staff.find((s) => s.id === r.officerId),
        }))
        .sort((a, b) => b.visitDate.localeCompare(a.visitDate)),
    };
  });
}

/** POST /admin/verifications */
export function recordVerification(input: VerificationInput) {
  return mutate((db) => {
    const id = newId("vr");
    db.verificationRecords.push({ ...input, id });
    const centre = db.centres.find((c) => c.id === input.centreId);
    if (centre) {
      centre.lastVisit = input.visitDate;
      centre.nextVisit = input.nextVisit;
      centre.verificationStatus = input.outcome === "failed" ? "flagged" : "verified";
      // Team-verified availability overrides older centre-entered data.
      input.testsChecked.forEach((t) => {
        const o = centre.offerings.find((x) => x.testCode === t.testCode);
        if (o) {
          o.availability = t.available ? "confirmed" : "unavailable";
          o.updatedAt = now();
          o.updatedBy = "verification-team";
        }
      });
    }
    const visit = db.visits.find((v) => v.id === input.visitId) ??
      db.visits.find((v) => v.centreId === input.centreId && v.status === "scheduled" && v.date <= addDays(today(), 7));
    if (visit) {
      visit.status = "completed";
      visit.recordId = id;
    }
    db.visits.push({
      id: newId("v"),
      centreId: input.centreId,
      date: input.nextVisit,
      assignedTo: input.officerId,
      reason: "routine",
      status: "scheduled",
    });
    db.adminActivity.unshift({
      id: newId("a"),
      at: now(),
      actor: db.staff.find((s) => s.id === input.officerId)?.name ?? "Team",
      text: `Recorded site visit at ${centre?.name}: ${input.outcome.replace(/-/g, " ")}.`,
      portal: "admin",
      href: `/admin/centres/${input.centreId}`,
    });
    return { id };
  });
}

/** GET /admin/complaints */
export function listComplaints(filters: { status?: "all" | "open" | ComplaintStatus; query?: string; category?: string } = {}) {
  return respond(() => {
    const db = readDb();
    const q = filters.query?.trim().toLowerCase();
    const all = db.complaints.map((c) => complaintView(db, c));
    const counts = all.reduce<Record<string, number>>((acc, c) => {
      acc[c.status] = (acc[c.status] ?? 0) + 1;
      return acc;
    }, {});
    const rows = all
      .filter((c) =>
        !filters.status || filters.status === "all"
          ? true
          : filters.status === "open"
            ? OPEN_COMPLAINT_STATUSES.includes(c.status)
            : c.status === filters.status,
      )
      .filter((c) => (filters.category && filters.category !== "all" ? c.category === filters.category : true))
      .filter((c) => (q ? [c.code, c.centre.name, c.description, c.submittedBy].join(" ").toLowerCase().includes(q) : true))
      .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
    return { rows, counts, total: all.length, open: all.filter((c) => OPEN_COMPLAINT_STATUSES.includes(c.status)).length };
  });
}

/** GET /admin/complaints/:id */
export function getComplaint(id: string) {
  return respond(() => {
    const db = readDb();
    const c = db.complaints.find((x) => x.id === id);
    if (!c) return null;
    const view = complaintView(db, c);
    return {
      complaint: view,
      related: c.relatedComplaintIds
        .map((rid) => db.complaints.find((x) => x.id === rid))
        .filter(Boolean)
        .map((x) => complaintView(db, x!)),
      visit: c.visitId ? visitView(db, db.visits.find((v) => v.id === c.visitId)!) : undefined,
      staff: db.staff.filter((s) => s.role === "admin"),
      model: db.trustScoreModel,
    };
  });
}

type EntryKind = "notes" | "centreResponses" | "correctiveActions";

/** POST /admin/complaints/:id/entries */
export function addComplaintEntry(id: string, kind: EntryKind, text: string, author?: string) {
  return mutate((db) => {
    const c = db.complaints.find((x) => x.id === id);
    if (!c) throw new ApiError("Complaint not found", "not_found", 404);
    if (!Array.isArray(c[kind])) throw new ApiError("Unknown entry type");
    if (typeof text !== "string" || !text.trim()) throw new ApiError("Write something first");
    const entry = { id: newId("e"), at: now(), author: author || currentAdmin(db).name, text: text.trim() };
    c[kind].push(entry);
    if (kind === "notes" && c.status === "new") c.status = "under-review";
    return entry;
  });
}

/** PATCH /admin/complaints/:id */
export function updateComplaint(id: string, patch: { status?: ComplaintStatus; assignedTo?: string }) {
  return mutate((db) => {
    const c = db.complaints.find((x) => x.id === id);
    if (!c) throw new ApiError("Complaint not found", "not_found", 404);
    if (patch.status) c.status = patch.status;
    if (patch.assignedTo) c.assignedTo = patch.assignedTo;
    return c;
  });
}

/** POST /admin/complaints/:id/close */
export function closeComplaint(id: string, outcome: "resolved" | "rejected", note: string) {
  return mutate((db) => {
    const c = db.complaints.find((x) => x.id === id);
    if (!c) throw new ApiError("Complaint not found", "not_found", 404);
    c.status = outcome;
    c.closingNote = note;
    db.adminActivity.unshift({
      id: newId("a"),
      at: now(),
      actor: currentAdmin(db).name,
      text: `Closed ${c.code} as ${outcome === "resolved" ? "resolved" : "not upheld"}.`,
      portal: "admin",
      href: `/admin/complaints/${c.id}`,
    });
    return c;
  });
}

/** POST /admin/visits */
export function scheduleVisit(input: { centreId: string; date: string; assignedTo: string; reason: VisitReason; complaintId?: string; notes?: string }) {
  return mutate((db) => {
    const visit = { id: newId("v"), status: "scheduled" as const, ...input };
    db.visits.push(visit);
    if (input.complaintId) {
      const c = db.complaints.find((x) => x.id === input.complaintId);
      if (c) {
        c.visitId = visit.id;
        c.status = "site-visit-required";
      }
    }
    const centre = db.centres.find((c) => c.id === input.centreId);
    if (centre) centre.nextVisit = input.date;
    db.adminActivity.unshift({
      id: newId("a"),
      at: now(),
      actor: currentAdmin(db).name,
      text: `Scheduled a site visit to ${centre?.name} for ${formatDate(input.date)}.`,
      portal: "admin",
      href: "/admin/visits",
    });
    return visit;
  });
}

/** PATCH /admin/visits/:id */
export function updateVisit(id: string, patch: { assignedTo?: string; date?: string; status?: "cancelled" }) {
  return mutate((db) => {
    const v = db.visits.find((x) => x.id === id);
    if (!v) throw new ApiError("Visit not found", "not_found", 404);
    Object.assign(v, patch);
    return v;
  });
}

/** GET /admin/visits */
export function listVisits() {
  return respond(() => {
    const db = readDb();
    const all = db.visits.map((v) => visitView(db, v));
    return {
      scheduled: all.filter((v) => v.status === "scheduled").sort((a, b) => a.date.localeCompare(b.date)),
      completed: all.filter((v) => v.status === "completed").sort((a, b) => b.date.localeCompare(a.date)),
      staff: db.staff.filter((s) => s.role === "admin"),
      centres: db.centres.map((c) => centreSummary(db, c)),
      openComplaints: db.complaints.filter((c) => OPEN_COMPLAINT_STATUSES.includes(c.status)).map((c) => complaintView(db, c)),
    };
  });
}

/** GET /admin/trust-score */
export function getTrustOverview() {
  return respond(() => {
    const db = readDb();
    return {
      model: db.trustScoreModel,
      centres: db.centres
        .map((c) => ({
          ...centreSummary(db, c),
          unresolved: db.complaints.filter((x) => x.centreId === c.id && OPEN_COMPLAINT_STATUSES.includes(x.status)).length,
        }))
        .sort((a, b) => b.trustScore - a.trustScore),
    };
  });
}

/**
 * Preview a weight change without saving it.
 * Pure function so the configurator can update live as sliders move.
 */
export function previewScore(scores: TrustComponentScores, weights: Record<keyof TrustComponentScores, number>) {
  const total = Object.entries(weights).reduce((s, [k, w]) => s + (scores[k as keyof TrustComponentScores] * w) / 100, 0);
  const sum = Object.values(weights).reduce((s, w) => s + w, 0) || 100;
  return Math.round((total * 100) / sum);
}

/** PUT /admin/trust-model */
export function saveTrustWeights(weights: Record<keyof TrustComponentScores, number>) {
  return mutate((db) => {
    db.trustScoreModel.components = db.trustScoreModel.components.map((c) => ({ ...c, weight: weights[c.key] }));
    db.trustScoreModel.version = `custom (${today()})`;
    db.trustScoreModel.updatedAt = today();
    return db.trustScoreModel;
  });
}

export function listStaff() {
  return respond(() => readDb().staff.filter((s) => s.role === "admin"));
}

export { computeTrustScore };

/* ------------------------------------------------------------------ */
/* Accounts: approval and suspension                                   */
/* ------------------------------------------------------------------ */

export interface AccountRow {
  id: string;
  email: string;
  name: string;
  role: "patient" | "hospital" | "admin";
  status: "active" | "pending" | "suspended";
  organisation?: string;
  createdAt: string;
  lastLoginAt?: string;
}

/** GET /admin/users */
export async function listAccounts(filters: { status?: "all" | AccountRow["status"]; role?: "all" | AccountRow["role"] } = {}) {
  const rows = getDb()
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, u.status, u.created_at AS createdAt, u.last_login_at AS lastLoginAt, json_extract(h.data, '$.name') AS organisation
       FROM users u LEFT JOIN hospitals h ON h.id = u.hospital_id ORDER BY (u.status = 'pending') DESC, u.created_at DESC`,
    )
    .all() as (AccountRow & { organisation: string | null; lastLoginAt: string | null })[];
  const accounts = rows
    .map((r) => ({ ...r, organisation: r.organisation ?? undefined, lastLoginAt: r.lastLoginAt ?? undefined }))
    .filter((r) => (!filters.status || filters.status === "all" || r.status === filters.status) && (!filters.role || filters.role === "all" || r.role === filters.role));
  const all = rows.length;
  const pending = rows.filter((r) => r.status === "pending").length;
  return { accounts, counts: { all, pending } };
}

/** PATCH /admin/users/:id { status } — approve a pending hospital account, suspend or reactivate. */
export async function setAccountStatus(userId: string, status: "active" | "suspended") {
  if (status !== "active" && status !== "suspended") throw new ApiError("Invalid status");
  const me = currentUser();
  if (userId === me.id) throw new ApiError("You cannot change your own account.", "forbidden", 403);
  const sql = getDb();
  const target = sql.prepare("SELECT id, name, role, status FROM users WHERE id = ?").get(userId) as
    | { id: string; name: string; role: string; status: string }
    | undefined;
  if (!target) throw new ApiError("Account not found", "not_found", 404);
  if (target.role === "admin") throw new ApiError("Admin accounts are managed outside the app.", "forbidden", 403);
  const verb = target.status === "pending" && status === "active" ? "Approved" : status === "suspended" ? "Suspended" : "Reactivated";
  return mutate((db) => {
    sql.prepare("UPDATE users SET status = ? WHERE id = ?").run(status, userId);
    if (status === "suspended") sql.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
    db.adminActivity.unshift({ id: newId("a"), at: new Date().toISOString(), actor: me.name, text: `${verb} the ${target.role} account of ${target.name}.`, portal: "admin", href: "/admin/users" });
    return { id: userId, status };
  });
}
