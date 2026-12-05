/**
 * Client-side API plumbing.
 *
 * Every patientApi / hospitalApi / adminApi call is an authenticated HTTP
 * request to /api/rpc/<portal>/<fn>, executed on the server against the
 * SQLite database. After any successful write the version counter bumps,
 * so every mounted query refetches and all views stay current.
 */

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code = "error",
    readonly status = 0,
  ) {
    super(message);
  }
}

let version = 0;
const listeners = new Set<() => void>();

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getVersion() {
  return version;
}

export function notifyChanged() {
  version += 1;
  listeners.forEach((l) => l());
}

/* ------------------------------------------------------------------ */
/* Developer tools: optional extra latency / forced errors (client only) */
/* ------------------------------------------------------------------ */

const SETTINGS_KEY = "pahunch-demo-settings";

export interface DemoSettings {
  latencyMs: number;
  simulateErrors: boolean;
}

let settings: DemoSettings = { latencyMs: 0, simulateErrors: false };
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
  notifyChanged();
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function rpc<T>(portal: string, fn: string, args: unknown[]): Promise<T> {
  const { latencyMs, simulateErrors } = getDemoSettings();
  if (latencyMs) await wait(latencyMs);
  if (simulateErrors) throw new ApiError("Simulated network error (developer setting on the home page).", "simulated");
  let res: Response;
  try {
    res = await fetch(`/api/rpc/${portal}/${fn}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ args }),
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError("Could not reach the server. Check your connection and try again.", "network");
  }
  const body = (await res.json().catch(() => null)) as { data?: T; error?: string; code?: string } | null;
  if (res.status === 401 && typeof window !== "undefined") {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  }
  if (!res.ok || !body) throw new ApiError(body?.error ?? `Request failed (${res.status})`, body?.code ?? "http_error", res.status);
  if (res.headers.get("x-pahunch-mutated") === "1") notifyChanged();
  return body.data as T;
}

/** Reset domain data to the seed (admin only, server-enforced). */
export async function resetDemo() {
  const res = await fetch("/api/demo/reset", { method: "POST" });
  const body = (await res.json().catch(() => null)) as { error?: string } | null;
  if (!res.ok) throw new ApiError(body?.error ?? "Reset failed", "reset_failed", res.status);
  notifyChanged();
}

/** Upload a PDF/JPG/PNG of a paper report for one of the patient's booked tests. */
export async function uploadReport(prescribedTestId: string, file: File): Promise<{ reportId: string }> {
  const form = new FormData();
  form.set("prescribedTestId", prescribedTestId);
  form.set("file", file);
  const res = await fetch("/api/reports/upload", { method: "POST", body: form });
  const body = (await res.json().catch(() => null)) as { data?: { reportId: string }; error?: string } | null;
  if (!res.ok || !body?.data) throw new ApiError(body?.error ?? "Could not upload the report.", "upload_failed", res.status);
  notifyChanged();
  return body.data;
}

/** Download a report's stored file. Rejects with the server's reason when there is none. */
export async function downloadReportFile(reportId: string) {
  const res = await fetch(`/api/reports/${encodeURIComponent(reportId)}/file`);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(body?.error ?? "Could not download the report.", "download_failed", res.status);
  }
  const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "report";
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
