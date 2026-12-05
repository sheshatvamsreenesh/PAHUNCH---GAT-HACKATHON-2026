/**
 * Domain types shared by all three portals.
 *
 * These mirror the tables we expect in the Supabase/Postgres schema.
 * IDs are strings so they can become UUIDs later without UI changes.
 * Dates are ISO strings: "2026-12-08" for days, full ISO for timestamps.
 */

export type ID = string;
export type ISODate = string;
export type ISODateTime = string;

export type Role = "hospital" | "admin" | "patient";
export type Language = "en" | "hi" | "kn" | "te" | "ta" | "ml" | "mr" | "pa";

/* ------------------------------------------------------------------ */
/* People and organisations                                           */
/* ------------------------------------------------------------------ */

export interface Hospital {
  id: ID;
  name: string;
  shortName: string;
  district: string;
  state: string;
}

export interface Doctor {
  id: ID;
  hospitalId: ID;
  name: string;
  initials: string;
  specialty: string;
}

export interface StaffUser {
  id: ID;
  name: string;
  initials: string;
  role: Role;
  title: string;
  organisation: string;
}

export interface Caregiver {
  name: string;
  relation: string;
  phone: string;
  notifications: boolean;
}

export type FollowUpStatus = "on-track" | "due-soon" | "overdue" | "completed";

export interface Patient {
  id: ID;
  abhaId?: string;
  name: string;
  nameHi?: string;
  age: number;
  sex: "M" | "F";
  phone: string;
  village: string;
  block: string;
  district: string;
  preferredLanguage: Language;
  hospitalId: ID;
  assignedDoctorId: ID;
  admittedOn: ISODate;
  dischargeDate: ISODate;
  diagnosis: string;
  followUpStatus: FollowUpStatus;
  caregiver?: Caregiver;
  /** Position on the demo map (0–100). Real build: lat/lng from address. */
  mapPos: { x: number; y: number };
  lat?: number;
  lng?: number;
}

/* ------------------------------------------------------------------ */
/* Tests and discharge plans                                          */
/* ------------------------------------------------------------------ */

export type TestCategory = "blood" | "imaging" | "cardiac" | "urine" | "microbiology";

export interface TestType {
  code: string;
  name: string;
  nameHi: string;
  shortName: string;
  category: TestCategory;
  preparation?: string;
  fastingHours?: number;
  turnaroundHours: number;
}

/**
 * Lifecycle of one prescribed test, as the patient sees it.
 * pending: prescribed, booking window not open yet.
 * not-booked: due window open, no booking request.
 */
export type TestStatus =
  | "pending"
  | "not-booked"
  | "booking-requested"
  | "confirmed"
  | "sample-collected"
  | "completed"
  | "report-uploaded";

export interface PrescribedTest {
  id: ID;
  planId: ID;
  patientId: ID;
  testCode: string;
  dueDate: ISODate;
  status: TestStatus;
  instructions?: string;
  bookingId?: ID;
  reportId?: ID;
  completedOn?: ISODate;
}

export interface Medication {
  id: ID;
  name: string;
  dose: string;
  frequency: string;
  timing: ("morning" | "afternoon" | "night")[];
  withFood: "before" | "after" | "any";
  durationDays: number;
  instructions?: string;
}

export type AppointmentMode = "in-person" | "video" | "phone";

export interface FollowUpAppointment {
  id: ID;
  patientId: ID;
  doctorId: ID;
  date: ISODate;
  time: string;
  mode: AppointmentMode;
  purpose: string;
  status: "scheduled" | "completed" | "missed" | "cancelled";
}

export interface DischargePlan {
  id: ID;
  patientId: ID;
  hospitalId: ID;
  doctorId: ID;
  dischargeDate: ISODate;
  diagnosis: string;
  summary: string;
  testIds: ID[];
  medications: Medication[];
  followUpIds: ID[];
  warningSigns: string[];
  remindCaregiver: boolean;
  status: "draft" | "published";
  publishedAt?: ISODateTime;
}

/* ------------------------------------------------------------------ */
/* Diagnostic centres, availability and trust                         */
/* ------------------------------------------------------------------ */

export type CentreOwnership = "government" | "private";

/**
 * What the patient is shown for a test at a centre.
 * outdated: we have data but it is too old to present as live.
 */
