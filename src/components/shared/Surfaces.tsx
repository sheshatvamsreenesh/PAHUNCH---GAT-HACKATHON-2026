import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import { Tx } from "./Tx";

/**
 * The cream hero band at the top of every main page.
 * Left: kicker, editorial headline, supporting copy, actions.
 * Right (optional): up to three tall metric tiles.
 */
export function PageHero({
  kicker,
  title,
  description,
  actions,
  aside,
  size = "xl",
  className,
}: {
  kicker?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  size?: "xl" | "lg";
  className?: string;
}) {
  return (
    <section className={cn("animate-hero-in bg-panel", className)}>
      <div className={cn("grid gap-8 p-6 sm:p-8 lg:p-[34px]", aside && "xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]")}>
        <div className="flex min-w-0 flex-col">
          {kicker && <div className="mb-4 text-[15px] text-ink-2 sm:text-[17px]">{kicker}</div>}
          <h1
            className={cn(
              "display text-balance text-ink",
              size === "xl" ? "text-[40px] sm:text-[52px] xl:text-[58px]" : "text-[34px] sm:text-[44px] xl:text-[50px]",
            )}
          >
            <Tx>{title}</Tx>
          </h1>
          {description && <p className="mt-5 max-w-[56ch] text-[15px] leading-relaxed text-ink-2 sm:text-base"><Tx>{description}</Tx></p>}
          {actions && <div className="mt-auto flex flex-wrap items-center gap-3 pt-8">{actions}</div>}
        </div>
        {aside && <div className="min-w-0">{aside}</div>}
      </div>
    </section>
  );
}

type TileTone = "paper" | "amber" | "teal" | "purple" | "navy" | "stone";

const tileTones: Record<TileTone, string> = {
  paper: "bg-paper text-ink",
  amber: "bg-amber text-ink-static",
  teal: "bg-teal text-ink-static",
  purple: "bg-purple text-white",
  navy: "bg-navy text-white",
  stone: "bg-stone text-ink",
};

/** Tall rectangular tile from the reference: number, title, caption, then a big value or illustration. */
export function MetricTile({
  index,
  title,
  caption,
  value,
  illustration,
  tone = "paper",
  href,
  className,
}: {
  index?: string;
  title: ReactNode;
  caption?: ReactNode;
  value?: ReactNode;
  illustration?: ReactNode;
  tone?: TileTone;
  href?: string;
  className?: string;
}) {
  const body = (
    <>
      {index && <div className="text-[13px] font-semibold tabular-nums">{index}</div>}
      <div className="heading mt-5 text-[21px] sm:text-[23px]"><Tx>{title}</Tx></div>
      {caption && <div className="mt-1.5 text-[12px] leading-snug opacity-80">{caption}</div>}
      <div className="mt-auto pt-6">
        {value !== undefined && <div className="num text-[64px] sm:text-[76px]">{value}</div>}
        {illustration}
      </div>
    </>
  );
  const cls = cn(
    "flex min-h-[176px] flex-col p-4 sm:min-h-[288px] [&_svg]:max-sm:h-[72px]",
    tileTones[tone],
    href && "transition-transform duration-200 hover:-translate-y-0.5",
    className,
  );
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function TileRow({ children }: { children: ReactNode }) {
  return <div className="grid h-full grid-cols-1 gap-3 sm:grid-cols-3">{children}</div>;
}

/** Main content and a right-hand aside separated by a hairline, as in the references. */
export function SplitLayout({ main, aside, asideWidth = "wide" }: { main: ReactNode; aside: ReactNode; asideWidth?: "wide" | "narrow" }) {
  return (
    <div
      className={cn(
        "grid gap-10 xl:gap-0",
        asideWidth === "wide" ? "xl:grid-cols-[minmax(0,1fr)_340px]" : "xl:grid-cols-[minmax(0,1fr)_300px]",
      )}
    >
      <div className="min-w-0 xl:pr-8 xl:pt-8">{main}</div>
      <aside className="min-w-0 xl:border-l xl:border-line xl:pl-8 xl:pt-8">{aside}</aside>
    </div>
  );
}

export function SectionHeading({
  kicker,
  title,
  action,
  as: As = "h2",
  className,
}: {
  kicker?: ReactNode;
  title: ReactNode;
  action?: ReactNode;
  as?: "h2" | "h3";
  className?: string;
}) {
  return (
    <div className={cn("mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3", className)}>
      <div className="min-w-0">
        {kicker && <div className="mb-1 text-[13px] text-muted">{kicker}</div>}
        <As className={cn("heading text-ink", As === "h2" ? "text-[26px] sm:text-[28px]" : "text-[20px]")}><Tx>{title}</Tx></As>
      </div>
      {action && <div className="flex shrink-0 items-center gap-3">{action}</div>}
    </div>
  );
}

export function Panel({ children, className, as: As = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "article" }) {
  return <As className={cn("bg-panel p-5", className)}>{children}</As>;
}

export function Paper({ children, className, as: As = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "article" }) {
  return <As className={cn("border border-line bg-paper p-5", className)}>{children}</As>;
}

export function KeyValue({ items, className }: { items: { label: ReactNode; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-line", className)}>
      {items.map((it, i) => (
        <div key={i} className="flex items-baseline justify-between gap-6 py-2.5 text-sm">
          <dt className="text-muted">{it.label}</dt>
          <dd className="text-right font-semibold text-ink">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function TextLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("text-sm font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink", className)}>
      {children}
    </Link>
  );
}

/** Small page title row for inner pages that don't need the full hero. */
export function PageHeader({
  back,
  kicker,
  title,
  description,
  actions,
}: {
  back?: { href: string; label: string };
  kicker?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8">
      {back && (
        <Link href={back.href} className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
          <span aria-hidden>←</span> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          {kicker && <div className="mb-2 text-[15px] text-ink-2">{kicker}</div>}
          <h1 className="display text-balance text-[36px] sm:text-[44px]"><Tx>{title}</Tx></h1>
          {description && <p className="mt-3 max-w-[64ch] text-[15px] leading-relaxed text-ink-2"><Tx>{description}</Tx></p>}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </header>
  );
}
