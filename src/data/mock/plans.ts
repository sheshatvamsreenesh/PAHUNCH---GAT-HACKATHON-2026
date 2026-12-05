import type { DischargePlan, FollowUpAppointment, PrescribedTest } from "@/types";

export const prescribedTests: PrescribedTest[] = [
  // Ramesh Kumar: the patient-portal demo user
  { id: "t-ram-cbc", planId: "dp-ramesh", patientId: "p-ramesh", testCode: "CBC", dueDate: "2026-12-05", status: "report-uploaded", bookingId: "b-ram-cbc", reportId: "r-ram-cbc", completedOn: "2026-12-04" },
  { id: "t-ram-fbs", planId: "dp-ramesh", patientId: "p-ramesh", testCode: "FBS", dueDate: "2026-12-05", status: "report-uploaded", bookingId: "b-ram-fbs", reportId: "r-ram-fbs", completedOn: "2026-12-04" },
  { id: "t-ram-lipid", planId: "dp-ramesh", patientId: "p-ramesh", testCode: "LIPID", dueDate: "2026-12-10", status: "confirmed", bookingId: "b-ram-lipid" },
  { id: "t-ram-cxr", planId: "dp-ramesh", patientId: "p-ramesh", testCode: "CXR", dueDate: "2026-12-15", status: "not-booked", instructions: "Repeat X-ray to confirm the pneumonia has cleared." },

  { id: "t-sun-hba1c", planId: "dp-sunita", patientId: "p-sunita", testCode: "HBA1C", dueDate: "2026-12-02", status: "not-booked" },
  { id: "t-sun-kft", planId: "dp-sunita", patientId: "p-sunita", testCode: "KFT", dueDate: "2026-12-02", status: "not-booked" },

  { id: "t-irf-ecg", planId: "dp-irfan", patientId: "p-irfan", testCode: "ECG", dueDate: "2026-11-28", status: "report-uploaded", bookingId: "b-irf-ecg", reportId: "r-irf-ecg", completedOn: "2026-11-27" },
  { id: "t-irf-lipid", planId: "dp-irfan", patientId: "p-irfan", testCode: "LIPID", dueDate: "2026-12-06", status: "sample-collected", bookingId: "b-irf-lipid", reportId: "r-irf-lipid" },
  { id: "t-irf-echo", planId: "dp-irfan", patientId: "p-irfan", testCode: "ECHO", dueDate: "2026-12-05", status: "confirmed", bookingId: "b-irf-echo" },

  { id: "t-gee-tsh", planId: "dp-geeta", patientId: "p-geeta", testCode: "TSH", dueDate: "2026-12-04", status: "report-uploaded", bookingId: "b-gee-tsh", reportId: "r-gee-tsh", completedOn: "2026-12-03" },
  { id: "t-gee-cbc", planId: "dp-geeta", patientId: "p-geeta", testCode: "CBC", dueDate: "2026-12-04", status: "report-uploaded", bookingId: "b-gee-cbc", reportId: "r-gee-cbc", completedOn: "2026-12-03" },

  { id: "t-raj-cxr", planId: "dp-rajesh", patientId: "p-rajesh", testCode: "CXR", dueDate: "2026-11-15", status: "report-uploaded", bookingId: "b-raj-cxr", reportId: "r-raj-cxr", completedOn: "2026-11-14" },
  { id: "t-raj-afb", planId: "dp-rajesh", patientId: "p-rajesh", testCode: "AFB", dueDate: "2026-11-26", status: "not-booked", instructions: "Two morning samples on consecutive days." },

  { id: "t-kav-cbc", planId: "dp-kavita", patientId: "p-kavita", testCode: "CBC", dueDate: "2026-12-28", status: "pending", instructions: "Repeat after four weeks of iron tablets." },

  { id: "t-ash-kft", planId: "dp-ashok", patientId: "p-ashok", testCode: "KFT", dueDate: "2026-12-07", status: "booking-requested", bookingId: "b-ash-kft" },
  { id: "t-ash-urine", planId: "dp-ashok", patientId: "p-ashok", testCode: "URINE", dueDate: "2026-12-01", status: "report-uploaded", bookingId: "b-ash-urine", reportId: "r-ash-urine", completedOn: "2026-11-30" },

  { id: "t-naz-cbc", planId: "dp-nazia", patientId: "p-nazia", testCode: "CBC", dueDate: "2026-11-09", status: "report-uploaded", bookingId: "b-naz-cbc", reportId: "r-naz-cbc", completedOn: "2026-11-08" },

  { id: "t-bin-cxr", planId: "dp-bindeshwar", patientId: "p-bindeshwar", testCode: "CXR", dueDate: "2026-11-30", status: "not-booked" },
  { id: "t-bin-ecg", planId: "dp-bindeshwar", patientId: "p-bindeshwar", testCode: "ECG", dueDate: "2026-11-30", status: "not-booked" },

  { id: "t-poo-cbc", planId: "dp-pooja", patientId: "p-pooja", testCode: "CBC", dueDate: "2026-12-10", status: "not-booked" },
  { id: "t-poo-lft", planId: "dp-pooja", patientId: "p-pooja", testCode: "LFT", dueDate: "2026-12-10", status: "not-booked" },

  { id: "t-rps-ecg", planId: "dp-rampravesh", patientId: "p-rampravesh", testCode: "ECG", dueDate: "2026-11-22", status: "report-uploaded", bookingId: "b-rps-ecg", reportId: "r-rps-ecg", completedOn: "2026-11-21" },
  { id: "t-rps-lipid", planId: "dp-rampravesh", patientId: "p-rampravesh", testCode: "LIPID", dueDate: "2026-11-29", status: "not-booked" },

  { id: "t-lal-usg", planId: "dp-lalita", patientId: "p-lalita", testCode: "USG", dueDate: "2026-11-03", status: "report-uploaded", bookingId: "b-lal-usg", reportId: "r-lal-usg", completedOn: "2026-11-02" },
];

