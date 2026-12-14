"use client";

import { useId, useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

/** On phones, folds its content behind a toggle button; from md up the content is always shown. */
export function MobileCollapse({ label, badge, defaultOpen = false, children }: { label: string; badge?: number; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <>
      <button
        type="button"
        className="flex min-h-11 w-full items-center justify-between gap-3 text-sm font-medium text-charcoal md:hidden"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-stone" aria-hidden />
          {label}
          {badge ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-iron px-1.5 text-[0.7rem] text-soft-white">{badge}</span> : null}
        </span>
        <ChevronDown className={cn("h-4 w-4 text-stone transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      <div id={id} className={cn("pt-3 md:block md:pt-0", open ? "block" : "hidden")}>
        {children}
      </div>
    </>
  );
}
