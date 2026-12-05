import type { Metadata } from "next";
import { requireRole } from "@/server/guard";
import { HospitalShell } from "@/components/hospital/HospitalShell";

export const metadata: Metadata = { title: { default: "Pahunch for hospitals", template: "%s · Pahunch hospital" } };

export default async function HospitalLayout({ children }: LayoutProps<"/hospital">) {
  const user = await requireRole("hospital");
  return <HospitalShell user={{ name: user.name, title: user.title }}>{children}</HospitalShell>;
}
