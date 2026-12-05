import type { Metadata } from "next";
import { requireRole } from "@/server/guard";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = { title: { default: "Pahunch admin", template: "%s · Pahunch admin" } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireRole("admin");
  return <AdminShell user={{ name: user.name, title: user.title }}>{children}</AdminShell>;
}
