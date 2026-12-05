"use client";

import type { ReactNode } from "react";
import { useT } from "@/lib/i18n";

/** Translates plain-text content by its English source; other nodes pass through unchanged. */
export function Tx({ children }: { children?: ReactNode }) {
  const { tr } = useT();
  return <>{typeof children === "string" ? tr(children) : children}</>;
}
