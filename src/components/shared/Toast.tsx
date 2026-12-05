"use client";

import { CheckCircle2, AlertTriangle, X } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { cn } from "@/lib/format";

interface ToastInput {
  title: string;
  body?: string;
  tone?: "success" | "error";
  /** Marks the toast as a prototype-only action: nothing left this browser tab. */
  demo?: boolean;
}

interface ToastItem extends ToastInput {
  id: number;
}

const ToastContext = createContext<{ show: (t: ToastInput) => void }>({ show: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const dismiss = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const show = useCallback(
    (t: ToastInput) => {
      const id = Date.now() + Math.random();
      setItems((xs) => [...xs.slice(-2), { ...t, id }]);
      setTimeout(() => dismiss(id), 5200);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-20 right-4 z-[60] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2 lg:bottom-6">
        {items.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex animate-toast-in items-start gap-3 border bg-ink p-4 text-white shadow-[0_10px_30px_-12px_rgba(23,23,23,0.5)]",
              t.tone === "error" ? "border-danger" : "border-ink",
            )}
          >
            {t.tone === "error" ? (
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-teal" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{t.title}</div>
              {t.body && <div className="mt-0.5 text-[13px] text-white/75">{t.body}</div>}
              {t.demo && <div className="mt-1.5 text-[11px] font-medium text-amber">Saved to the database. No SMS or call is sent yet.</div>}
            </div>
            <button type="button" onClick={() => dismiss(t.id)} className="text-white/60 hover:text-white" aria-label="Dismiss">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