export const followUps: FollowUpAppointment[] = [
  { id: "f-ramesh", patientId: "p-ramesh", doctorId: "d-sinha", date: "2026-12-18", time: "11:30", mode: "video", purpose: "Review all four test reports", status: "scheduled" },
  { id: "f-sunita", patientId: "p-sunita", doctorId: "d-sinha", date: "2026-12-09", time: "10:00", mode: "in-person", purpose: "Wound check and sugar review", status: "scheduled" },
  { id: "f-irfan", patientId: "p-irfan", doctorId: "d-mishra", date: "2026-12-07", time: "12:00", mode: "in-person", purpose: "Cardiology review after echo", status: "scheduled" },
  { id: "f-geeta", patientId: "p-geeta", doctorId: "d-kumari", date: "2026-12-11", time: "09:30", mode: "phone", purpose: "Thyroid dose adjustment", status: "scheduled" },
  { id: "f-rajesh", patientId: "p-rajesh", doctorId: "d-ansari", date: "2026-11-28", time: "11:00", mode: "in-person", purpose: "TB result and treatment start", status: "missed" },
  { id: "f-kavita", patientId: "p-kavita", doctorId: "d-kumari", date: "2027-01-04", time: "10:30", mode: "in-person", purpose: "Anaemia review", status: "scheduled" },
  { id: "f-ashok", patientId: "p-ashok", doctorId: "d-sinha", date: "2026-12-10", time: "14:00", mode: "video", purpose: "Kidney function review", status: "scheduled" },
  { id: "f-nazia", patientId: "p-nazia", doctorId: "d-sinha", date: "2026-11-12", time: "10:00", mode: "phone", purpose: "Platelet recovery check", status: "completed" },
  { id: "f-bindeshwar", patientId: "p-bindeshwar", doctorId: "d-ansari", date: "2026-12-08", time: "11:00", mode: "in-person", purpose: "COPD review", status: "scheduled" },
  { id: "f-pooja", patientId: "p-pooja", doctorId: "d-sinha", date: "2026-12-14", time: "15:00", mode: "video", purpose: "Typhoid recovery review", status: "scheduled" },
  { id: "f-rampravesh", patientId: "p-rampravesh", doctorId: "d-mishra", date: "2026-12-06", time: "10:30", mode: "in-person", purpose: "BP and cholesterol review", status: "scheduled" },
  { id: "f-lalita", patientId: "p-lalita", doctorId: "d-kumari", date: "2026-11-06", time: "09:00", mode: "in-person", purpose: "Post-operative check", status: "completed" },
];

