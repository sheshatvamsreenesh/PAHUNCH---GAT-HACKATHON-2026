import { AsyncLocalStorage } from "node:async_hooks";

export type Role = "patient" | "hospital" | "admin";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: "active" | "pending" | "suspended";
  patientId: string | null;
  staffId: string | null;
  hospitalId: string | null;
}

const storage = new AsyncLocalStorage<{ user: AuthUser; mutated: boolean }>();

export function runAs<T>(user: AuthUser, fn: () => Promise<T>): Promise<{ result: T; mutated: boolean }> {
  const ctx = { user, mutated: false };
  return storage.run(ctx, async () => ({ result: await fn(), mutated: ctx.mutated }));
}

export function markMutated() {
  const ctx = storage.getStore();
  if (ctx) ctx.mutated = true;
}

export function currentUser(): AuthUser {
  const ctx = storage.getStore();
  if (!ctx) throw new Error("No authenticated request context");
  return ctx.user;
}

/**
 * Identity for the service layer, read from the signed-in user.
 * Same shape the prototype's DEMO_SESSION had, so service code is unchanged.
 */
export const session = {
  get patientId() {
    const u = currentUser();
    if (u.role !== "patient" || !u.patientId) throw new Error("Not a patient account");
    return u.patientId;
  },
  get hospitalUserId() {
    const u = currentUser();
    if (u.role !== "hospital" || !u.staffId) throw new Error("Not a hospital account");
    return u.staffId;
  },
  get hospitalId() {
    const u = currentUser();
    if (u.role !== "hospital" || !u.hospitalId) throw new Error("Not a hospital account");
    return u.hospitalId;
  },
  get adminUserId() {
    const u = currentUser();
    if (u.role !== "admin" || !u.staffId) throw new Error("Not an admin account");
    return u.staffId;
  },
};
