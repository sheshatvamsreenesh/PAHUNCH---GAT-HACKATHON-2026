const TZ = "Asia/Kolkata";

/** Join class names, skipping falsy values. */
export function cn(...parts: unknown[]) {
  return parts.filter((p): p is string => typeof p === "string" && p.length > 0).join(" ");
}

/**
 * Today's date on the Asia/Kolkata calendar (YYYY-MM-DD).
 * For deterministic tests and demos set NEXT_PUBLIC_PAHUNCH_FIXED_DATE=YYYY-MM-DD (read on server and client).
 */
const FIXED_DATE = process.env.NEXT_PUBLIC_PAHUNCH_FIXED_DATE;

export function today(now: Date = new Date()): string {
  if (FIXED_DATE && /^\d{4}-\d{2}-\d{2}$/.test(FIXED_DATE)) return FIXED_DATE;
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function asDate(value: string): Date {
  // Bare dates are treated as midnight IST so day maths never drifts.
  return new Date(value.length === 10 ? `${value}T00:00:00+05:30` : value);
}

export function daysBetween(from: string, to: string): number {
  const ms = asDate(to.slice(0, 10)).getTime() - asDate(from.slice(0, 10)).getTime();
  return Math.round(ms / 86_400_000);
}

export function daysFromToday(date: string): number {
  return daysBetween(today(), date);
}

export function addDays(date: string, days: number): string {
  const d = asDate(date.slice(0, 10));
  d.setTime(d.getTime() + days * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
}

type DateStyle = "short" | "medium" | "long" | "weekday" | "day-month-year";

export function formatDate(value: string | undefined, style: DateStyle = "short", locale = "en-IN"): string {
  if (!value) return "—";
  const d = asDate(value);
  const opts: Record<DateStyle, Intl.DateTimeFormatOptions> = {
    short: { day: "numeric", month: "short" },
    medium: { weekday: "short", day: "numeric", month: "short" },
    long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
    weekday: { weekday: "long" },
    "day-month-year": { day: "numeric", month: "short", year: "numeric" },
  };
  return new Intl.DateTimeFormat(locale, { timeZone: TZ, ...opts[style] }).format(d);
}

export function formatTime(value: string | undefined, locale = "en-IN"): string {
  if (!value) return "—";
  if (/^\d{2}:\d{2}$/.test(value)) {
    const [h, m] = value.split(":").map(Number);
    const suffix = h >= 12 ? "PM" : "AM";
    const hour = h % 12 === 0 ? 12 : h % 12;
    return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
  }
  return new Intl.DateTimeFormat(locale, { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true })
    .format(asDate(value))
    .toUpperCase();
}

export function formatDateTime(value: string | undefined, locale = "en-IN"): string {
  if (!value) return "—";
  return `${formatDate(value, "short", locale)}, ${formatTime(value, locale)}`;
}

/** "Today", "Tomorrow", "in 10 days", "3 days overdue", "2 days ago". */
export function relativeDue(date: string, { overdueWord = "overdue" } = {}): string {
  const d = daysFromToday(date);
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d === -1) return `1 day ${overdueWord}`;
  if (d > 1) return `in ${d} days`;
  return `${Math.abs(d)} days ${overdueWord}`;
}

export function relativePast(value: string): string {
  const d = daysBetween(value, today());
  if (d <= 0) return `today, ${formatTime(value)}`;
  if (d === 1) return "yesterday";
  if (d < 30) return `${d} days ago`;
  return formatDate(value, "day-month-year");
}

export function formatNumber(amount: number, locale = "en-IN"): string {
  return new Intl.NumberFormat(locale).format(amount);
}

export function formatMoney(amount: number, locale = "en-IN"): string {
  if (amount === 0) return "Free";
  return new Intl.NumberFormat(locale, { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export function initials(name: string): string {
  return name
    .replace(/^(Dr\.|Md\.|Mohd\.)\s*/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Timestamp for new records: the demo date with the real time of day (IST). */
export function now(): string {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
  return `${today()}T${time}+05:30`;
}