const warningSignsRespiratory = [
  "Breathlessness at rest or while talking",
  "Fever above 101°F for more than two days",
  "Chest pain or coughing blood",
  "Confusion or extreme drowsiness",
];

export const dischargePlans: DischargePlan[] = [
  {
    id: "dp-ramesh",
    patientId: "p-ramesh",
    hospitalId: "h-dhm",
    doctorId: "d-sinha",
    dischargeDate: "2026-11-28",
    diagnosis: "Community-acquired pneumonia; type 2 diabetes",
    summary:
      "Admitted with fever and breathlessness. Treated with IV antibiotics for 7 days. Oxygen stopped on day 4. Sugar controlled on tablets. Discharged stable.",
    testIds: ["t-ram-cbc", "t-ram-fbs", "t-ram-lipid", "t-ram-cxr"],
    medications: [
      { id: "m1", name: "Amoxicillin + Clavulanate 625 mg", dose: "1 tablet", frequency: "Twice a day", timing: ["morning", "night"], withFood: "after", durationDays: 5 },
      { id: "m2", name: "Metformin 500 mg", dose: "1 tablet", frequency: "Twice a day", timing: ["morning", "night"], withFood: "after", durationDays: 90 },
      { id: "m3", name: "Paracetamol 650 mg", dose: "1 tablet", frequency: "Only if fever", timing: ["afternoon"], withFood: "after", durationDays: 5, instructions: "Not more than 3 in a day." },
    ],
    followUpIds: ["f-ramesh"],
    warningSigns: warningSignsRespiratory,
    remindCaregiver: true,
    status: "published",
    publishedAt: "2026-11-28T16:20:00+05:30",
  },
  ...[
    ["dp-sunita", "p-sunita", "d-sinha", "2026-11-10", ["t-sun-hba1c", "t-sun-kft"], "f-sunita"],
    ["dp-irfan", "p-irfan", "d-mishra", "2026-11-25", ["t-irf-ecg", "t-irf-lipid", "t-irf-echo"], "f-irfan"],
    ["dp-geeta", "p-geeta", "d-kumari", "2026-11-20", ["t-gee-tsh", "t-gee-cbc"], "f-geeta"],
    ["dp-rajesh", "p-rajesh", "d-ansari", "2026-11-05", ["t-raj-cxr", "t-raj-afb"], "f-rajesh"],
    ["dp-kavita", "p-kavita", "d-kumari", "2026-11-30", ["t-kav-cbc"], "f-kavita"],
    ["dp-ashok", "p-ashok", "d-sinha", "2026-11-18", ["t-ash-kft", "t-ash-urine"], "f-ashok"],
    ["dp-nazia", "p-nazia", "d-sinha", "2026-11-02", ["t-naz-cbc"], "f-nazia"],
    ["dp-bindeshwar", "p-bindeshwar", "d-ansari", "2026-11-12", ["t-bin-cxr", "t-bin-ecg"], "f-bindeshwar"],
    ["dp-pooja", "p-pooja", "d-sinha", "2026-12-03", ["t-poo-cbc", "t-poo-lft"], "f-pooja"],
    ["dp-rampravesh", "p-rampravesh", "d-mishra", "2026-11-15", ["t-rps-ecg", "t-rps-lipid"], "f-rampravesh"],
    ["dp-lalita", "p-lalita", "d-kumari", "2026-10-20", ["t-lal-usg"], "f-lalita"],
  ].map(
    ([id, patientId, doctorId, dischargeDate, testIds, followUpId]): DischargePlan => ({
      id: id as string,
      patientId: patientId as string,
      hospitalId: "h-dhm",
      doctorId: doctorId as string,
      dischargeDate: dischargeDate as string,
      diagnosis: "",
      summary: "",
      testIds: testIds as string[],
      medications: [],
      followUpIds: [followUpId as string],
      warningSigns: [],
      remindCaregiver: true,
      status: "published",
      publishedAt: `${dischargeDate}T17:00:00+05:30`,
    }),
  ),
];
