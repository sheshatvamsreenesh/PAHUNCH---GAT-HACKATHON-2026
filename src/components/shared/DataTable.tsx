"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/format";

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
  align?: "left" | "right" | "center";
  width?: string;
}

/**
 * Editorial table: small grey headers, a strong rule under the header,
 * hairlines between rows. Scrolls horizontally on narrow screens.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  rowClassName,
  empty,
  minWidth = 720,
  caption,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string | undefined;
  empty?: ReactNode;
  minWidth?: number;
  caption?: string;
}) {
  if (rows.length === 0 && empty) return <>{empty}</>;
  return (
    <div className="scrollbar-thin relative -mx-1 overflow-x-auto px-1">
      <table className="w-full border-collapse text-left" style={{ minWidth }}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b-[1.5px] border-ink">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                style={{ width: c.width }}
                className={cn(
                  "px-3.5 pb-2.5 pt-1 text-[12px] font-semibold text-muted",
                  c.align === "right" && "text-right",
                  c.align === "center" && "text-center",
                  c.headerClassName,
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn(
                "border-b border-line align-middle transition-colors",
                onRowClick && "cursor-pointer hover:bg-panel/60",
                rowClassName?.(row),
              )}
            >
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={cn(
                    "px-3.5 py-4 text-[14px] text-ink",
                    c.align === "right" && "text-right",
                    c.align === "center" && "text-center",
                    c.className,
                  )}
                >
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Two-line cell: bold primary, small muted secondary. */
export function CellStack({ primary, secondary }: { primary: ReactNode; secondary?: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="font-semibold leading-snug text-ink">{primary}</div>
      {secondary && <div className="mt-0.5 text-[12px] leading-snug text-muted">{secondary}</div>}
    </div>
  );
}
