import { Check } from "lucide-react";
import type { Language, TestStatus } from "@/types";
import { cn } from "@/lib/format";
import { Tx } from "@/components/shared/Tx";

const steps: { key: string; en: string; hi: string }[] = [
  { key: "prescribed", en: "Prescribed", hi: "लिखी गई" },
  { key: "requested", en: "Requested", hi: "अनुरोध" },
  { key: "confirmed", en: "Confirmed", hi: "पक्का" },
  { key: "sample", en: "Test done", hi: "जाँच हुई" },
  { key: "report", en: "Report ready", hi: "रिपोर्ट" },
];

const position: Record<TestStatus, number> = {
  pending: 0,
  "not-booked": 0,
  "booking-requested": 1,
  confirmed: 2,
  "sample-collected": 3,
  completed: 3,
  "report-uploaded": 4,
};

/** Five-step progress strip for one prescribed test. */
// `lang` is accepted for compatibility; labels are translated by <Tx> from the app language.
export function TestProgress({ status }: { status: TestStatus; lang?: Language }) {
  const at = position[status];
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Progress">
      {steps.map((s, i) => {
        const done = i <= at;
        const current = i === at;
        return (
          <li key={s.key} className="min-w-0" aria-current={current ? "step" : undefined}>
            <div className={cn("h-[5px]", done ? (i === 4 ? "bg-teal" : "bg-ink") : "bg-stone")} />
            <div className={cn("mt-2 flex items-center gap-1 truncate text-[11px] sm:text-[12px]", current ? "font-bold text-ink" : done ? "text-ink-2" : "text-muted")}>
              {done && !current && <Check className="hidden size-3 shrink-0 sm:block" strokeWidth={3} aria-hidden />}
              <span className="truncate"><Tx>{s.en}</Tx></span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
