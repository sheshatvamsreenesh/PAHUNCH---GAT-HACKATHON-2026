import Link from "next/link";
import { ArrowUpRight, Loader2 } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/format";
import { Tx } from "./Tx";

type Variant = "primary" | "secondary" | "subtle" | "ghost" | "danger" | "paper";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 select-none";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-on-ink hover:opacity-90 border border-ink",
  secondary: "bg-transparent text-ink border border-ink hover:bg-ink hover:text-on-ink",
  paper: "bg-paper text-ink border border-line-strong hover:border-ink",
  subtle: "bg-panel text-ink border border-transparent hover:border-line-strong",
  ghost: "bg-transparent text-ink border border-transparent hover:bg-panel",
  danger: "bg-transparent text-danger border border-danger hover:bg-danger-fill hover:border-danger-fill hover:text-white",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-[13px]",
  md: "h-11 px-4 text-sm",
  lg: "h-14 px-6 text-base",
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  /** Adds the ↗ glyph used on primary navigational actions. */
  arrow?: boolean;
  loading?: boolean;
  block?: boolean;
  children: ReactNode;
  className?: string;
}

function Inner({ icon, arrow, loading, children }: Pick<CommonProps, "icon" | "arrow" | "loading" | "children">) {
  return (
    <>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      <span><Tx>{children}</Tx></span>
      {arrow && !loading && <ArrowUpRight className="size-4 shrink-0" strokeWidth={2.25} aria-hidden />}
    </>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  icon,
  arrow,
  loading,
  block,
  children,
  className,
  disabled,
  type = "button",
  ...rest
}: CommonProps & Omit<ComponentPropsWithoutRef<"button">, "children">) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(base, variants[variant], sizes[size], block && "w-full", className)}
      {...rest}
    >
      <Inner icon={icon} arrow={arrow} loading={loading}>
        {children}
      </Inner>
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  icon,
  arrow,
  block,
  children,
  className,
  ...rest
}: CommonProps & { href: string } & Omit<ComponentPropsWithoutRef<typeof Link>, "href" | "children">) {
  return (
    <Link href={href} className={cn(base, variants[variant], sizes[size], block && "w-full", className)} {...rest}>
      <Inner icon={icon} arrow={arrow}>
        {children}
      </Inner>
    </Link>
  );
}

export function IconButton({
  label,
  children,
  className,
  ...rest
}: { label: string; children: ReactNode } & ComponentPropsWithoutRef<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-10 items-center justify-center text-ink transition-colors hover:bg-panel",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
