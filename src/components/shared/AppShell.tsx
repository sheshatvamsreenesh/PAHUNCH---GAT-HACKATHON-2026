"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, Search, X } from "lucide-react";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/format";
import { LanguageProvider, useT, type DictKey } from "@/lib/i18n";
import { Avatar } from "./Badge";
import { PageSkeleton } from "./States";
import { ThemeToggle } from "./ThemeToggle";

export interface NavItem {
  href: string;
  label: string;
  labelKey?: DictKey;
  icon: LucideIcon;
  exact?: boolean;
  /** Fill the icon when active (works for solid shapes like home, pin, shield). */
  fillActive?: boolean;
}

export interface ShellConfig {
  homeHref: string;
  subtitle?: string;
  nav: NavItem[];
  mobileTabs?: NavItem[];
  promo?: ReactNode;
  searchPlaceholder: string;
  searchPlaceholderKey?: DictKey;
  searchHref: string;
  chips?: ReactNode;
  user: { initials: string; name: string; title: string };
}

function useIsActive() {
  const pathname = usePathname();
  return (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function NavList({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const isActive = useIsActive();
  const { t } = useT();
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const active = isActive(item);
        const Icon = item.icon;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex h-11 items-center gap-3.5 px-1 text-[15px] transition-colors",
                active ? "font-semibold text-ink" : "text-ink-2 hover:text-ink",
              )}
            >
              <Icon
                className={cn("size-[18px] shrink-0 text-teal", active && item.fillActive && "fill-teal")}
                strokeWidth={active ? 2.25 : 1.75}
                aria-hidden
              />
              <span className="truncate">{item.labelKey ? t(item.labelKey) : item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Brand({ href, subtitle }: { href: string; subtitle?: string }) {
  return (
    <Link href={href} className="block">
      <span className="heading block text-[26px] leading-none tracking-[-0.045em]">Pahunch</span>
      {subtitle && <span className="mt-1.5 block text-[12px] text-muted">{subtitle}</span>}
    </Link>
  );
}

function SwitchPortal({ onNavigate }: { onNavigate?: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        onNavigate?.();
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
        // Full reload on purpose: drops all cached client data from the old session.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/login";
      }}
      className="mb-4 inline-flex items-center gap-2 px-1 text-[12px] font-medium text-muted hover:text-ink disabled:opacity-60"
    >
      <LogOut className="size-3.5" aria-hidden />
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}

function LanguageToggle() {
  const { lang, setLang } = useT();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "en" ? "hi" : "en")}
      className="inline-flex h-9 items-center bg-panel px-3 text-[13px] font-semibold text-ink hover:bg-stone"
      aria-label={lang === "en" ? "Switch to Hindi" : "Switch to English"}
    >
      <span className={cn(lang === "hi" ? "text-ink" : "text-muted")}>हि</span>
      <span className="mx-1 text-muted">/</span>
      <span className={cn(lang === "en" ? "text-ink" : "text-muted")}>EN</span>
    </button>
  );
}

function TopSearch({ placeholder, href, className }: { placeholder: string; href: string; className?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className={cn("relative flex items-center", className)}
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`${href}${href.includes("?") ? "&" : "?"}q=${encodeURIComponent(q)}`);
      }}
    >
      <Search className="pointer-events-none absolute left-0 size-4 text-muted" aria-hidden />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full bg-transparent pl-7 text-sm text-ink placeholder:text-muted focus:outline-none"
      />
    </form>
  );
}

