/**
 * In-memory demo store.
 *
 * This is the only place that touches mock data. Every function in
 * src/lib/api reads and writes through here, and UI components only
 * ever call those functions. To connect Supabase, replace the bodies
 * of the api functions with queries; components do not change.
 *
 * Changes made in the prototype live in this browser tab only and are
 * lost on reload. Nothing is sent anywhere.
 */
import { adminActivity, emergencyContacts, hospitalActivity, reminders } from "@/data/mock/activity";
import { bookings, reports } from "@/data/mock/bookings";
import { centres, reviews } from "@/data/mock/centres";
import { patients } from "@/data/mock/patients";
import { dischargePlans, followUps, prescribedTests } from "@/data/mock/plans";
import { doctors, hospitals, staff, testTypes, trustScoreModel } from "@/data/mock/reference";
import { complaints, verificationRecords, visits } from "@/data/mock/verification";

function createSeed() {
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

export type DemoDB = ReturnType<typeof createSeed>;

let db: DemoDB = createSeed();
let version = 0;
const listeners = new Set<() => void>();

export function readDb(): DemoDB {
  return db;
}

/** Apply a change and notify every mounted query so all portals refresh. */
export function commit(mutate: (db: DemoDB) => void) {
  mutate(db);
  version += 1;
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getVersion() {
  return version;
}

export function resetDemo() {
  db = createSeed();
  version += 1;
  listeners.forEach((l) => l());
}

/* ------------------------------------------------------------------ */
/* Simulated network                                                  */
/* ------------------------------------------------------------------ */

export class ApiError extends Error {
  constructor(message: string, readonly code = "demo_error") {
    super(message);
  }
}

const SETTINGS_KEY = "pahunch-demo-settings";

export interface DemoSettings {
  latencyMs: number;
  simulateErrors: boolean;
}

let settings: DemoSettings = { latencyMs: 320, simulateErrors: false };
let settingsLoaded = false;

export function getDemoSettings(): DemoSettings {
  if (!settingsLoaded && typeof window !== "undefined") {
    settingsLoaded = true;
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) settings = { ...settings, ...JSON.parse(raw) };
    } catch {
      /* ignore */
    }
  }
  return settings;
}

export function setDemoSettings(next: Partial<DemoSettings>) {
  settings = { ...getDemoSettings(), ...next };
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* ignore */
  }
  version += 1;
  listeners.forEach((l) => l());
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Wrap a read so it behaves like a network call: async, delayed, cloned. */
export async function respond<T>(read: () => T): Promise<T> {
  const { latencyMs, simulateErrors } = getDemoSettings();
  await wait(latencyMs);
  if (simulateErrors) {
    throw new ApiError("Could not load this. The demo is set to simulate a network error.");
  }
  return structuredClone(read());
}

/** Wrap a write. Same behaviour as respond, plus a store commit. */
export async function mutate<T>(write: (db: DemoDB) => T): Promise<T> {
  const { latencyMs, simulateErrors } = getDemoSettings();
  await wait(latencyMs + 250);
  if (simulateErrors) {
    throw new ApiError("Could not save. The demo is set to simulate a network error.");
  }
  let result!: T;
  commit((d) => {
    result = write(d);
  });
  return structuredClone(result);
}

let idCounter = 0;
export function newId(prefix: string) {
  idCounter += 1;
  return `${prefix}-demo-${Date.now().toString(36)}-${idCounter}`;
}
