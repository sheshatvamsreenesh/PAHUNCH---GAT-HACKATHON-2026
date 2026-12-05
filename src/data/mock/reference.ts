import type { Doctor, Hospital, StaffUser, TestType, TrustScoreModel } from "@/types";

/**
 * The prototype runs on a fixed "today" so that every due date,
 * "overdue" label and countdown in the mock data stays consistent.
 * Replace with the real current date when the backend is connected.
 */
export const DEMO_TODAY = "2026-12-05";
export const DEMO_NOW = "2026-12-05T10:15:00+05:30";

export const hospitals: Hospital[] = [
  {
    id: "h-dhm",
    name: "District Hospital, Muzaffarpur",
    shortName: "District Hospital",
    district: "Muzaffarpur",
    state: "Bihar",
  },
];

export const doctors: Doctor[] = [
  { id: "d-sinha", hospitalId: "h-dhm", name: "Dr. A. Sinha", initials: "AS", specialty: "General Medicine" },
  { id: "d-mishra", hospitalId: "h-dhm", name: "Dr. R. Mishra", initials: "RM", specialty: "Cardiology" },
  { id: "d-ansari", hospitalId: "h-dhm", name: "Dr. S. Ansari", initials: "SA", specialty: "Pulmonology" },
  { id: "d-kumari", hospitalId: "h-dhm", name: "Dr. N. Kumari", initials: "NK", specialty: "Obstetrics & Gynaecology" },
];

export const staff: StaffUser[] = [
  {
    id: "u-sinha",
    name: "Dr. Anjali Sinha",
    initials: "AS",
    role: "hospital",
    title: "Discharge coordinator",
    organisation: "District Hospital, Muzaffarpur",
  },
  {
    id: "u-tiwari",
    name: "Vikram Tiwari",
    initials: "VT",
    role: "admin",
    title: "Verification lead",
    organisation: "Pahunch · Muzaffarpur",
  },
  {
    id: "u-jha",
    name: "Priya Jha",
    initials: "PJ",
    role: "admin",
    title: "Field verifier",
    organisation: "Pahunch · Muzaffarpur",
  },
  {
    id: "u-khan",
    name: "Arif Khan",
    initials: "AK",
    role: "admin",
    title: "Complaints officer",
    organisation: "Pahunch · Muzaffarpur",
  },
];

export const testTypes: TestType[] = [
  { code: "CBC", name: "Complete blood count", nameHi: "पूरा ब्लड काउंट (CBC)", shortName: "CBC", category: "blood", turnaroundHours: 6 },
  {
    code: "FBS",
    name: "Blood sugar (fasting)",
    nameHi: "खाली पेट शुगर जाँच",
    shortName: "Blood sugar (F)",
    category: "blood",
    fastingHours: 10,
    preparation: "Do not eat for 10 hours before the test. Water is fine.",
    turnaroundHours: 4,
  },
  { code: "HBA1C", name: "HbA1c", nameHi: "HbA1c (3 महीने की शुगर)", shortName: "HbA1c", category: "blood", turnaroundHours: 24 },
  {
    code: "LIPID",
    name: "Lipid profile",
    nameHi: "लिपिड प्रोफ़ाइल (कोलेस्ट्रॉल)",
    shortName: "Lipid profile",
    category: "blood",
    fastingHours: 10,
    preparation: "Do not eat for 10 hours before the test. Water is fine.",
    turnaroundHours: 12,
  },
  { code: "LFT", name: "Liver function test", nameHi: "लिवर जाँच (LFT)", shortName: "LFT", category: "blood", turnaroundHours: 12 },
  { code: "KFT", name: "Kidney function test", nameHi: "किडनी जाँच (KFT)", shortName: "KFT", category: "blood", turnaroundHours: 12 },
  { code: "TSH", name: "Thyroid panel", nameHi: "थायरॉइड जाँच", shortName: "Thyroid", category: "blood", turnaroundHours: 24 },
  {
    code: "CXR",
    name: "Chest X-ray",
    nameHi: "छाती का एक्स-रे",
    shortName: "Chest X-ray",
    category: "imaging",
    preparation: "Remove metal jewellery. Bring your discharge slip.",
    turnaroundHours: 4,
  },
  { code: "ECG", name: "ECG", nameHi: "ईसीजी (दिल की जाँच)", shortName: "ECG", category: "cardiac", turnaroundHours: 1 },
  { code: "ECHO", name: "Echocardiogram", nameHi: "इको (दिल का अल्ट्रासाउंड)", shortName: "Echo", category: "cardiac", turnaroundHours: 4 },
  {
    code: "USG",
    name: "Ultrasound (abdomen)",
    nameHi: "पेट का अल्ट्रासाउंड",
    shortName: "Ultrasound",
    category: "imaging",
    preparation: "Drink 4–5 glasses of water one hour before. Do not pass urine.",
    turnaroundHours: 4,
  },
  { code: "URINE", name: "Urine routine", nameHi: "पेशाब जाँच", shortName: "Urine", category: "urine", turnaroundHours: 6 },
  {
    code: "AFB",
    name: "Sputum test for TB",
    nameHi: "बलगम जाँच (TB)",
    shortName: "Sputum (TB)",
    category: "microbiology",
    preparation: "Give the sample early in the morning, before brushing.",
    turnaroundHours: 48,
  },
];

/**
 * Illustrative 100-point trust model. Weights are data, not code,
 * so the backend can version and change them without a UI release.
 */
export const trustScoreModel: TrustScoreModel = {
  version: "v0.3 (illustrative)",
  updatedAt: "2026-11-01",
  thresholds: { good: 80, fair: 65 },
  components: [
    {
      key: "availabilityAccuracy",
      label: "Test availability accuracy",
      weight: 30,
      description: "Was the test actually available when patients arrived, compared with the listing?",
      source: "patients",
    },
    {
      key: "verificationStatus",
      label: "Verification and operational status",
      weight: 25,
      description: "Result of the last physical site visit and how recent it is.",
      source: "team-verified",
    },
    {
      key: "patientFeedback",
      label: "Patient feedback",
      weight: 20,
      description: "Ratings from patients with a confirmed visit. Unverified reviews are not counted.",
      source: "patients",
    },
    {
      key: "complaintResolution",
      label: "Complaint resolution",
      weight: 15,
      description: "How quickly and fully upheld complaints were fixed. A complaint alone does not lower this.",
      source: "team-verified",
    },
    {
      key: "informationAccuracy",
      label: "Information accuracy and updates",
      weight: 10,
      description: "Hours, prices and test list kept current by the centre.",
      source: "centre-entered",
    },
  ],
};
