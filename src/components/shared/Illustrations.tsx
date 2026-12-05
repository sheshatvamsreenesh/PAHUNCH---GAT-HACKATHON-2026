import type { TestCategory } from "@/types";

/**
 * Minimal line illustrations in the style of the patient reference:
 * 3px ink strokes, one flat accent colour, generous negative space.
 */
const S = { fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function BloodTubeArt({ className = "h-[110px] w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 110" className={className} aria-hidden>
      <line x1="16" y1="100" x2="104" y2="100" {...S} />
      <path d="M50 18 v62 a10 10 0 0 0 20 0 v-62" {...S} />
      <path d="M53 58 h14 v22 a7 7 0 0 1 -14 0 z" fill="#e2574c" stroke="none" />
      <line x1="44" y1="14" x2="76" y2="14" {...S} strokeWidth={5} />
      <line x1="40" y1="90" x2="40" y2="100" {...S} />
      <line x1="80" y1="90" x2="80" y2="100" {...S} />
      <circle cx="88" cy="40" r="7" fill="#f6b928" />
    </svg>
  );
}

export function XRayArt({ className = "h-[110px] w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 110" className={className} aria-hidden>
      <line x1="60" y1="6" x2="60" y2="96" {...S} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path d={`M60 ${28 + i * 14} C ${44 - i * 2} ${18 + i * 14}, ${24 - i} ${24 + i * 14}, ${16 + i * 2} ${38 + i * 14}`} {...S} />
          <path d={`M60 ${28 + i * 14} C ${76 + i * 2} ${18 + i * 14}, ${96 + i} ${24 + i * 14}, ${104 - i * 2} ${38 + i * 14}`} {...S} />
        </g>
      ))}
      <circle cx="60" cy="100" r="7" fill="#12345a" />
    </svg>
  );
}

export function StethoscopeArt({ className = "h-[110px] w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 110" className={className} aria-hidden>
      <circle cx="36" cy="8" r="4" fill="currentColor" />
      <circle cx="84" cy="8" r="4" fill="currentColor" />
      <path d="M36 10 v30 a24 24 0 0 0 48 0 v-30" {...S} />
      <path d="M60 64 v14 a16 16 0 0 0 32 0 v-14" {...S} />
      <circle cx="92" cy="58" r="9" fill="#f6b928" stroke="currentColor" strokeWidth={3} />
    </svg>
  );
}

export function HeartLineArt({ className = "h-[110px] w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 110" className={className} aria-hidden>
      <path d="M8 62 h26 l8 -22 l12 46 l10 -36 l7 12 h41" {...S} />
      <circle cx="98" cy="30" r="8" fill="#e2574c" />
    </svg>
  );
}

export function UltrasoundArt({ className = "h-[110px] w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 110" className={className} aria-hidden>
      <path d="M60 16 L20 86 A46 46 0 0 0 100 86 Z" {...S} />
      <path d="M40 74 q20 -18 40 0" {...S} />
      <circle cx="60" cy="16" r="6" fill="#0e9f9a" />
    </svg>
  );
}

export function SampleCupArt({ className = "h-[110px] w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 110" className={className} aria-hidden>
      <path d="M36 30 h48 l-6 66 h-36 z" {...S} />
      <line x1="32" y1="22" x2="88" y2="22" {...S} strokeWidth={5} />
      <path d="M41 62 h38 l-3 34 h-32 z" fill="#f6b928" stroke="none" />
    </svg>
  );
}

export function MicroscopeArt({ className = "h-[110px] w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 110" className={className} aria-hidden>
      <line x1="22" y1="100" x2="98" y2="100" {...S} />
      <path d="M46 12 l18 0 l-6 46 l-8 0 z" {...S} />
      <path d="M58 64 a24 24 0 0 1 10 36" {...S} />
      <line x1="38" y1="78" x2="70" y2="78" {...S} />
      <circle cx="54" cy="70" r="5" fill="#0e9f9a" />
    </svg>
  );
}

export function TestArt({ code, category, className }: { code?: string; category?: TestCategory; className?: string }) {
  if (code === "CXR") return <XRayArt className={className} />;
  if (code === "USG") return <UltrasoundArt className={className} />;
  if (code === "AFB") return <MicroscopeArt className={className} />;
  if (category === "cardiac") return <HeartLineArt className={className} />;
  if (category === "imaging") return <XRayArt className={className} />;
  if (category === "urine") return <SampleCupArt className={className} />;
  if (category === "microbiology") return <MicroscopeArt className={className} />;
  return <BloodTubeArt className={className} />;
}

/** Small square icon for test rows: line glyph in a bordered box. */
export function TestGlyph({ category, code, filled }: { category: TestCategory; code?: string; filled?: boolean }) {
  const stroke = filled ? "var(--color-on-ink)" : "var(--color-ink)";
  const p = { fill: "none", stroke, strokeWidth: 1.75, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  let glyph;
  if (code === "CXR" || category === "imaging") {
    glyph = (
      <>
        <line x1="12" y1="5" x2="12" y2="19" {...p} />
        <path d="M12 8 q-4 -2 -7 2 M12 12 q-4 -2 -7 2 M12 8 q4 -2 7 2 M12 12 q4 -2 7 2" {...p} />
      </>
    );
  } else if (category === "cardiac") {
    glyph = <path d="M3 13 h4 l2 -5 l3 9 l2 -6 l1.5 2 h5.5" {...p} />;
  } else if (code === "FBS" || code === "HBA1C") {
    glyph = (
      <>
        <rect x="7" y="4" width="10" height="16" rx="1.5" {...p} />
        <line x1="10" y1="9" x2="14" y2="9" {...p} />
        <line x1="10" y1="12.5" x2="14" y2="12.5" {...p} />
      </>
    );
  } else if (category === "urine" || category === "microbiology") {
    glyph = <path d="M7 6 h10 l-1.5 13 h-7 z M6 6 h12" {...p} />;
  } else {
    glyph = <path d="M12 4 c3 4.5 5 7.2 5 9.6 a5 5 0 0 1 -10 0 c0 -2.4 2 -5.1 5 -9.6 z" {...p} />;
  }
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      {glyph}
    </svg>
  );
}
