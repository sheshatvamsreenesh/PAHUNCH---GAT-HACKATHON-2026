/**
 * SQLite persistence (better-sqlite3, a local file; no external service).
 *
 * Each domain collection is a table with its own primary key, typed
 * foreign-key columns for the relationships the app queries on, and a
 * JSON `data` column holding the full record. Users and sessions are
 * fully relational. Migrations run on first open; an empty database is
 * seeded with synthetic demo data.
 */
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { centres as seedCentres } from "@/data/mock/centres";
import { patients as seedPatients } from "@/data/mock/patients";
import { seedIfEmpty } from "./seed";

export const DB_PATH = path.resolve(/* turbopackIgnore: true */ process.env.DATABASE_PATH || "./data/pahunch.db");
export const UPLOAD_DIR = path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./data/uploads");

/** collection key in the domain model → table name and FK columns (column → record field). */
export const COLLECTIONS = {
  hospitals: { table: "hospitals", key: "id", fks: {} },
  doctors: { table: "doctors", key: "id", fks: { hospital_id: "hospitalId" } },
  staff: { table: "staff", key: "id", fks: { hospital_id: "hospitalId" } },
  testTypes: { table: "test_types", key: "code", fks: {} },
  patients: { table: "patients", key: "id", fks: { hospital_id: "hospitalId", phone: "phone" } },
  dischargePlans: { table: "discharge_plans", key: "id", fks: { patient_id: "patientId" } },
  prescribedTests: { table: "prescribed_tests", key: "id", fks: { patient_id: "patientId", plan_id: "planId", test_code: "testCode" } },
  followUps: { table: "follow_ups", key: "id", fks: { patient_id: "patientId", doctor_id: "doctorId" } },
  centres: { table: "centres", key: "id", fks: {} },
  reviews: { table: "reviews", key: "id", fks: { centre_id: "centreId" } },
  bookings: { table: "bookings", key: "id", fks: { patient_id: "patientId", centre_id: "centreId", prescribed_test_id: "prescribedTestId" } },
  reports: { table: "reports", key: "id", fks: { patient_id: "patientId", centre_id: "centreId", prescribed_test_id: "prescribedTestId" } },
  complaints: { table: "complaints", key: "id", fks: { centre_id: "centreId" } },
  visits: { table: "visits", key: "id", fks: { centre_id: "centreId", assigned_to: "assignedTo" } },
  verificationRecords: { table: "verification_records", key: "id", fks: { centre_id: "centreId" } },
  reminders: { table: "reminders", key: "id", fks: { patient_id: "patientId" } },
  adminActivity: { table: "admin_activity", key: "id", fks: {} },
  hospitalActivity: { table: "hospital_activity", key: "id", fks: {} },
} as const;

/** Single-value settings stored in the kv table. */
export const SINGLETONS = ["trustScoreModel", "emergencyContacts"] as const;

const REFS: Record<string, string> = {
  hospital_id: "hospitals(id)",
  patient_id: "patients(id)",
  centre_id: "centres(id)",
  test_code: "test_types(code)",
  doctor_id: "doctors(id)",
};

function hasColumn(db: Database.Database, table: string, column: string): boolean {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  return cols.some((c) => c.name === column);
}

