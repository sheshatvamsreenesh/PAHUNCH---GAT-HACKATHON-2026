/**
 * Presentation config for every status in the product.
 * One place for labels and colours, so the three portals use
 * the same words for the same state.
 */
import type {
  AvailabilityStatus,
  BookingStatus,
  ComplaintCategory,
  ComplaintStatus,
  FollowUpStatus,
  ReportStatus,
  TestStatus,
  VerificationStatus,
  VisitReason,
} from "@/types";

export type Tone = "teal" | "amber" | "navy" | "danger" | "purple" | "neutral";

export interface StatusMeta {
  label: string;
  labelHi?: string;
  tone: Tone;
}

export const testStatus: Record<TestStatus, StatusMeta> = {
  pending: { label: "Pending", labelHi: "बाद में", tone: "neutral" },
  "not-booked": { label: "Not booked", labelHi: "बुक नहीं", tone: "amber" },
  "booking-requested": { label: "Booking requested", labelHi: "अनुरोध भेजा", tone: "purple" },
  confirmed: { label: "Confirmed", labelHi: "पक्का", tone: "navy" },
  "sample-collected": { label: "Sample collected", labelHi: "सैंपल लिया", tone: "teal" },
  completed: { label: "Completed", labelHi: "पूरा", tone: "teal" },
  "report-uploaded": { label: "Report uploaded", labelHi: "रिपोर्ट आई", tone: "teal" },
};

export const availabilityStatus: Record<AvailabilityStatus, StatusMeta & { explain: string }> = {
  confirmed: { label: "Confirmed today", labelHi: "आज उपलब्ध", tone: "teal", explain: "The centre confirmed this test is running today." },
  awaiting: { label: "Awaiting confirmation", labelHi: "पुष्टि बाकी", tone: "amber", explain: "Listed, but the centre has not confirmed today. Call before you go." },
  unavailable: { label: "Unavailable", labelHi: "उपलब्ध नहीं", tone: "danger", explain: "Not running right now." },
  outdated: { label: "Verification outdated", labelHi: "जानकारी पुरानी", tone: "neutral", explain: "Last update is too old to show as live. Call before you go." },
};

export const bookingStatus: Record<BookingStatus, StatusMeta> = {
  requested: { label: "Requested", tone: "purple" },
  confirmed: { label: "Confirmed", tone: "navy" },
  "sample-collected": { label: "Sample collected", tone: "teal" },
  completed: { label: "Completed", tone: "teal" },
  rejected: { label: "Declined by centre", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const reportStatus: Record<ReportStatus, StatusMeta> = {
  pending: { label: "Pending", labelHi: "बाकी", tone: "neutral" },
  uploaded: { label: "Uploaded", labelHi: "अपलोड", tone: "amber" },
  "under-review": { label: "Under review", labelHi: "डॉक्टर देख रहे हैं", tone: "purple" },
  verified: { label: "Verified", labelHi: "डॉक्टर ने देखा", tone: "teal" },
  flagged: { label: "Flagged", labelHi: "जाँच में", tone: "danger" },
};

export const complaintStatus: Record<ComplaintStatus, StatusMeta> = {
  new: { label: "New", tone: "amber" },
  "under-review": { label: "Under review", tone: "purple" },
  "awaiting-centre": { label: "Awaiting centre response", tone: "navy" },
  "site-visit-required": { label: "Site visit required", tone: "danger" },
  resolved: { label: "Resolved", tone: "teal" },
  rejected: { label: "Rejected with reason", tone: "neutral" },
};

export const complaintCategory: Record<ComplaintCategory, { label: string; labelHi: string }> = {
  "test-unavailable": { label: "Test not available", labelHi: "जाँच नहीं हुई" },
  "incorrect-info": { label: "Wrong centre information", labelHi: "गलत जानकारी" },
  service: { label: "Service problem", labelHi: "सेवा में दिक्कत" },
  "report-issue": { label: "Problem with report", labelHi: "रिपोर्ट में गलती" },
  overcharging: { label: "Charged more than listed", labelHi: "ज़्यादा पैसे लिए" },
};

export const verificationStatus: Record<VerificationStatus, StatusMeta> = {
  verified: { label: "Verified", tone: "teal" },
  due: { label: "Visit due", tone: "amber" },
  overdue: { label: "Visit overdue", tone: "danger" },
  flagged: { label: "Flagged", tone: "purple" },
  pending: { label: "Not yet verified", tone: "neutral" },
};

export const followUpStatus: Record<FollowUpStatus, StatusMeta> = {
  "on-track": { label: "On track", tone: "teal" },
  "due-soon": { label: "Due soon", tone: "amber" },
  overdue: { label: "Overdue", tone: "danger" },
  completed: { label: "Completed", tone: "neutral" },
};

export const visitReason: Record<VisitReason, string> = {
  routine: "Routine",
  complaint: "Complaint",
  "new-centre": "New centre",
  "re-check": "Re-check",
};

export function scoreTone(score: number): Tone {
  if (score >= 80) return "teal";
  if (score >= 65) return "amber";
  return "neutral";
}
