/**
 * Test tracking: one status per prescribed test, combining its workflow status with
 * its due date (measured on the Asia/Kolkata calendar; see today() in format.ts).
 * Pure functions, so they are easy to test with a fixed date.
 */
import type { TestStatus } from "@/types";
import { daysBetween } from "./format";

export type TrackingStatus =
  | "pending"
  | "upcoming"
  | "due-today"
  | "overdue"
  | "booking-requested"
  | "confirmed"
  | "sample-collected"
  | "completed"
  | "report-uploaded";

export const TRACKING_ORDER: TrackingStatus[] = [
  "overdue",
  "due-today",
  "upcoming",
  "pending",
  "booking-requested",
  "confirmed",
  "sample-collected",
  "completed",
  "report-uploaded",
];

/** Days before the due date from which a test counts as "upcoming" rather than "pending". */
export const UPCOMING_WINDOW_DAYS = 7;

/** The test has been taken (sample given or later), so its deadline has been met. */
export function isTaken(s: TestStatus): boolean {
  return s === "sample-collected" || s === "completed" || s === "report-uploaded";
}

/**
 * - Not yet booked: Overdue (past due), Due today, Upcoming (within 7 days or booking window open), Pending (later).
 * - Booked or further along: the workflow status itself. A booking past the due date is
 *   still shown as booked; the deadline line says it is late.
 */
export function trackingStatus(t: { status: TestStatus; dueDate: string }, todayIso: string): TrackingStatus {
  const days = daysBetween(todayIso, t.dueDate);
  switch (t.status) {
    case "pending":
    case "not-booked":
      if (days < 0) return "overdue";
      if (days === 0) return "due-today";
      if (t.status === "not-booked" || days <= UPCOMING_WINDOW_DAYS) return "upcoming";
      return "pending";
    default:
      return t.status;
  }
}

/** Days remaining (positive), 0 on the due date, negative when overdue. Null once the test is done. */
export function deadline(t: { status: TestStatus; dueDate: string }, todayIso: string): { days: number; late: boolean } | null {
  if (isTaken(t.status)) return null;
  const days = daysBetween(todayIso, t.dueDate);
  return { days, late: days < 0 };
}
