/**
 * Patient portal data access.
 * Each function maps to one future endpoint / Supabase query.
 */
import type {
  BookingRequestInput,
  CentreSearchParams,
  Complaint,
  DaySlots,
  NewComplaintInput,
  NewReviewInput,
  Review,
} from "@/types";
import { session as DEMO_SESSION } from "../context";
import { generateReminders } from "../reminders";
import { addDays, daysFromToday, formatDate, now, today } from "@/lib/format";
import { ApiError, mutate, newId, readDb, respond, type DemoDB } from "./store";
import {
  centreById,
  centreSummary,
  complaintView,
  distanceKm,
  followUpView,
  isTestDone,
  prescribedTestView,
  reportView,
  testByCode,
  type CentreResult,
} from "./views";

const me = (db: DemoDB) => db.patients.find((p) => p.id === DEMO_SESSION.patientId)!;

const NEARBY_KM = 15;

/** Centres within 15 km where this test is confirmed or awaiting confirmation today. */
function nearbyCentresFor(db: DemoDB, testCode: string) {
  const patient = me(db);
  return db.centres.filter((c) => {
    const o = c.offerings.find((x) => x.testCode === testCode);
    return (
      o &&
      (o.availability === "confirmed" || o.availability === "awaiting") &&
      !c.hiddenFromAvailableToday &&
      c.verificationStatus !== "pending" &&
      distanceKm({ ...patient.mapPos, lat: patient.lat, lng: patient.lng }, { ...c.mapPos, lat: c.lat, lng: c.lng }) <= NEARBY_KM
    );
  }).length;
}