export type AvailabilityStatus = "confirmed" | "unavailable" | "awaiting" | "outdated";

export interface CentreTestOffering {
  testCode: string;
  price: number;
  availability: AvailabilityStatus;
  updatedAt: ISODateTime;
  updatedBy: "centre" | "verification-team" | "patient-reports";
}

export type VerificationStatus = "verified" | "due" | "overdue" | "flagged" | "pending";

export interface TrustComponentScores {
  availabilityAccuracy: number;
  verificationStatus: number;
  patientFeedback: number;
  complaintResolution: number;
  informationAccuracy: number;
}

export interface ScoreHistoryPoint {
  month: string;
  score: number;
}

export interface DiagnosticCentre {
  id: ID;
  code: string;
  name: string;
  ownership: CentreOwnership;
  kind: "PHC" | "CHC" | "District hospital lab" | "Private lab" | "Imaging centre";
  address: string;
  block: string;
  district: string;
  phone: string;
  hours: string;
  openToday: boolean;
  mapPos: { x: number; y: number };
  lat?: number;
  lng?: number;
  offerings: CentreTestOffering[];
  verificationStatus: VerificationStatus;
  lastVisit?: ISODate;
  nextVisit?: ISODate;
  /** 0–100 sub-scores; the weighted total is computed from TrustScoreModel. */
  componentScores: TrustComponentScores;
  scoreHistory: ScoreHistoryPoint[];
  rating: number;
  ratingCount: number;
  verifiedReviews: number;
  hiddenFromAvailableToday?: boolean;
  hiddenReason?: string;
}

export interface TrustScoreComponent {
  key: keyof TrustComponentScores;
  label: string;
  weight: number;
  description: string;
  source: "automated" | "centre-entered" | "team-verified" | "patients";
}

export interface TrustScoreModel {
  version: string;
  updatedAt: ISODate;
  components: TrustScoreComponent[];
  thresholds: { good: number; fair: number };
}

export interface Review {
  id: ID;
  centreId: ID;
  author: string;
  rating: number;
  text: string;
  date: ISODate;
  verifiedVisit: boolean;
  testCode?: string;
}

/* ------------------------------------------------------------------ */
/* Bookings and reports                                               */
/* ------------------------------------------------------------------ */

export type BookingStatus =
  | "requested"
  | "confirmed"
  | "sample-collected"
  | "completed"
  | "rejected"
  | "cancelled";

export interface Booking {
  id: ID;
  ref: string;
  patientId: ID;
  prescribedTestId: ID;
  centreId: ID;
  testCode: string;
  date: ISODate;
  time: string;
  status: BookingStatus;
  createdAt: ISODateTime;
  note?: string;
}

export interface TimeSlot {
  time: string;
  available: boolean;
}

export interface DaySlots {
  date: ISODate;
  slots: TimeSlot[];
}

export type ReportStatus = "pending" | "uploaded" | "under-review" | "verified" | "flagged";

export interface ReportValue {
  label: string;
  value: string;
  range: string;
  flag?: "high" | "low";
}

export interface ReportEvent {
  at: ISODateTime;
  actor: string;
  action: string;
  note?: string;
}

export interface Report {
  id: ID;
  patientId: ID;
  prescribedTestId: ID;
  bookingId?: ID;
  bookingRef?: string;
  centreId: ID;
  testCode: string;
  testDate: ISODate;
  uploadedAt?: ISODateTime;
  uploadedBy?: "centre" | "patient";
  status: ReportStatus;
  fileName?: string;
  pages?: number;
  values: ReportValue[];
  impression?: string;
  reviewedBy?: string;
  history: ReportEvent[];
}

/* ------------------------------------------------------------------ */
/* Complaints and verification                                        */
/* ------------------------------------------------------------------ */

export type ComplaintCategory =
  | "test-unavailable"
  | "incorrect-info"
  | "service"
  | "report-issue"
  | "overcharging";

export type ComplaintStatus =
  | "new"
  | "under-review"
  | "awaiting-centre"
  | "site-visit-required"
  | "resolved"
  | "rejected";

export interface ComplaintEntry {
  id: ID;
  at: ISODateTime;
  author: string;
  text: string;
}

