"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/format";

/**
 * Modal and side drawer built on the native <dialog> element:
 * focus is trapped, Escape closes, and content sits in the top layer.
 */
function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handle = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    el.addEventListener("cancel", handle);
    return () => el.removeEventListener("cancel", handle);
  }, [onClose]);
  return ref;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const ref = useDialog(open, onClose);
  return (
    <dialog
      ref={ref}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cn(
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] border border-line bg-canvas p-0 text-ink backdrop:bg-black/55 open:animate-fade-in",
        size === "sm" && "max-w-md",
        size === "md" && "max-w-xl",
        size === "lg" && "max-w-3xl",
      )}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
          <header className="flex items-start justify-between gap-6 border-b border-line px-6 pb-4 pt-6">
            <div>
              <h2 className="heading text-[24px]">{title}</h2>
              {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
            </div>
            <button type="button" onClick={onClose} className="-mr-2 -mt-1 inline-flex size-9 items-center justify-center hover:bg-panel" aria-label="Close">
              <X className="size-5" />
            </button>
          </header>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
          {footer && <footer className="flex flex-wrap justify-end gap-3 border-t border-line bg-rail px-6 py-4">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  kicker,
  children,
  footer,
  width = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  kicker?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  const ref = useDialog(open, onClose);
  return (
    <dialog
      ref={ref}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cn(
        "fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full border-l border-line bg-canvas p-0 text-ink backdrop:bg-black/45 open:animate-drawer-in",
        width,
      )}
    >
      {open && (
        <div className="flex h-full flex-col">
          <header className="flex items-start justify-between gap-6 border-b border-line px-6 pb-4 pt-6">
            <div className="min-w-0">
              {kicker && <div className="mb-1 text-[13px] text-muted">{kicker}</div>}
              <h2 className="heading text-[26px]">{title}</h2>
            </div>
            <button type="button" onClick={onClose} className="-mr-2 inline-flex size-9 shrink-0 items-center justify-center hover:bg-panel" aria-label="Close">
              <X className="size-5" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
          {footer && <footer className="flex flex-wrap justify-end gap-3 border-t border-line bg-rail px-6 py-4">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