function myTests(db: DemoDB) {
  return db.prescribedTests
    .filter((t) => t.patientId === DEMO_SESSION.patientId)
    .map((t) => ({
      ...prescribedTestView(db, t),
      nearbyCentres: isTestDone(t) ? 0 : nearbyCentresFor(db, t.testCode),
    }))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export type MyTest = ReturnType<typeof myTests>[number];

export interface AgendaItem {
  id: string;
  date: string;
  time: string;
  title: string;
  detail: string;
  kind: "booking" | "follow-up" | "todo";
  status: "confirmed" | "requested" | "follow-up" | "todo";
  note?: string;
  href: string;
}

/** GET /patient/dashboard */
export function getPatientDashboard() {
  return respond(() => {
    const db = readDb();
    const patient = me(db);
    const tests = myTests(db);
    const done = tests.filter(isTestDone);
    const open = tests.filter((t) => !isTestDone(t));
    const toBook = open.filter((t) => t.status === "not-booked");
    const nextDue = open[0];
    const hospital = db.hospitals.find((h) => h.id === patient.hospitalId)!;
    const doctor = db.doctors.find((d) => d.id === patient.assignedDoctorId)!;
    const followUps = db.followUps
      .filter((f) => f.patientId === patient.id && f.status === "scheduled")
      .map((f) => followUpView(db, f));

    const agenda: AgendaItem[] = [
      ...tests
        .filter((t) => t.booking && ["confirmed", "requested"].includes(t.booking.status))
        .map((t) => ({
          id: t.booking!.id,
          date: t.booking!.date,
          time: t.booking!.time,
          title: t.test.name,
          detail: t.centre ? `${t.centre.name}, ${distanceKm({ ...patient.mapPos, lat: patient.lat, lng: patient.lng }, { ...t.centre.mapPos, lat: t.centre.lat, lng: t.centre.lng })} km` : "",
          kind: "booking" as const,
          status: t.booking!.status === "confirmed" ? ("confirmed" as const) : ("requested" as const),
          note: t.test.fastingHours ? `Fast for ${t.test.fastingHours} hours before` : undefined,
          href: "/patient/tests",
        })),
      ...followUps.map((f) => ({
        id: f.id,
        date: f.date,
        time: f.time,
        title: "Doctor review",
        detail: f.mode === "video" ? "Video call" : f.mode === "phone" ? "Phone call" : "At the hospital",
        kind: "follow-up" as const,
        status: "follow-up" as const,
        href: "/patient/reminders",
      })),
      ...toBook.map((t) => ({
        id: t.id,
        date: t.dueDate,
        time: "",
        title: `Book ${t.test.name.charAt(0).toLowerCase()}${t.test.name.slice(1)}`,
        detail: `Before ${formatDate(t.dueDate)}`,
        kind: "todo" as const,
        status: "todo" as const,
        href: `/patient/centres?test=${t.testCode}&for=${t.id}`,
      })),
    ].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    return {
      patient,
      hospital,
      doctor,
      tests,
      doneCount: done.length,
      totalCount: tests.length,
      toBook,
      nextDue,
      nextDueInDays: nextDue ? daysFromToday(nextDue.dueDate) : undefined,
      followUps,
      agenda,
    };
  });
}

/** GET /patient/tests */
export function listMyTests() {
  return respond(() => {
    const db = readDb();
    const patient = me(db);
    return {
      tests: myTests(db),
      hospital: db.hospitals.find((h) => h.id === patient.hospitalId)!,
      doctor: db.doctors.find((d) => d.id === patient.assignedDoctorId)!,
    };
  });
}

/** GET /centres/search */
export function searchCentres(params: CentreSearchParams) {
  return respond(() => {
    const db = readDb();
    const patient = me(db);
    const hasCustomCoords = typeof params.userLat === "number" && typeof params.userLng === "number" && Number.isFinite(params.userLat) && Number.isFinite(params.userLng);
    const origin = hasCustomCoords
      ? { lat: params.userLat!, lng: params.userLng! }
      : { ...patient.mapPos, lat: patient.lat, lng: patient.lng };
    const q = params.query?.trim().toLowerCase();
    const candidates: CentreResult[] = db.centres
      .map((c) => ({
        ...centreSummary(db, c),
        distanceKm: distanceKm(origin, { ...c.mapPos, lat: c.lat, lng: c.lng }),
        offering: params.testCode ? c.offerings.find((o) => o.testCode === params.testCode) : undefined,
      }))
      .filter((c) => (params.testCode ? (Boolean(c.offering) || (Boolean(q) && !params.availableTodayOnly)) : true))
      .filter((c) => (params.maxDistanceKm ? c.distanceKm <= params.maxDistanceKm : true))
      .filter((c) => (params.ownership && params.ownership !== "all" ? c.ownership === params.ownership : true))
      .filter((c) =>
        q
          ? [c.name, c.block, c.address, ...c.offerings.map((o) => testByCode(db, o.testCode).name)]
              .join(" ")
              .toLowerCase()
              .includes(q)
          : true,
      );

    // "Available today" never shows outdated or contradicted data as live.
    // Centres it removes are returned separately, with the reason, so the
    // patient can see why rather than wonder where a nearby centre went.
    const hiddenReason = (c: CentreResult): string | undefined => {
      if (c.hiddenFromAvailableToday) return c.hiddenReason ?? "Hidden while our team checks reports from patients.";
      if (!c.openToday) return "Closed today.";
      if (params.testCode && !c.offering) return "This test is not listed at this centre.";
      if (c.offering?.availability === "unavailable") return "Not available right now, as reported to us.";
      if (c.offering?.availability === "outdated") return "Needs reconfirmation — last update is too old to show as confirmed.";
      if (c.verificationStatus === "pending") return "Centre verification pending — our team has not visited yet.";
      return undefined;
    };

    const rank = (r: CentreResult) =>
      r.offering?.availability === "confirmed" && !r.hiddenFromAvailableToday
        ? 0
        : r.offering?.availability === "awaiting"
          ? 1
          : r.offering
            ? 2
            : 3;
    const order = (a: CentreResult, b: CentreResult) =>
      rank(a) - rank(b) || b.trustScore - a.trustScore || a.distanceKm - b.distanceKm;

    const patientCoords =
      hasCustomCoords
        ? { lat: params.userLat!, lng: params.userLng! }
        : typeof patient.lat === "number" && typeof patient.lng === "number"
          ? { lat: patient.lat, lng: patient.lng }
          : undefined;

    const none: (CentreResult & { reason: string })[] = [];
    if (!params.availableTodayOnly) {
      return { results: candidates.sort(order), hidden: none, patientPos: patient.mapPos, patientCoords, patientArea: patient.block };
    }
    return {
      results: candidates.filter((c) => !hiddenReason(c)).sort(order),
      hidden: candidates
        .filter((c) => hiddenReason(c))
        .map((c) => ({ ...c, reason: hiddenReason(c)! }))
        .sort((a, b) => a.distanceKm - b.distanceKm),
      patientPos: patient.mapPos,
      patientCoords,
      patientArea: patient.block,
    };
  });
}

/** GET /centres/:id */
export function getCentreForPatient(centreId: string) {
  return respond(() => {
    const db = readDb();
    const centre = centreById(db, centreId);
    if (!centre) return null;
    const tests = myTests(db);
    const patient = me(db);
    return {
      centre: {
        ...centre,
        distanceKm: distanceKm({ ...patient.mapPos, lat: patient.lat, lng: patient.lng }, { ...centre.mapPos, lat: centre.lat, lng: centre.lng }),
      },
      offerings: centre.offerings.map((o) => ({ ...o, test: testByCode(db, o.testCode) })),
      allTests: db.testTypes,
      myPrescribedTestCodes: tests.filter((t) => !isTestDone(t)).map((t) => t.testCode),
      reviews: db.reviews.filter((r) => r.centreId === centreId).sort((a, b) => b.date.localeCompare(a.date)),
      lastRecord: db.verificationRecords
        .filter((r) => r.centreId === centreId)
        .sort((a, b) => b.visitDate.localeCompare(a.visitDate))[0],
      trustModel: db.trustScoreModel,
      openTasks: tests.filter(
        (t) =>
          t.status === "not-booked" &&
          centre.offerings.some(
            (o) => o.testCode === t.testCode && (o.availability === "confirmed" || o.availability === "awaiting"),
          ),
      ),
    };
  });
}

/** Demo slot generator: deterministic per centre so screens are stable. */
function demoSlots(centreId: string, hours: string): DaySlots[] {
  const closesEarly = hours.includes("2 PM");
  const times = closesEarly
    ? ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"]
    : ["08:00", "08:30", "09:00", "09:30", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00"];
  const seed = [...centreId].reduce((s, ch) => s + ch.charCodeAt(0), 0);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today(), i);
    const isSunday = new Date(`${date}T00:00:00+05:30`).getUTCDay() === 0;
    return {
      date,
      slots: times.map((time, j) => ({
        time,
        available: !isSunday && !(i === 0 && j < 4) && (seed + i * 7 + j * 3) % 5 !== 0,
      })),
    };
  });
}

