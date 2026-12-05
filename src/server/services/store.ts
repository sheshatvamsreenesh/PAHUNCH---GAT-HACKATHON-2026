/**
 * Server-side data access for the service layer.
 *
 * Services read a request-scoped snapshot of the domain model loaded from
 * SQLite (`readDb`) and write through `mutate`, which runs the change in a
 * single SQLite transaction and persists only the rows that changed.
 */
import crypto from "node:crypto";
import type Database from "better-sqlite3";
import { COLLECTIONS, SINGLETONS, getDb } from "../db";
import { markMutated } from "../context";
import type { DemoSeed } from "../seed";

export type DemoDB = DemoSeed;
type Key = keyof typeof COLLECTIONS;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code = "bad_request",
    readonly status = 400,
  ) {
    super(message);
  }
}

interface Loaded {
  db: DemoDB;
  snapshot: Map<string, Map<string, string>>;
  singletons: Map<string, string>;
}

export function loadDb(sql: Database.Database = getDb()): Loaded {
  const db = {} as Record<string, unknown>;
  const snapshot = new Map<string, Map<string, string>>();
  for (const [k, c] of Object.entries(COLLECTIONS)) {
    const rows = sql.prepare(`SELECT ${c.key} AS id, data FROM ${c.table} ORDER BY sort, rowid`).all() as { id: string; data: string }[];
    snapshot.set(k, new Map(rows.map((r) => [r.id, r.data])));
    db[k] = rows.map((r) => JSON.parse(r.data));
  }
  const singletons = new Map<string, string>();
  for (const k of SINGLETONS) {
    const row = sql.prepare("SELECT value FROM kv WHERE key = ?").get(k) as { value: string } | undefined;
    singletons.set(k, row?.value ?? "null");
    db[k] = JSON.parse(row?.value ?? "null");
  }
  return { db: db as unknown as DemoDB, snapshot, singletons };
}

/** Upsert changed rows and delete removed ones. Parents first on write, children first on delete. */
export function persist(sql: Database.Database, loaded: Loaded) {
  const entries = Object.entries(COLLECTIONS) as [Key, (typeof COLLECTIONS)[Key]][];
  for (const [k, c] of [...entries].reverse()) {
    const before = loaded.snapshot.get(k)!;
    const now = new Set((loaded.db[k] as unknown as Record<string, string>[]).map((r) => r[c.key]));
    for (const id of before.keys()) if (!now.has(id)) sql.prepare(`DELETE FROM ${c.table} WHERE ${c.key} = ?`).run(id);
  }
  for (const [k, c] of entries) {
    const before = loaded.snapshot.get(k)!;
    const rows = loaded.db[k] as unknown as Record<string, unknown>[];
    const cols = Object.keys(c.fks);
    const hasCoords = k === "centres" || k === "patients";
    const extraCols = hasCoords ? [...cols, "lat", "lng"] : cols;
    const stmt = sql.prepare(
      `INSERT INTO ${c.table} (${c.key}, ${[...extraCols, "data", "sort"].join(", ")}) VALUES (${["?", ...extraCols.map(() => "?"), "?", "?"].join(", ")})
       ON CONFLICT(${c.key}) DO UPDATE SET ${[...extraCols, "data", "sort"].map((x) => `${x} = excluded.${x}`).join(", ")}`,
    );
    rows.forEach((row, i) => {
      const id = String(row[c.key]);
      const data = JSON.stringify(row);
      if (before.get(id) === data) return;
      const fkValues = cols.map((col) => {
        const v = row[(c.fks as Record<string, string>)[col]];
        return v === undefined || v === "" ? null : String(v);
      });
      const coordValues = hasCoords
        ? [typeof row.lat === "number" ? row.lat : null, typeof row.lng === "number" ? row.lng : null]
        : [];
      stmt.run(id, ...fkValues, ...coordValues, data, i);
    });
  }
  for (const k of SINGLETONS) {
    const v = JSON.stringify(loaded.db[k]);
    if (loaded.singletons.get(k) !== v) sql.prepare("INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(k, v);
  }
}

/* Request-scoped snapshot so one call sees a consistent view. */
let current: Loaded | null = null;

export function readDb(): DemoDB {
  if (!current) throw new Error("readDb() called outside respond()/mutate()");
  return current.db;
}

export async function respond<T>(read: () => T): Promise<T> {
  const prev = current;
  current = loadDb();
  try {
    return read();
  } finally {
    current = prev;
  }
}

export async function mutate<T>(write: (db: DemoDB) => T): Promise<T> {
  const sql = getDb();
  const prev = current;
  try {
    return sql.transaction(() => {
      current = loadDb(sql);
      const result = write(current.db);
      persist(sql, current);
      markMutated();
      return result;
    })();
  } finally {
    current = prev;
  }
}

export function newId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}
