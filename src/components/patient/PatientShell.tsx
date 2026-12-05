"use client";

import { Bell, CircleHelp, Clock3, FileText, House, ListChecks, MapPin, MessageSquareWarning, Check } from "lucide-react";
import { useState, type ReactNode } from "react";
import { initials } from "@/lib/format";
import { AppShell, PromoAction, PromoCard, type ShellConfig } from "@/components/shared/AppShell";
import { Chip } from "@/components/shared/Badge";
import { useQuery } from "@/hooks/useQuery";
import { patientApi } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { CaregiverModal } from "./CaregiverModal";

const nav: ShellConfig["nav"] = [
  { href: "/patient", label: "Dashboard", labelKey: "nav.dashboard", icon: House, exact: true, fillActive: true },
  { href: "/patient/tests", label: "My tests", labelKey: "nav.tests", icon: ListChecks },
  { href: "/patient/centres", label: "Find a centre", labelKey: "nav.centres", icon: MapPin, fillActive: true },
  { href: "/patient/reports", label: "Reports", labelKey: "nav.reports", icon: FileText },
  { href: "/patient/reminders", label: "Reminders", labelKey: "nav.reminders", icon: Bell },
  { href: "/patient/feedback", label: "Feedback", labelKey: "nav.feedback", icon: MessageSquareWarning },
  { href: "/patient/help", label: "Help", labelKey: "nav.help", icon: CircleHelp },
];

const mobileTabs = nav.filter((n) => ["/patient", "/patient/tests", "/patient/centres", "/patient/reports", "/patient/reminders"].includes(n.href));

function Chips() {
  const { t } = useT();
  const q = useQuery(() => patientApi.getPatientDashboard(), []);
  if (!q.data) return null;
  const { doneCount, totalCount, nextDueInDays } = q.data;
  return (
    <>
      <Chip icon={<Check className="size-4 text-teal-deep" strokeWidth={2.5} />}>{t("chip.done", { done: doneCount, total: totalCount })}</Chip>
      {nextDueInDays !== undefined && (
        <Chip icon={<Clock3 className="size-4 text-amber-deep" />}>
          {nextDueInDays < 0 ? t("chip.overdue") : nextDueInDays === 0 ? t("chip.nextDueToday") : t("chip.nextDue", { n: nextDueInDays })}
        </Chip>
      )}
    </>
  );
}

function CaregiverPromo() {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const q = useQuery(() => patientApi.getMe(), []);
  const cg = q.data?.caregiver;
  return (
    <>
      {cg ? (
        <PromoCard
          title={lang === "hi" ? `${cg.name.split(" ")[0]} आपके साथ हैं` : `${cg.name.split(" ")[0]} is your caregiver`}
          body={
            cg.notifications
              ? lang === "hi"
                ? "उन्हें भी याद दिलाया जाता है और वे आपके लिए बुक कर सकते हैं।"
                : `Your ${cg.relation.toLowerCase()} gets the same reminders and can book for you.`
              : lang === "hi"
                ? "रिमाइंडर बंद हैं। चालू करें?"
                : "Reminders are off for them. Turn them on?"
          }
          action={<PromoAction onClick={() => setOpen(true)}>{lang === "hi" ? "बदलें" : "Manage"}</PromoAction>}
        />
      ) : (
        <PromoCard title={t("caregiver.title")} body={t("caregiver.body")} action={<PromoAction onClick={() => setOpen(true)}>{t("caregiver.cta")}</PromoAction>} />
      )}
      <CaregiverModal open={open} onClose={() => setOpen(false)} current={cg} />
    </>
  );
}

export function PatientShell({ children, user }: { children: ReactNode; user: { name: string; title: string } }) {
  const config: ShellConfig = {
    homeHref: "/patient",
    nav,
    mobileTabs,
    promo: <CaregiverPromo />,
    searchPlaceholder: "Search a test or a centre",
    searchPlaceholderKey: "search.placeholder",
    searchHref: "/patient/centres",
    chips: <Chips />,
    user: { initials: initials(user.name), name: user.name, title: user.title },
  };
  return <AppShell config={config}>{children}</AppShell>;
}
