import type { ActivityItem, EmergencyContact, Reminder } from "@/types";

export const reminders: Reminder[] = [
  { id: "rm1", patientId: "p-ramesh", kind: "test", title: "Lipid profile on Tuesday, 9:00 AM", body: "Do not eat after 11 PM on Monday. Water is fine.", at: "2026-12-07T19:00:00+05:30", channel: "sms", recipient: "patient", acknowledged: false },
  { id: "rm2", patientId: "p-ramesh", kind: "test", title: "Book your chest X-ray", body: "Due by 15 Dec. 3 verified centres within 15 km.", at: "2026-12-05T09:00:00+05:30", channel: "app", recipient: "patient", acknowledged: false },
  { id: "rm3", patientId: "p-ramesh", kind: "caregiver", title: "Suresh: chest X-ray not booked yet", body: "Your father's X-ray is due by 15 Dec. You can book it for him.", at: "2026-12-05T09:00:00+05:30", channel: "sms", recipient: "caregiver", acknowledged: true },
  { id: "rm4", patientId: "p-ramesh", kind: "medication", title: "Metformin after breakfast", body: "1 tablet, after food.", at: "2026-12-05T08:30:00+05:30", channel: "app", recipient: "patient", acknowledged: true },
  { id: "rm5", patientId: "p-ramesh", kind: "report", title: "CBC report sent to Dr. Sinha", body: "Your blood count report was shared with your doctor.", at: "2026-12-04T17:06:00+05:30", channel: "app", recipient: "patient", acknowledged: true },
  { id: "rm6", patientId: "p-ramesh", kind: "medication", title: "Antibiotic course finished", body: "You completed 5 days of Amoxicillin.", at: "2026-12-03T21:00:00+05:30", channel: "app", recipient: "patient", acknowledged: true },
  { id: "rm7", patientId: "p-ramesh", kind: "follow-up", title: "Video call with Dr. Sinha on 18 Dec", body: "11:30 AM. Keep your reports ready.", at: "2026-12-01T10:00:00+05:30", channel: "voice-call", recipient: "patient", acknowledged: true },
  { id: "rm8", patientId: "p-ramesh", kind: "test", title: "CBC and sugar test tomorrow", body: "Sadar Diagnostic Centre, 8:30 AM. Fast for 10 hours.", at: "2026-12-03T19:00:00+05:30", channel: "sms", recipient: "patient", acknowledged: true },
];

export const emergencyContacts: EmergencyContact[] = [
  { name: "Ambulance", detail: "Government ambulance, free", phone: "108", kind: "ambulance" },
  { name: "District Hospital emergency", detail: "Open 24 hours", phone: "+91 621 224 0101", kind: "hospital" },
  { name: "Dr. A. Sinha's ward desk", detail: "9 AM – 5 PM", phone: "+91 621 224 0188", kind: "doctor" },
  { name: "Suresh Kumar (son)", detail: "Caregiver", phone: "+91 98350 41126", kind: "caregiver" },
];

export const adminActivity: ActivityItem[] = [
  { id: "a1", at: "2026-12-05T09:52:00+05:30", actor: "System", text: "PHC Mushahari X-ray hidden from “Available today” after a third patient report.", portal: "admin", href: "/admin/centres/c-mushahari" },
  { id: "a2", at: "2026-12-05T08:50:00+05:30", actor: "Patient", text: "New complaint CMP-1045 for PHC Bochaha: sugar test reagent out.", portal: "admin", href: "/admin/complaints/cmp-1045" },
  { id: "a3", at: "2026-12-04T16:10:00+05:30", actor: "Patient", text: "New complaint CMP-1044 for CHC Kanti: closing time listed wrong.", portal: "admin", href: "/admin/complaints/cmp-1044" },
  { id: "a4", at: "2026-12-04T10:00:00+05:30", actor: "Vikram Tiwari", text: "Scheduled a site visit to PHC Mushahari for 8 Dec.", portal: "admin", href: "/admin/visits" },
  { id: "a5", at: "2026-12-02T11:00:00+05:30", actor: "Arif Khan", text: "Asked Janta Diagnostics for its rate card (CMP-1040).", portal: "admin", href: "/admin/complaints/cmp-1040" },
  { id: "a6", at: "2026-11-24T10:00:00+05:30", actor: "Arif Khan", text: "Closed CMP-1033 as upheld. Corrective action recorded for Lifeline Path Lab.", portal: "admin", href: "/admin/complaints/cmp-1033" },
];

export const hospitalActivity: ActivityItem[] = [
  { id: "h1", at: "2026-12-05T09:05:00+05:30", actor: "Dr. A. Sinha", text: "Opened Ramesh Kumar's fasting sugar report for review.", portal: "hospital", href: "/hospital/reports" },
  { id: "h2", at: "2026-12-04T20:10:00+05:30", actor: "Ashok Rai", text: "Requested a KFT booking at Mithila Pathology.", portal: "hospital", href: "/hospital/tests" },
  { id: "h3", at: "2026-12-04T18:44:00+05:30", actor: "Ramesh Kumar", text: "Booked lipid profile at Sadar Diagnostic Centre for Tue 8 Dec.", portal: "hospital", href: "/hospital/patients/p-ramesh" },
  { id: "h4", at: "2026-12-04T17:05:00+05:30", actor: "Sadar Diagnostic Centre", text: "Uploaded CBC report for Ramesh Kumar.", portal: "hospital", href: "/hospital/reports" },
  { id: "h5", at: "2026-12-04T11:15:00+05:30", actor: "Sadar Diagnostic Centre", text: "Uploaded thyroid report for Geeta Kumari.", portal: "hospital", href: "/hospital/reports" },
  { id: "h6", at: "2026-12-03T17:00:00+05:30", actor: "Dr. A. Sinha", text: "Published discharge plan for Pooja Kumari with 2 tests.", portal: "hospital", href: "/hospital/patients/p-pooja" },
];