export interface Complaint {
  id: ID;
  code: string;
  centreId: ID;
  patientId?: ID;
  submittedBy: string;
  category: ComplaintCategory;
  testCode?: string;
  description: string;
  receivedAt: ISODateTime;
  status: ComplaintStatus;
  assignedTo?: ID;
  verifiedVisit: boolean;
  relatedComplaintIds: ID[];
  notes: ComplaintEntry[];
  centreResponses: ComplaintEntry[];
  correctiveActions: ComplaintEntry[];
  visitId?: ID;
  closingNote?: string;
}

export type EquipmentState = "working" | "intermittent" | "not-working";

export interface VerificationRecord {
  id: ID;
  centreId: ID;
  visitId?: ID;
  visitDate: ISODate;
  officerId: ID;
  testsChecked: { testCode: string; available: boolean; note?: string }[];
  equipment: { name: string; state: EquipmentState }[];
  reagents: "adequate" | "low" | "out";
  staff: "full" | "partial" | "absent";
  observations: string;
  attachments: { name: string; sizeKb: number }[];
  outcome: "verified" | "verified-with-issues" | "failed";
  nextVisit: ISODate;
}

export type VisitReason = "routine" | "complaint" | "new-centre" | "re-check";

export interface VerificationVisit {
  id: ID;
  centreId: ID;
  date: ISODate;
  assignedTo: ID;
  reason: VisitReason;
  complaintId?: ID;
  status: "scheduled" | "completed" | "cancelled";
  recordId?: ID;
  notes?: string;
}

/* ------------------------------------------------------------------ */
/* Reminders, alerts and activity                                     */
/* ------------------------------------------------------------------ */

export type ReminderKind = "test" | "medication" | "follow-up" | "report" | "caregiver";

export interface Reminder {
  id: ID;
  patientId: ID;
  kind: ReminderKind;
  title: string;
  body: string;
  at: ISODateTime;
  channel: "sms" | "app" | "voice-call";
  recipient: "patient" | "caregiver";
  acknowledged: boolean;
  /** Set on reminders generated from the hospital's clinician-approved rule (src/server/reminders.ts). */
  auto?: {
    testId: ID;
    testName: string;
    dueDate: ISODate;
    /** Days before the due date; -1 = the "overdue" reminder. */
    offsetDays: number;
    /** "active" until the test is done, cancelled or its due date changes. In-app only: never sent by SMS/call. */
    state: "active" | "cancelled";
  };
}

export interface EmergencyContact {
  name: string;
  detail: string;
  phone: string;
  kind: "ambulance" | "hospital" | "doctor" | "caregiver";
}

export interface ActivityItem {
  id: ID;
  at: ISODateTime;
  actor: string;
  text: string;
  portal: Role;
  href?: string;
}

/* ------------------------------------------------------------------ */
/* Request shapes (what forms submit; becomes API payloads later)     */
/* ------------------------------------------------------------------ */

export interface CentreSearchParams {
  testCode?: string;
  query?: string;
  maxDistanceKm?: number;
  ownership?: CentreOwnership | "all";
  availableTodayOnly?: boolean;
  userLat?: number;
  userLng?: number;
}

export interface ExternalFacility {
  id: string;
  osmType: "node" | "way" | "relation";
  osmId: number;
  name: string;
  category: string;
  address?: string;
  phone?: string;
  hours?: string;
  lat: number;
  lng: number;
  distanceKm: number;
  osmUrl: string;
  source: "openstreetmap";
  verifiedByPahunch: false;
}

export interface GeocodeResult {
  id: string;
  displayName: string;
  lat: number;
  lng: number;
  type: string;
}

export interface NewComplaintInput {
  centreId: ID;
  category: ComplaintCategory;
  testCode?: string;
  description: string;
}

export interface NewReviewInput {
  centreId: ID;
  rating: number;
  text: string;
  testCode?: string;
}

export interface BookingRequestInput {
  prescribedTestId: ID;
  centreId: ID;
  date: ISODate;
  time: string;
}

export interface DischargePlanInput {
  patientId: ID;
  doctorId: ID;
  dischargeDate: ISODate;
  diagnosis: string;
  summary: string;
  tests: { testCode: string; dueDate: ISODate; instructions?: string }[];
  medications: Omit<Medication, "id">[];
  followUps: Omit<FollowUpAppointment, "id" | "patientId" | "status">[];
  warningSigns: string[];
  remindCaregiver: boolean;
}

export type VerificationInput = Omit<VerificationRecord, "id">;
