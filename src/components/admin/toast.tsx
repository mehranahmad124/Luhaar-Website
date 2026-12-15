"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";

type ToastKind = "success" | "error" | "info";
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

let counter = 0;
const listeners = new Set<(t: ToastItem) => void>();

function emit(kind: ToastKind, message: string) {
  const item = { id: ++counter, kind, message };
  for (const l of listeners) l(item);
}

/** Minimal, dependency-free toast notifications for the admin portal. */
export const toast = {
  success: (m: string) => emit("success", m),
  error: (m: string) => emit("error", m),
  info: (m: string) => emit("info", m),
  /** Convenience for ActionResult objects. */
  result: (r: { ok: boolean; message?: string; error?: string }, fallback = "Saved") => (r.ok ? emit("success", r.message ?? fallback) : emit("error", r.error ?? "Something went wrong")),
};

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    const add = (t: ToastItem) => {
      setItems((list) => [...list.slice(-3), t]);
      setTimeout(() => setItems((list) => list.filter((x) => x.id !== t.id)), t.kind === "error" ? 8000 : 4000);
    };
    listeners.add(add);
    return () => void listeners.delete(add);
  }, []);

  return (
    <div aria-live="polite" aria-atomic="false" className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
      {items.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          className="pointer-events-auto flex items-start gap-3 rounded-lg border border-admin-border bg-admin-panel px-4 py-3 text-sm text-admin-text shadow-lg"
        >
          {t.kind === "success" && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />}
          {t.kind === "error" && <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden />}
          {t.kind === "info" && <Info className="mt-0.5 h-4 w-4 shrink-0 text-admin-brand" aria-hidden />}
          <p className="flex-1">{t.message}</p>
          <button type="button" aria-label="Dismiss" className="text-admin-muted hover:text-admin-text" onClick={() => setItems((l) => l.filter((x) => x.id !== t.id))}>
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
