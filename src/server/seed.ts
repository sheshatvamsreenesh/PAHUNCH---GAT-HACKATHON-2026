/**
 * Seeds an empty database with SYNTHETIC demo data (no real patients)
 * and one demo login per role. Passwords are hashed like any other.
 */
import type Database from "better-sqlite3";
import { adminActivity, emergencyContacts, hospitalActivity, reminders } from "@/data/mock/activity";
import { bookings, reports } from "@/data/mock/bookings";
import { centres, reviews } from "@/data/mock/centres";
import { patients } from "@/data/mock/patients";
import { dischargePlans, followUps, prescribedTests } from "@/data/mock/plans";
import { doctors, hospitals, staff, testTypes, trustScoreModel } from "@/data/mock/reference";
import { complaints, verificationRecords, visits } from "@/data/mock/verification";
import { hashPassword } from "./auth";
import { loadDb, persist } from "./services/store";

export function createSeed() {
  return structuredClone({
    hospitals,
    doctors,
    staff,
    testTypes,
    trustScoreModel,
    patients,
    dischargePlans,
    prescribedTests,
    followUps,
    centres,
    reviews,
    bookings,
    reports,
    complaints,
    visits,
    verificationRecords,
    reminders,
    emergencyContacts,
    adminActivity,
    hospitalActivity,
  });
}

export type DemoSeed = ReturnType<typeof createSeed>;

export const DEMO_ACCOUNTS = [
  { email: "patient@pahunch.demo", password: "Patient@123", name: "Ramesh Kumar", role: "patient", patientId: "p-ramesh" },
  { email: "hospital@pahunch.demo", password: "Hospital@123", name: "Dr. Anjali Sinha", role: "hospital", staffId: "u-sinha", hospitalId: "h-dhm" },
  { email: "admin@pahunch.demo", password: "Admin@123", name: "Vikram Tiwari", role: "admin", staffId: "u-tiwari" },
] as const;

/**
 * Replace all domain data with the seed. Rows with seed ids are overwritten,
 * rows created since are removed. Users and sessions are kept.
 */
export function writeDomainSeed(sql: Database.Database) {
  sql.transaction(() => {
    const loaded = loadDb(sql);
    loaded.db = createSeed();
    persist(sql, loaded);
  })();
}

export function seedIfEmpty(sql: Database.Database) {
  const n = (sql.prepare("SELECT COUNT(*) AS n FROM hospitals").get() as { n: number }).n;
  if (n > 0) return;
  writeDomainSeed(sql);
  const insert = sql.prepare(
    `INSERT OR IGNORE INTO users (id, email, password_hash, name, role, status, patient_id, staff_id, hospital_id, created_at)
     VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)`,
  );
  for (const a of DEMO_ACCOUNTS) {
    insert.run(
      `usr-${a.role}-demo`,
      a.email,
      hashPassword(a.password),
      a.name,
      a.role,
      "patientId" in a ? a.patientId : null,
      "staffId" in a ? a.staffId : null,
      "hospitalId" in a ? a.hospitalId : null,
      new Date().toISOString(),
    );
  }
}