/** GET /bookings/new?centre=&test= */
export function getBookingContext(centreId: string, prescribedTestId?: string, testCode?: string) {
  return respond(() => {
    const db = readDb();
    const centre = centreById(db, centreId);
    if (!centre) return null;
    const tests = myTests(db);
    const prescribed =
      tests.find((t) => t.id === prescribedTestId) ??
      tests.find((t) => t.testCode === testCode && !isTestDone(t)) ??
      tests.find((t) => t.status === "not-booked" && centre.offerings.some((o) => o.testCode === t.testCode));
    const offering = prescribed ? centre.offerings.find((o) => o.testCode === prescribed.testCode) : undefined;
    const patient = me(db);
    return {
      centre: {
        ...centre,
        distanceKm: distanceKm({ ...patient.mapPos, lat: patient.lat, lng: patient.lng }, { ...centre.mapPos, lat: centre.lat, lng: centre.lng }),
      },
      prescribed,
      offering,
      bookable: tests.filter((t) => t.status === "not-booked" && centre.offerings.some((o) => o.testCode === t.testCode)),
      slots: demoSlots(centre.id, centre.hours),
      patient: me(db),
    };
  });
}

/**
 * POST /bookings
 * Creates a booking REQUEST. The centre confirms it on their side;
 * the prototype never pretends a centre has confirmed.
 */
