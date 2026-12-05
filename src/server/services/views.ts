/**
 * View models: the joined shapes the UI consumes.
 *
 * In production these are what API endpoints (or Supabase views / RPCs)
 * return. Derived fields such as trustScore and distanceKm are computed
 * here to stand in for the server; components never compute them.
 */
import { trackingStatus, type TrackingStatus } from "@/lib/tracking";
import type {
  Booking,
  Complaint,
  DiagnosticCentre,
  Doctor,
  FollowUpAppointment,
  Patient,
  PrescribedTest,
  Report,
  StaffUser,
  TestType,
  TrustScoreModel,
  VerificationRecord,
  VerificationVisit,
} from "@/types";
import { daysFromToday, today } from "@/lib/format";
import { haversineKm } from "@/lib/geo";
import type { DemoDB } from "./store";

export interface CentreSummary extends DiagnosticCentre {
  trustScore: number;
  openComplaints: number;
}

export interface CentreResult extends CentreSummary {
  distanceKm: number;
  offering?: DiagnosticCentre["offerings"][number];
}

export interface PrescribedTestView extends PrescribedTest {
  test: TestType;
  patient: Patient;
  booking?: Booking;
  centre?: CentreSummary;
  report?: Report;
  daysUntilDue: number;
  isOverdue: boolean;
  /** Pending · Upcoming · Due today · Overdue · booking statuses · Completed (Asia/Kolkata date). */
  tracking: TrackingStatus;
}

export interface ReportView extends Report {
  test: TestType;
  patient: Patient;
  centre: CentreSummary;
}

export interface ComplaintView extends Complaint {
  centre: CentreSummary;
  test?: TestType;
  assignee?: StaffUser;
  ageDays: number;
}

export interface VisitView extends VerificationVisit {
  centre: CentreSummary;
  assignee?: StaffUser;
  isOverdue: boolean;
  record?: VerificationRecord;
  complaint?: Complaint;
}

export interface FollowUpView extends FollowUpAppointment {
  patient: Patient;
  doctor: Doctor;
}

export const OPEN_COMPLAINT_STATUSES: Complaint["status"][] = [
  "new",
  "under-review",
  "awaiting-centre",
  "site-visit-required",
];

const DONE_STATUSES: PrescribedTest["status"][] = ["completed", "report-uploaded"];

export function isTestDone(t: PrescribedTest) {
  return DONE_STATUSES.includes(t.status);
}

export function computeTrustScore(centre: DiagnosticCentre, model: TrustScoreModel): number {
  const total = model.components.reduce(
    (sum, c) => sum + (centre.componentScores[c.key] * c.weight) / 100,
    0,
  );
  const weightSum = model.components.reduce((s, c) => s + c.weight, 0) || 100;
  return Math.round((total * 100) / weightSum);
}

export interface GeoPoint {
  x: number;
  y: number;
  lat?: number;
  lng?: number;
}

/** Real Haversine distance when lat/lng are present; falls back to demo map coordinates only if missing. */
export function distanceKm(
  a: { x?: number; y?: number; lat?: number; lng?: number },
  b: { x?: number; y?: number; lat?: number; lng?: number },
) {
  if (typeof a.lat === "number" && typeof a.lng === "number" && typeof b.lat === "number" && typeof b.lng === "number") {
    return haversineKm({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng });
  }
  if (typeof a.x === "number" && typeof a.y === "number" && typeof b.x === "number" && typeof b.y === "number") {
    return Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 3.5) / 10;
  }
  return 0;
}

export function testByCode(db: DemoDB, code: string): TestType {
  return (
    db.testTypes.find((t) => t.code === code) ?? {
      code,
      name: code,
      nameHi: code,
      shortName: code,
      category: "blood",
      turnaroundHours: 24,
    }
  );
}

export function centreSummary(db: DemoDB, centre: DiagnosticCentre): CentreSummary {
  return {
    ...centre,
    trustScore: computeTrustScore(centre, db.trustScoreModel),
    openComplaints: db.complaints.filter(
      (c) => c.centreId === centre.id && OPEN_COMPLAINT_STATUSES.includes(c.status),
    ).length,
  };
}

export function centreById(db: DemoDB, id: string): CentreSummary | undefined {
  const c = db.centres.find((x) => x.id === id);
  return c ? centreSummary(db, c) : undefined;
}

export function prescribedTestView(db: DemoDB, t: PrescribedTest): PrescribedTestView {
  const booking = t.bookingId ? db.bookings.find((b) => b.id === t.bookingId) : undefined;
  const report = t.reportId ? db.reports.find((r) => r.id === t.reportId) : undefined;
  const daysUntilDue = daysFromToday(t.dueDate);
  return {
    ...t,
    test: testByCode(db, t.testCode),
    patient: db.patients.find((p) => p.id === t.patientId)!,
    booking,
    centre: booking ? centreById(db, booking.centreId) : undefined,
    report,
    daysUntilDue,
    tracking: trackingStatus(t, today()),
    isOverdue: daysUntilDue < 0 && !isTestDone(t),
  };
}

export function reportView(db: DemoDB, r: Report): ReportView {
  return {
    ...r,
    test: testByCode(db, r.testCode),
    patient: db.patients.find((p) => p.id === r.patientId)!,
    centre: centreById(db, r.centreId)!,
  };
}

export function complaintView(db: DemoDB, c: Complaint): ComplaintView {
  return {
    ...c,
    centre: centreById(db, c.centreId)!,
    test: c.testCode ? testByCode(db, c.testCode) : undefined,
    assignee: db.staff.find((s) => s.id === c.assignedTo),
    ageDays: Math.max(0, -daysFromToday(c.receivedAt)),
  };
}

export function visitView(db: DemoDB, v: VerificationVisit): VisitView {
  return {
    ...v,
    centre: centreById(db, v.centreId)!,
    assignee: db.staff.find((s) => s.id === v.assignedTo),
    isOverdue: v.status === "scheduled" && v.date < today(),
    record: v.recordId ? db.verificationRecords.find((r) => r.id === v.recordId) : undefined,
    complaint: v.complaintId ? db.complaints.find((c) => c.id === v.complaintId) : undefined,
  };
}

export function followUpView(db: DemoDB, f: FollowUpAppointment): FollowUpView {
  return {
    ...f,
    patient: db.patients.find((p) => p.id === f.patientId)!,
    doctor: db.doctors.find((d) => d.id === f.doctorId)!,
  };
}
