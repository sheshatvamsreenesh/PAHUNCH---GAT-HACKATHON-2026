import type { Metadata } from "next";
import { requireRole } from "@/server/guard";
import { PatientShell } from "@/components/patient/PatientShell";

export const metadata: Metadata = { title: { default: "Patient", template: "%s · Pahunch" } };

export default async function PatientLayout({ children }: LayoutProps<"/patient">) {
  const user = await requireRole("patient");
  return <PatientShell user={{ name: user.name, title: user.title }}>{children}</PatientShell>;
}
