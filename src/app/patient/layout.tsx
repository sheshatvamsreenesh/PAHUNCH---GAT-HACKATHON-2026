import type { Metadata } from "next";
import { PatientShell } from "@/components/patient/PatientShell";

export const metadata: Metadata = { title: { default: "Patient", template: "%s · Pahunch" } };

export default function PatientLayout({ children }: LayoutProps<"/patient">) {
  return <PatientShell>{children}</PatientShell>;
}
