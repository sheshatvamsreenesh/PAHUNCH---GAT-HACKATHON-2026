/**
 * Public data-access surface for the UI.
 *
 * Import from "@/lib/api" only. When the backend is ready, re-implement
 * these functions (Supabase client, FastAPI fetches) with the same
 * signatures and return shapes; no component needs to change.
 */
export * as patientApi from "./patient";
export * as hospitalApi from "./hospital";
export * as adminApi from "./admin";
export { ApiError, getDemoSettings, resetDemo, setDemoSettings } from "./store";
export type * from "./views";
export type { AgendaItem } from "./patient";
export type { PatientRow, NewPatientInput } from "./hospital";