export function requestBooking(input: BookingRequestInput) {
  return mutate((db) => {
    const test = db.prescribedTests.find((t) => t.id === input.prescribedTestId && t.patientId === DEMO_SESSION.patientId);
    if (!test) throw new ApiError("Test not found", "not_found", 404);
    if (!db.centres.some((c) => c.id === input.centreId)) throw new ApiError("Centre not found", "not_found", 404);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !/^\d{2}:\d{2}$/.test(input.time)) throw new ApiError("Choose a valid date and time");
    if (test.bookingId && db.bookings.some((b) => b.id === test.bookingId && b.status !== "cancelled")) throw new ApiError("This test is already booked. Cancel the booking first.", "conflict", 409);
    const id = newId("b");
    const ref = `PH-${id.replace(/[^a-z0-9]/gi, "").slice(-4).toUpperCase()}-${test.testCode.slice(0, 3)}`;
    const booking = {
      id,
      ref,
      patientId: test.patientId,
      prescribedTestId: test.id,
      centreId: input.centreId,
      testCode: test.testCode,
      date: input.date,
      time: input.time,
      status: "requested" as const,
      createdAt: now(),
    };
    db.bookings.push(booking);
    test.bookingId = id;
    test.status = "booking-requested";
    const centre = db.centres.find((c) => c.id === input.centreId);
    db.hospitalActivity.unshift({
      id: newId("h"),
      at: now(),
      actor: me(db).name,
      text: `Requested ${testByCode(db, test.testCode).name} at ${centre?.name}.`,
      portal: "hospital",
      href: "/hospital/tests",
    });
    return booking;
  });
}

/** DEMO ONLY: stands in for the centre accepting the request on their dashboard. */
export function demoCentreConfirmsBooking(bookingId: string) {
  return mutate((db) => {
    const b = db.bookings.find((x) => x.id === bookingId && x.patientId === DEMO_SESSION.patientId);
    if (!b) throw new ApiError("Booking not found", "not_found", 404);
    b.status = "confirmed";
    const t = db.prescribedTests.find((x) => x.id === b.prescribedTestId);
    if (t) t.status = "confirmed";
    return true;
  });
}

export function cancelBooking(bookingId: string) {
  return mutate((db) => {
    const b = db.bookings.find((x) => x.id === bookingId && x.patientId === DEMO_SESSION.patientId);
    if (!b) throw new ApiError("Booking not found", "not_found", 404);
    b.status = "cancelled";
    const t = db.prescribedTests.find((x) => x.id === b.prescribedTestId);
    if (t) {
      t.status = "not-booked";
      t.bookingId = undefined;
    }
    return true;
  });
}

/** GET /patient/reports */
export function listMyReports() {
  return respond(() => {
    const db = readDb();
    const tests = myTests(db);
    return {
      reports: db.reports
        .filter((r) => r.patientId === DEMO_SESSION.patientId)
        .map((r) => reportView(db, r))
        .sort((a, b) => (b.uploadedAt ?? b.testDate).localeCompare(a.uploadedAt ?? a.testDate)),
      awaiting: tests.filter((t) => !t.report && !isTestDone(t)),
    };
  });
}

/** GET /patient/feedback */
export function getMyFeedback() {
  return respond(() => {
    const db = readDb();
    const visited = new Set(
      db.bookings.filter((b) => b.patientId === DEMO_SESSION.patientId).map((b) => b.centreId),
    );
    const patient = me(db);
    return {
      complaints: db.complaints
        .filter((c) => c.patientId === DEMO_SESSION.patientId)
        .map((c) => complaintView(db, c))
        .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)),
      reviews: db.reviews.filter((r) => r.author.startsWith(patient.name.split(" ")[0])),
      centres: db.centres
        .map((c) => ({
          ...centreSummary(db, c),
          visited: visited.has(c.id),
          distanceKm: distanceKm({ ...patient.mapPos, lat: patient.lat, lng: patient.lng }, { ...c.mapPos, lat: c.lat, lng: c.lng }),
        }))
        .sort((a, b) => Number(b.visited) - Number(a.visited) || a.distanceKm - b.distanceKm),
      testTypes: db.testTypes,
    };
  });
}

