"use client";

import { CalendarClock, Check, Clock3, FilePlus2, FileText, FlaskConical, LayoutGrid, Users } from "lucide-react";
import type { ReactNode } from "react";
import { AppShell, PromoAction, PromoCard, type ShellConfig } from "@/components/shared/AppShell";
import { Chip } from "@/components/shared/Badge";
import { useToast } from "@/components/shared/Toast";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { hospitalApi } from "@/lib/api";
import { initials, plural } from "@/lib/format";

const nav: ShellConfig["nav"] = [
  { href: "/hospital", label: "Overview", icon: LayoutGrid, exact: true, fillActive: true },
  { href: "/hospital/patients", label: "Patients", icon: Users },
  { href: "/hospital/discharge/new", label: "Discharge plan", icon: FilePlus2 },
  { href: "/hospital/tests", label: "Test tracking", icon: FlaskConical },
  { href: "/hospital/reports", label: "Reports", icon: FileText },
  { href: "/hospital/follow-ups", label: "Follow-ups", icon: CalendarClock },
];

function Chips() {
  const q = useQuery(() => hospitalApi.getHospitalDashboard(), []);
  if (!q.data) return null;
  return (
    <>
      <Chip icon={<Check className="size-4 text-teal-deep" strokeWidth={2.5} />}>{q.data.metrics.registered} active plans</Chip>
      <Chip icon={<Clock3 className="size-4 text-amber-deep" />}>{q.data.metrics.overduePatients} overdue</Chip>
    </>
  );
}

/** Sidebar card: one-tap reminder to every overdue patient (demo, nothing is sent). */
export function RemindOverduePromo() {
  const q = useQuery(() => hospitalApi.listTrackedTests(), []);
  const send = useMutation(hospitalApi.sendReminders);
  const toast = useToast();
  const overdue = q.data?.tests.filter((t) => t.isOverdue) ?? [];
  const patients = new Set(overdue.map((t) => t.patientId)).size;
  return (
    <PromoCard
      title="Remind all overdue"
      body={q.data ? (patients ? `${plural(patients, "patient")} with ${plural(overdue.length, "overdue test")}.` : "No one is overdue right now.") : "Loading…"}
      action={
        <PromoAction
          onClick={async () => {
            if (!overdue.length) return;
            const res = await send.run(overdue.map((t) => t.id));
            if (res) toast.show({ title: `${plural(res.count, "reminder")} queued`, body: "Shown in each patient's reminders.", demo: true });
          }}
        >
          {send.pending ? "Sending…" : "Remind now"}
        </PromoAction>
      }
    />
  );
}

export function HospitalShell({ children, user }: { children: ReactNode; user: { name: string; title: string } }) {
  const config: ShellConfig = {
    homeHref: "/hospital",
    subtitle: "For hospitals",
    nav,
    promo: <RemindOverduePromo />,
    searchPlaceholder: "Search a patient",
    searchHref: "/hospital/patients",
    chips: <Chips />,
    user: { initials: initials(user.name), name: user.name, title: user.title },
  };
  return <AppShell config={config}>{children}</AppShell>;
}
