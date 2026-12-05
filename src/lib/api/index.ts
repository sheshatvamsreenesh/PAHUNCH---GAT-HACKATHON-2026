/**
 * Public data-access surface for the UI.
 *
 * Same names and signatures as the prototype. Each function now calls the
 * server (src/server/services/*) over HTTP; see ./store.ts for transport.
 */
import type * as PatientService from "@/server/services/patient";
import type * as HospitalService from "@/server/services/hospital";
import type * as AdminService from "@/server/services/admin";
import type { TrustComponentScores } from "@/types";
import { rpc } from "./store";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AsyncFns<T> = { [K in keyof T as T[K] extends (...args: any[]) => Promise<any> ? K : never]: T[K] };

function client<T>(portal: string, local: Record<string, unknown> = {}): AsyncFns<T> {
  return new Proxy(local, {
    get(target, prop) {
      if (typeof prop !== "string") return undefined;
      if (prop in target) return target[prop];
      return (...args: unknown[]) => rpc(portal, prop, args);
    },
  }) as AsyncFns<T>;
}

/** Pure helper kept client-side so the weight sliders preview instantly. */
function previewScore(scores: TrustComponentScores, weights: Record<keyof TrustComponentScores, number>) {
  const total = Object.entries(weights).reduce((s, [k, w]) => s + (scores[k as keyof TrustComponentScores] * w) / 100, 0);
  const sum = Object.values(weights).reduce((s, w) => s + w, 0) || 100;
  return Math.round((total * 100) / sum);
}

export const patientApi = client<typeof PatientService>("patient");
export const hospitalApi = client<typeof HospitalService>("hospital");
export const adminApi = client<Omit<typeof AdminService, "previewScore">>("admin", { previewScore }) as AsyncFns<Omit<typeof AdminService, "previewScore">> & {
  previewScore: typeof previewScore;
};

export { ApiError, downloadReportFile, getDemoSettings, resetDemo, setDemoSettings, uploadReport } from "./store";
export type * from "@/server/services/views";
export type { AgendaItem, MyTest } from "@/server/services/patient";
export type { PatientRow, NewPatientInput } from "@/server/services/hospital";
export type { AccountRow } from "@/server/services/admin";