/** POST /complaints */
export function submitComplaint(input: NewComplaintInput) {
  return mutate((db) => {
    const patient = me(db);
    const code = `CMP-${1046 + db.complaints.filter((c) => c.id.includes("demo")).length}`;
    const complaint: Complaint = {
      id: newId("cmp"),
      code,
      centreId: input.centreId,
      patientId: patient.id,
      submittedBy: patient.name,
      category: input.category,
      testCode: input.testCode,
      description: input.description,
      receivedAt: now(),
      status: "new",
      verifiedVisit: db.bookings.some((b) => b.patientId === patient.id && b.centreId === input.centreId),
      relatedComplaintIds: [],
      notes: [],
      centreResponses: [],
      correctiveActions: [],
    };
    db.complaints.unshift(complaint);
    db.adminActivity.unshift({
      id: newId("a"),
      at: complaint.receivedAt,
      actor: "Patient",
      text: `New complaint ${code} for ${db.centres.find((c) => c.id === input.centreId)?.name}.`,
      portal: "admin",
      href: `/admin/complaints/${complaint.id}`,
    });
    return complaint;
  });
}

/** POST /reviews */
export function submitReview(input: NewReviewInput) {
  return mutate((db) => {
    const patient = me(db);
    const review: Review = {
      id: newId("rv"),
      centreId: input.centreId,
      author: `${patient.name.split(" ")[0]} ${patient.name.split(" ")[1]?.[0] ?? ""}.`,
      rating: input.rating,
      text: input.text,
      date: today(),
      verifiedVisit: db.bookings.some((b) => b.patientId === patient.id && b.centreId === input.centreId),
      testCode: input.testCode,
    };
    db.reviews.unshift(review);
    return review;
  });
}

/** GET /patient/aftercare */
export function getAftercare() {
  return respond(() => {
    // Idempotent: creates any reminders that are now due for this patient, then reads them.
    generateReminders({ patientId: DEMO_SESSION.patientId });
    const db = readDb();
    const patient = me(db);
    const plan = db.dischargePlans.find((p) => p.patientId === patient.id && p.status === "published");
    return {
      patient,
      plan,
      doctor: db.doctors.find((d) => d.id === plan?.doctorId),
      hospital: db.hospitals.find((h) => h.id === patient.hospitalId)!,
      reminders: db.reminders
        .filter((r) => r.patientId === patient.id && r.auto?.state !== "cancelled")
        .sort((a, b) => b.at.localeCompare(a.at)),
      upcomingTests: myTests(db).filter((t) => !isTestDone(t)),
      followUps: db.followUps
        .filter((f) => f.patientId === patient.id)
        .map((f) => followUpView(db, f)),
      emergencyContacts: db.emergencyContacts,
    };
  });
}

export function acknowledgeReminder(id: string) {
  return mutate((db) => {
    const r = db.reminders.find((x) => x.id === id && x.patientId === DEMO_SESSION.patientId);
    if (!r) throw new ApiError("Reminder not found", "not_found", 404);
    r.acknowledged = true;
    return true;
  });
}

/** PATCH /patient/caregiver */
export function updateCaregiver(input: { name: string; relation: string; phone: string; notifications: boolean }) {
  return mutate((db) => {
    const p = me(db);
    p.caregiver = { ...input };
    return p.caregiver;
  });
}

export function getMe() {
  return respond(() => me(readDb()));
}

/** GET /trust-model (public explanation of the score) */
export function getTrustModel() {
  return respond(() => readDb().trustScoreModel);
}
