import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import type { StatusMeta, Tone } from "@/lib/status";
import { Tx } from "./Tx";

export const toneDot: Record<Tone, string> = {
  teal: "bg-teal",
  amber: "bg-amber-deep",
  navy: "bg-navy",
  danger: "bg-danger",
  purple: "bg-purple",
  neutral: "bg-muted",
};

export const toneText: Record<Tone, string> = {
  teal: "text-teal-deep",
  amber: "text-amber-deep",
  navy: "text-navy-deep",
  danger: "text-danger",
  purple: "text-purple-deep",
  neutral: "text-muted",
};

export const toneFill: Record<Tone, string> = {
  teal: "bg-teal text-ink-static",
  amber: "bg-amber text-ink-static",
  navy: "bg-navy text-white",
  danger: "bg-danger-fill text-white",
  purple: "bg-purple-soft text-ink",
  neutral: "bg-stone text-ink",
};

/** White pill with a coloured dot, as in the reference tables. */
export function StatusBadge({
  meta,
  tone,
  label,
  size = "sm",
  className,
}: {
  meta?: StatusMeta;
  tone?: Tone;
  label?: ReactNode;
  size?: "sm" | "md";
  className?: string;
}) {
  const t = meta?.tone ?? tone ?? "neutral";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap border border-line bg-paper font-semibold text-ink",
        size === "sm" ? "h-6 px-2 text-[12px]" : "h-8 px-2.5 text-[13px]",
        className,
      )}
    >
      <span className={cn("size-[7px] shrink-0 rounded-full", toneDot[t])} aria-hidden />
      <Tx>{label ?? meta?.label}</Tx>
    </span>
  );
}

/** Soft chip used in the top bar and for small facts. */
export function Chip({ icon, children, className }: { icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-9 items-center gap-2 bg-panel px-3 text-[13px] font-semibold text-ink", className)}>
      {icon}
      <Tx>{children}</Tx>
    </span>
  );
}

/** Inline coloured text with a leading icon, e.g. "✓ Running today". */
export function Signal({ tone, icon, children, className }: { tone: Tone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px] font-semibold", toneText[tone], className)}>
      {icon}
      <Tx>{children}</Tx>
    </span>
  );
}

export function Avatar({ initials, tone = "navy", size = "md" }: { initials: string; tone?: "navy" | "teal" | "amber"; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center font-bold",
        tone === "navy" && "bg-navy text-white",
        tone === "teal" && "bg-teal text-ink-static",
        tone === "amber" && "bg-amber text-ink-static",
        size === "md" ? "size-10 text-[13px]" : "size-8 text-[11px]",
      )}
      aria-hidden
    >
      {initials}
    </span>
  );
}
