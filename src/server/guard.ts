import { redirect } from "next/navigation";
import { getSessionUser } from "./auth";
import { getDb } from "./db";
import type { AuthUser, Role } from "./context";

/** Server-side page guard for portal layouts. Redirects to /login or to the user's own portal. */
export async function requireRole(role: Role): Promise<AuthUser & { title: string }> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/${role}`);
  if (user.status !== "active") redirect(`/login?error=${user.status}`);
  if (user.role !== role) redirect(`/${user.role}`);
  let title = role === "patient" ? "Patient" : role === "admin" ? "Pahunch admin" : "Hospital staff";
  if (user.staffId) {
    const row = getDb().prepare("SELECT data FROM staff WHERE id = ?").get(user.staffId) as { data: string } | undefined;
    if (row) {
      const s = JSON.parse(row.data) as { title?: string; organisation?: string };
      title = [s.title, s.organisation].filter(Boolean).join(" · ") || title;
    }
  }
  return { ...user, title };
}
