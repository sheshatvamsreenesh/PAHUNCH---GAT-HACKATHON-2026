"use client";

import { cn } from "@/lib/format";

export interface MapPin {
  id: string;
  label: string;
  x: number;
  y: number;
  tone: "teal" | "amber" | "muted";
}

const pinColour = { teal: "var(--color-teal)", amber: "var(--color-amber)", muted: "var(--color-line-strong)" };

/**
 * Stylised placeholder map. No external Maps API is called.
 * Positions are 0–100 demo coordinates; swap for a real map component
 * (Leaflet / Google Maps) fed with lat/lng when the backend lands.
 */
export function MapView({
  pins,
  you,
  youLabel = "You",
  selectedId,
  onSelect,
  radius,
  className,
}: {
  pins: MapPin[];
  you?: { x: number; y: number };
  youLabel?: string;
  selectedId?: string;
  onSelect?: (id: string) => void;
  /** Radius in map units drawn around "you". */
  radius?: number;
  className?: string;
}) {
  const visible = pins.filter((p) => p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100);
  return (
    <div className={cn("relative aspect-[27/25] w-full overflow-hidden border border-line bg-panel", className)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
        <path d="M-5 20 C 30 16, 60 26, 105 18" stroke="var(--color-navy)" strokeOpacity="0.25" strokeWidth="5" fill="none" />
        <path d="M22 -5 C 26 30, 20 60, 28 105" stroke="var(--color-paper)" strokeWidth="3.2" fill="none" />
        <path d="M-5 64 C 20 66, 40 60, 62 48 S 90 36, 105 36" stroke="var(--color-paper)" strokeWidth="3.6" fill="none" />
        <path d="M66 -5 C 62 30, 70 70, 64 105" stroke="var(--color-paper)" strokeWidth="2.4" fill="none" />
        <path d="M-5 88 C 30 84, 70 92, 105 80" stroke="var(--color-paper)" strokeWidth="2" fill="none" />
        {you && radius && <circle cx={you.x} cy={you.y} r={radius} fill="var(--color-teal)" opacity="0.12" />}
      </svg>
      {visible.map((p) => {
        const active = p.id === selectedId;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelect?.(p.id)}
            className="group absolute -translate-x-1/2 -translate-y-full focus:outline-none"
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            aria-label={p.label}
            aria-pressed={active}
          >
            <svg viewBox="0 0 32 42" className={cn("drop-shadow-sm transition-transform", active ? "h-11 scale-110" : "h-9 group-hover:scale-105")}>
              <path d="M16 40 C 6 27, 2 21, 2 15 a14 14 0 0 1 28 0 c0 6 -4 12 -14 25 z" fill={pinColour[p.tone]} stroke="var(--color-ink)" strokeWidth="2" />
              {p.tone !== "muted" && <circle cx="16" cy="15" r="5" fill="var(--color-paper)" />}
            </svg>
            <span
              className={cn(
                "pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap bg-paper px-1.5 py-0.5 text-[11px] font-semibold text-ink",
                active ? "block" : "hidden group-hover:block group-focus-visible:block",
              )}
            >
              {p.label}
            </span>
          </button>
        );
      })}
      {you && (
        <>
          <span
            className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper bg-navy"
            style={{ left: `${you.x}%`, top: `${you.y}%` }}
            aria-hidden
          />
          <span className="absolute bottom-3 left-3 bg-paper px-2 py-1 text-[12px] font-semibold text-ink">{youLabel}</span>
        </>
      )}
      <span className="absolute right-2 top-2 bg-paper/85 px-1.5 py-0.5 text-[10px] font-medium text-muted">Demo map</span>
    </div>
  );
}