export function migrate(db: Database.Database) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)`);
  const applied = new Set(db.prepare("SELECT version FROM schema_migrations").all().map((r) => (r as { version: number }).version));

  const migrations: [number, () => void][] = [
    [
      1,
      () => {
        for (const c of Object.values(COLLECTIONS)) {
          const cols = Object.keys(c.fks).map((col) => {
            const ref = REFS[col];
            return `${col} TEXT${ref ? ` REFERENCES ${ref} ON DELETE CASCADE` : ""}`;
          });
          db.exec(`CREATE TABLE IF NOT EXISTS ${c.table} (${c.key} TEXT PRIMARY KEY, ${[...cols, "data TEXT NOT NULL", "sort INTEGER NOT NULL DEFAULT 0"].join(", ")})`);
          for (const col of Object.keys(c.fks)) db.exec(`CREATE INDEX IF NOT EXISTS idx_${c.table}_${col} ON ${c.table}(${col})`);
        }
        db.exec(`
          CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
          CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT NOT NULL,
            name TEXT NOT NULL,
            role TEXT NOT NULL CHECK (role IN ('patient','hospital','admin')),
            status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','pending','suspended')),
            patient_id TEXT UNIQUE REFERENCES patients(id) ON DELETE SET NULL,
            staff_id TEXT,
            hospital_id TEXT REFERENCES hospitals(id),
            created_at TEXT NOT NULL,
            last_login_at TEXT
          );
          CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TEXT NOT NULL,
            expires_at TEXT NOT NULL
          );
          CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
          CREATE TABLE IF NOT EXISTS uploads (
            id TEXT PRIMARY KEY,
            report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
            stored_name TEXT NOT NULL,
            original_name TEXT NOT NULL,
            mime TEXT NOT NULL,
            size INTEGER NOT NULL,
            uploaded_by TEXT NOT NULL REFERENCES users(id),
            created_at TEXT NOT NULL
          );
        `);
      },
    ],
    [
      2,
      () => {
        // Safe additive coordinate columns for real geographic distances while preserving all existing records.
        for (const table of ["centres", "patients"] as const) {
          if (!hasColumn(db, table, "lat")) db.exec(`ALTER TABLE ${table} ADD COLUMN lat REAL`);
          if (!hasColumn(db, table, "lng")) db.exec(`ALTER TABLE ${table} ADD COLUMN lng REAL`);
        }
        db.exec(`CREATE INDEX IF NOT EXISTS idx_centres_lat_lng ON centres(lat, lng)`);

        const centreCoords = new Map(seedCentres.map((c) => [c.id, { lat: c.lat, lng: c.lng }]));
        const centreRows = db.prepare("SELECT id, data FROM centres").all() as { id: string; data: string }[];
        const updateCentre = db.prepare("UPDATE centres SET lat = ?, lng = ?, data = ? WHERE id = ?");
        for (const row of centreRows) {
          const parsed = JSON.parse(row.data) as { lat?: number; lng?: number };
          const fallback = centreCoords.get(row.id);
          const lat = typeof parsed.lat === "number" ? parsed.lat : fallback?.lat ?? null;
          const lng = typeof parsed.lng === "number" ? parsed.lng : fallback?.lng ?? null;
          if (lat !== null && lng !== null) {
            parsed.lat = lat;
            parsed.lng = lng;
            updateCentre.run(lat, lng, JSON.stringify(parsed), row.id);
          }
        }

        const patientCoords = new Map(seedPatients.map((p) => [p.id, { lat: p.lat, lng: p.lng }]));
        const patientRows = db.prepare("SELECT id, data FROM patients").all() as { id: string; data: string }[];
        const updatePatient = db.prepare("UPDATE patients SET lat = ?, lng = ?, data = ? WHERE id = ?");
        for (const row of patientRows) {
          const parsed = JSON.parse(row.data) as { lat?: number; lng?: number };
          const fallback = patientCoords.get(row.id);
          const lat = typeof parsed.lat === "number" ? parsed.lat : fallback?.lat ?? null;
          const lng = typeof parsed.lng === "number" ? parsed.lng : fallback?.lng ?? null;
          if (lat !== null && lng !== null) {
            parsed.lat = lat;
            parsed.lng = lng;
            updatePatient.run(lat, lng, JSON.stringify(parsed), row.id);
          }
        }
      },
    ],
    [
      3,
      () => {
        // Clinician-approved reminder rules (one per hospital) and their audit trail. Additive only.
        db.exec(`
          CREATE TABLE IF NOT EXISTS reminder_rules (
            hospital_id TEXT PRIMARY KEY,
            offsets TEXT NOT NULL,
            include_overdue INTEGER NOT NULL DEFAULT 1,
            approved_by TEXT,
            approved_by_name TEXT,
            approved_at TEXT,
            updated_at TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS reminder_rule_audit (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            hospital_id TEXT NOT NULL,
            at TEXT NOT NULL,
            actor_id TEXT NOT NULL,
            actor_name TEXT NOT NULL,
            action TEXT NOT NULL,
            detail TEXT NOT NULL
          );
        `);
      },
    ],
  ];

  for (const [v, run] of migrations) {
    if (applied.has(v)) continue;
    db.transaction(() => {
      run();
      db.prepare("INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(v, new Date().toISOString());
    })();
  }
}

const globalForDb = globalThis as unknown as { __pahunchDb?: Database.Database };

export function getDb(): Database.Database {
  if (globalForDb.__pahunchDb) return globalForDb.__pahunchDb;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  migrate(db);
  globalForDb.__pahunchDb = db;
  seedIfEmpty(db);
  return db;
}
