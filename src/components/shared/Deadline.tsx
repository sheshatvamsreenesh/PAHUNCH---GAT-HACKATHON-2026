"use client";

import type { TestStatus } from "@/types";
import { cn, today } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { deadline } from "@/lib/tracking";

/** "5 days left" · "Due today" · "3 days overdue", from the Asia/Kolkata date. Nothing once the test is taken. */
export function Deadline({ t, className }: { t: { status: TestStatus; dueDate: string }; className?: string }) {
  const { tr } = useT();
  const d = deadline(t, today());
  if (!d) return null;
  const text =
    d.days === 0 ? tr("Due today") : d.days === 1 ? tr("1 day left") : d.days > 1 ? tr("{n} days left", { n: d.days }) : d.days === -1 ? tr("1 day overdue") : tr("{n} days overdue", { n: -d.days });
  return <span className={cn(d.late ? "font-semibold text-danger" : d.days === 0 ? "font-semibold text-amber-deep" : "text-muted", className)} data-days={d.days}>{text}</span>;
}
