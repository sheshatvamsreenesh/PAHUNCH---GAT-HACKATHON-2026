import { FlaskConical, Star } from "lucide-react";
import type { ReactNode } from "react";
import { cn, formatDateTime } from "@/lib/format";
import { scoreTone, type Tone } from "@/lib/status";

/** Marks a control or panel whose action only changes local demo state. */
export function DemoNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 text-[12px] leading-snug text-muted", className)}>
      <span className="inline-flex shrink-0 items-center gap-1 bg-amber-soft px-1.5 py-0.5 text-[11px] font-semibold text-amber-deep">
        <FlaskConical className="size-3" aria-hidden />
        Demo
      </span>
      <span>{children}</span>
    </p>
  );
}

const scoreFill: Record<Tone, string> = {
  teal: "bg-teal text-ink-static",
  amber: "bg-amber text-ink-static",
  neutral: "bg-stone text-ink-2",
  navy: "bg-navy text-white",
  danger: "bg-danger-fill text-white",
  purple: "bg-purple text-white",
};

/** The square trust-score block from the patient reference. */
export function TrustScoreTile({ score, size = "md", label = "Trust score" }: { score: number; size?: "sm" | "md" | "lg"; label?: string }) {
  const tone = scoreTone(score);
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col justify-between",
        scoreFill[tone],
        size === "sm" && "size-[72px] p-2",
        size === "md" && "h-[92px] w-[102px] p-2.5",
        size === "lg" && "h-[132px] w-[148px] p-3.5",
      )}
    >
      <span className={cn("font-medium leading-none", size === "sm" ? "text-[10px]" : "text-[11px]")}>{label}</span>
      <span className={cn("num", size === "sm" && "text-[30px]", size === "md" && "text-[40px]", size === "lg" && "text-[60px]")}>{score}</span>
    </div>
  );
}

const barFill: Record<Tone, string> = {
  teal: "bg-teal",
  amber: "bg-amber-deep",
  neutral: "bg-muted",
  navy: "bg-navy-deep",
  danger: "bg-danger",
  purple: "bg-purple",
};

export function ProgressBar({
  value,
  max = 100,
  tone = "teal",
  className,
  label,
}: {
  value: number;
  max?: number;
  tone?: Tone;
  className?: string;
  label?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
      className={cn("h-[7px] w-full bg-stone", className)}
    >
      <div className={cn("h-full transition-[width] duration-500", barFill[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Bar + number, used in admin score columns. */
export function ScoreBar({ score, width = "w-20" }: { score: number; width?: string }) {
  const tone = score >= 80 ? "teal" : score >= 65 ? "amber" : "danger";
  return (
    <div className="flex items-center gap-3">
      <ProgressBar value={score} tone={tone === "danger" ? "amber" : tone} className={width} label="Trust score" />
      <span className="w-7 text-right font-bold tabular-nums">{score}</span>
    </div>
  );
}

export function Stars({ value, size = "sm" }: { value: number; size?: "sm" | "md" }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(size === "sm" ? "size-3.5" : "size-5", i < Math.round(value) ? "fill-amber text-amber" : "text-line-strong")}
          aria-hidden
        />
      ))}
    </span>
  );
}

export function StarInput({ value, onChange, labels }: { value: number; onChange: (v: number) => void; labels?: string[] }) {
  const words = labels ?? ["Very bad", "Bad", "Okay", "Good", "Very good"];
  return (
    <div role="radiogroup" aria-label="Rating" className="flex flex-wrap gap-2">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          onClick={() => onChange(n)}
          className={cn(
            "flex min-w-[64px] flex-col items-center gap-1 border px-2 py-2.5 transition-colors",
            value >= n ? "border-ink bg-amber-soft" : "border-line-strong bg-paper hover:border-ink",
          )}
        >
          <Star className={cn("size-6", value >= n ? "fill-amber text-amber-deep" : "text-muted")} aria-hidden />
          <span className="text-[11px] font-semibold">{words[n - 1]}</span>
        </button>
      ))}
    </div>
  );
}

export interface TimelineEntry {
  at: string;
  title: ReactNode;
  body?: ReactNode;
  actor?: ReactNode;
  tone?: Tone;
}

export function Timeline({ entries, className }: { entries: TimelineEntry[]; className?: string }) {
  return (
    <ol className={cn("relative space-y-5 border-l border-line-strong pl-5", className)}>
      {entries.map((e, i) => (
        <li key={i} className="relative">
          <span
            className={cn(
              "absolute -left-[25px] top-1.5 size-[9px] rounded-full ring-4 ring-canvas",
              e.tone === "danger" ? "bg-danger" : e.tone === "teal" ? "bg-teal" : e.tone === "purple" ? "bg-purple" : e.tone === "amber" ? "bg-amber-deep" : "bg-ink",
            )}
            aria-hidden
          />
          <div className="text-[12px] text-muted">
            {formatDateTime(e.at)}
            {e.actor && <> · {e.actor}</>}
          </div>
          <div className="mt-0.5 text-sm font-semibold text-ink">{e.title}</div>
          {e.body && <div className="mt-1 text-[13px] leading-relaxed text-ink-2">{e.body}</div>}
        </li>
      ))}
    </ol>
  );
}
