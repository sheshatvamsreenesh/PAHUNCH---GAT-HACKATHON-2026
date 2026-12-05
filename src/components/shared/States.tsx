"use client";

import { AlertTriangle, Inbox, RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import type { QueryState } from "@/hooks/useQuery";
import { cn } from "@/lib/format";
import { Button } from "./Button";
import { Tx } from "./Tx";

export function EmptyState({
  title,
  body,
  action,
  icon,
  className,
}: {
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-start gap-3 border border-dashed border-line-strong px-6 py-10 sm:items-center sm:text-center", className)}>
      <span className="text-muted">{icon ?? <Inbox className="size-6" strokeWidth={1.5} />}</span>
      <div className="heading text-[20px]"><Tx>{title}</Tx></div>
      {body && <p className="max-w-[46ch] text-sm leading-relaxed text-muted"><Tx>{body}</Tx></p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }: { error: Error; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn("flex flex-col items-start gap-3 border border-danger/40 bg-danger-soft/50 px-6 py-8", className)}>
      <AlertTriangle className="size-6 text-danger" strokeWidth={1.75} />
      <div className="heading text-[20px]">This didn&apos;t load</div>
      <p className="max-w-[56ch] text-sm text-ink-2">{error.message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" icon={<RotateCw className="size-4" />} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/**
 * Rendered as a block-level <span> so it is valid HTML anywhere,
 * including inside <p>, <button> or <label> while text is loading.
 */
export function Skeleton({ className }: { className?: string }) {
  return <span className={cn("block animate-pulse bg-panel", className)} aria-hidden />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading">
      <Skeleton className="h-[320px] w-full" />
      <div className="grid gap-8 xl:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <Skeleton className="h-8 w-64" />
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
        <div className="space-y-3">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-20 w-full" />
      ))}
    </div>
  );
}

/** Renders loading, error and data states for a query in one place. */
export function QueryView<T>({
  query,
  children,
  loading,
  notFound,
}: {
  query: QueryState<T>;
  children: (data: NonNullable<T>) => ReactNode;
  loading?: ReactNode;
  notFound?: ReactNode;
}) {
  if (query.loading) return <>{loading ?? <PageSkeleton />}</>;
  if (query.error && query.data === undefined) return <ErrorState error={query.error} onRetry={query.refetch} />;
  if (query.data === null || query.data === undefined)
    return <>{notFound ?? <EmptyState title="Not found" body="This record does not exist in the demo data." />}</>;
  return <>{children(query.data as NonNullable<T>)}</>;
}
