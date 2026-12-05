import type { Metadata } from "next";
import { HospitalShell } from "@/components/hospital/HospitalShell";

export const metadata: Metadata = { title: { default: "Pahunch for hospitals", template: "%s · Pahunch hospital" } };

export default function HospitalLayout({ children }: LayoutProps<"/hospital">) {
  return <HospitalShell>{children}</HospitalShell>;
}
