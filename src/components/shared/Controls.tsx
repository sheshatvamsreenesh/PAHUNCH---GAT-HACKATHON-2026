"use client";

import { ChevronDown, Search, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import { Tx } from "./Tx";

export function SearchInput({
  value,
  onChange,
  placeholder = "Search",
  className,
  label,
  size = "md",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  label?: string;
  size?: "md" | "lg";
}) {
  return (
    <label className={cn("relative flex items-center", className)}>
      <span className="sr-only">{label ?? placeholder}</span>
      <Search className="pointer-events-none absolute left-3.5 size-4 text-muted" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          "w-full border border-line-strong bg-paper pl-10 pr-9 text-ink placeholder:text-muted focus:border-ink focus:outline-none",
          size === "md" ? "h-11 text-sm" : "h-14 text-base",
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2 inline-flex size-7 items-center justify-center text-muted hover:text-ink"
          aria-label="Clear search"
        >
          <X className="size-4" />
        </button>
      )}
    </label>
  );
}

export function FilterSelect<V extends string>({
  label,
  value,
  onChange,
  options,
  className,
  hideLabel,
}: {
  label: string;
  value: V;
  onChange: (v: V) => void;
  options: { value: V; label: string }[];
  className?: string;
  hideLabel?: boolean;
}) {
  return (
    <label className={cn("inline-flex items-center gap-2.5 text-[13px] text-muted", className)}>
      <span className={cn(hideLabel && "sr-only")}><Tx>{label}</Tx></span>
      <span className="relative inline-flex">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as V)}
          className="h-11 appearance-none border border-ink bg-paper pl-3 pr-9 text-sm font-medium text-ink focus:outline-none"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-ink" aria-hidden />
      </span>
    </label>
  );
}

/** Toggle buttons used as quick filters ("Available today", "Within 15 km"). */
export function ToggleChip({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 items-center gap-2 border px-3.5 text-[13px] font-semibold transition-colors",
        active ? "border-ink bg-ink text-on-ink" : "border-ink bg-transparent text-ink hover:bg-paper",
      )}
    >
      <Tx>{children}</Tx>
      {count !== undefined && <span className={cn("tabular-nums", active ? "text-on-ink/70" : "text-muted")}>{count}</span>}
    </button>
  );
}

/** Underlined tab strip. */
export function Tabs<V extends string>({
  value,
  onChange,
  tabs,
  className,
}: {
  value: V;
  onChange: (v: V) => void;
  tabs: { value: V; label: ReactNode; count?: number }[];
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("scrollbar-thin flex gap-6 overflow-x-auto border-b border-line", className)}>
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          type="button"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            "-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 pb-3 pt-1 text-sm font-semibold transition-colors",
            value === t.value ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink",
          )}
        >
          <Tx>{t.label}</Tx>
          {t.count !== undefined && (
            <span className={cn("tabular-nums text-[12px]", value === t.value ? "text-ink" : "text-muted")}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mb-6 flex flex-wrap items-center gap-3", className)}>{children}</div>;
}
