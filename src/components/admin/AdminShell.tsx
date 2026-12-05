"use client";

import { Building2, CalendarDays, ClipboardCheck, Clock3, ShieldCheck, SlidersHorizontal, TriangleAlert, Check, Users } from "lucide-react";
import type { ReactNode } from "react";
import { initials } from "@/lib/format";
import { AppShell, PromoAction, PromoCard, type ShellConfig } from "@/components/shared/AppShell";
import { Chip } from "@/components/shared/Badge";
import { useQuery } from "@/hooks/useQuery";
import { adminApi } from "@/lib/api";

const nav: ShellConfig["nav"] = [
  { href: "/admin", label: "Overview", icon: ShieldCheck, exact: true, fillActive: true },
  { href: "/admin/centres", label: "Centres", icon: Building2 },
  { href: "/admin/verification", label: "Record a visit", icon: ClipboardCheck },
  { href: "/admin/complaints", label: "Complaints", icon: TriangleAlert },
  { href: "/admin/visits", label: "Visit schedule", icon: CalendarDays },
  { href: "/admin/trust-score", label: "Score rules", icon: SlidersHorizontal },
  { href: "/admin/users", label: "Users", icon: Users },
];

function Chips() {
  const q = useQuery(() => adminApi.getAdminDashboard(), []);
  if (!q.data) return null;
  return (
    <>
      <Chip icon={<Check className="size-4 text-teal-deep" strokeWidth={2.5} />}>{q.data.metrics.totalCentres} centres</Chip>
      <Chip icon={<Clock3 className="size-4 text-amber-deep" />}>{q.data.metrics.openComplaints} open complaints</Chip>
    </>
  );
}

function RoutePromo() {
  const q = useQuery(() => adminApi.getAdminDashboard(), []);
  const visits = q.data?.upcomingVisits ?? [];
  const blocks = new Set(visits.map((v) => v.centre.block)).size;
  return (
    <PromoCard
      title="This week's route"
      body={q.data ? `${visits.length} centres to visit across ${blocks} blocks.` : "Loading visits…"}
      action={<PromoAction href="/admin/visits">Plan visits</PromoAction>}
    />
  );
}

export function AdminShell({ children, user }: { children: ReactNode; user: { name: string; title: string } }) {
  const config: ShellConfig = {
    homeHref: "/admin",
    subtitle: "Admin and verification",
    nav,
    promo: <RoutePromo />,
    searchPlaceholder: "Search a centre",
    searchHref: "/admin/centres",
    chips: <Chips />,
    user: { initials: initials(user.name), name: user.name, title: user.title },
  };
  return <AppShell config={config}>{children}</AppShell>;
}