function ShellInner({ config, children }: { config: ShellConfig; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useT();
  const isActive = useIsActive();

  useEffect(() => {
    // Close the mobile menu after navigation.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  const placeholder = config.searchPlaceholderKey ? t(config.searchPlaceholderKey) : config.searchPlaceholder;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[200px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-ink focus:px-3 focus:py-2 focus:text-on-ink">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <div className="hidden border-r border-line bg-rail lg:block">
        <aside className="sticky top-0 flex h-dvh flex-col overflow-y-auto px-5 pb-6 pt-8">
          <Brand href={config.homeHref} subtitle={config.subtitle} />
          <nav className="mt-12" aria-label="Main">
            <NavList items={config.nav} />
          </nav>
          <div className="mt-auto pt-8">
            <SwitchPortal />
            {config.promo}
          </div>
        </aside>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-black/50" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[280px] animate-fade-in flex-col overflow-y-auto bg-rail px-5 pb-6 pt-6">
            <div className="flex items-start justify-between">
              <Brand href={config.homeHref} subtitle={config.subtitle} />
              <button type="button" onClick={() => setOpen(false)} className="inline-flex size-9 items-center justify-center" aria-label="Close menu">
                <X className="size-5" />
              </button>
            </div>
            <nav className="mt-10" aria-label="Main">
              <NavList items={config.nav} onNavigate={() => setOpen(false)} />
            </nav>
            <div className="mt-auto pt-8">
              <SwitchPortal onNavigate={() => setOpen(false)} />
              {config.promo}
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur-sm lg:static lg:border-b-0 lg:bg-canvas">
          <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-3 px-4 sm:px-6 lg:h-[78px] lg:px-8">
            <button type="button" onClick={() => setOpen(true)} className="-ml-2 inline-flex size-10 items-center justify-center lg:hidden" aria-label="Open menu">
              <Menu className="size-5" />
            </button>
            <div className="lg:hidden">
              <Brand href={config.homeHref} />
            </div>
            <TopSearch placeholder={placeholder} href={config.searchHref} className="hidden min-w-0 flex-1 md:flex lg:max-w-md" />
            <div className="ml-auto flex items-center gap-2">
              <div className="hidden items-center gap-2 xl:flex">{config.chips}</div>
              <ThemeToggle />
              <LanguageToggle />
              <Link href={config.homeHref} title={`${config.user.name} · ${config.user.title}`} aria-label={`Signed in as ${config.user.name}`}>
                <Avatar initials={config.user.initials} />
              </Link>
            </div>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-[1240px] flex-1 px-4 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-16 lg:pt-0">
          <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
        </main>
      </div>

      {config.mobileTabs && (
        <nav
          aria-label="Quick"
          className="fixed inset-x-0 bottom-0 z-40 grid border-t border-line bg-rail pb-[env(safe-area-inset-bottom)] md:hidden"
          style={{ gridTemplateColumns: `repeat(${config.mobileTabs.length}, minmax(0, 1fr))` }}
        >
          {config.mobileTabs.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px]", active ? "font-bold text-ink" : "text-ink-2")}
              >
                <Icon className={cn("size-[22px] text-teal", active && item.fillActive && "fill-teal")} strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                <span className="truncate">{item.labelKey ? t(item.labelKey) : item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

export function AppShell({ config, children }: { config: ShellConfig; children: ReactNode }) {
  return (
    <LanguageProvider>
      <ShellInner config={config}>{children}</ShellInner>
    </LanguageProvider>
  );
}

/** Amber card at the foot of the sidebar. */
export function PromoCard({ title, body, action }: { title: ReactNode; body: ReactNode; action: ReactNode }) {
  return (
    <div className="bg-amber p-4 text-ink-static">
      <div className="heading text-[20px] leading-[1.05] text-ink-static">{title}</div>
      <p className="mt-3 text-[12px] leading-snug text-ink-static">{body}</p>
      <div className="mt-4">{action}</div>
    </div>
  );
}

export function PromoAction({ href, onClick, children }: { href?: string; onClick?: () => void; children: ReactNode }) {
  const cls = "flex h-11 w-full items-center justify-between bg-paper px-3 text-[13px] font-semibold text-ink hover:bg-panel";
  const arrow = (
    <span aria-hidden className="text-[13px]">
      ↗
    </span>
  );
  return href ? (
    <Link href={href} className={cls}>
      <span>{children}</span>
      {arrow}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      <span>{children}</span>
      {arrow}
    </button>
  );
}
