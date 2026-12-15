"use client";

import { useEffect, useState } from "react";
import { Check, Plus } from "lucide-react";
import type { InquiryListItem } from "@/lib/inquiry-list";
import { toggleInquiryItem, useInquiryList } from "@/lib/inquiry-list-store";
import { cn } from "@/lib/utils";

/**
 * Phones and tablets: keeps "Inquire" within thumb reach once the product's own buttons have
 * scrolled away, and steps aside when the inquiry form itself is on screen.
 */
export function MobileInquiryBar({ item, actionsId, formId }: { item: InquiryListItem; actionsId: string; formId: string }) {
  const [show, setShow] = useState(false);
  const added = useInquiryList().some((i) => i.slug === item.slug);

  useEffect(() => {
    const actions = document.getElementById(actionsId);
    const form = document.getElementById(formId);
    if (!actions || !form) return;
    const update = () => {
      const a = actions.getBoundingClientRect();
      const f = form.getBoundingClientRect();
      setShow(a.bottom < 0 && f.top > window.innerHeight * 0.85);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [actionsId, formId]);

  // Lets the back-to-top button move up out of the bar's way.
  useEffect(() => {
    const root = document.documentElement;
    if (show) root.dataset.inquiryBar = "";
    else delete root.dataset.inquiryBar;
    return () => {
      delete root.dataset.inquiryBar;
    };
  }, [show]);

  return (
    <div
      inert={!show}
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 print:hidden border-t border-line bg-parchment/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgb(0_0_0/0.08)] backdrop-blur-[2px] transition-transform duration-300 lg:hidden",
        show ? "translate-y-0" : "translate-y-full",
      )}
    >
      <div className="mx-auto flex max-w-xl items-center gap-3">
        <p className="min-w-0 flex-1 truncate font-serif text-lg text-charcoal">{item.name}</p>
        <button
          type="button"
          aria-pressed={added}
          aria-label={added ? `Remove ${item.name} from inquiry list` : `Add ${item.name} to inquiry list`}
          onClick={() => toggleInquiryItem(item)}
          className={cn(
            "grid h-11 w-11 shrink-0 place-items-center rounded-full border transition-colors",
            added ? "border-bronze-strong bg-bronze-strong text-soft-white" : "border-iron/60 text-charcoal",
          )}
        >
          {added ? <Check className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
        </button>
        <a href={`#${formId}`} className="btn-primary shrink-0">
          Inquire
        </a>
      </div>
    </div>
  );
}
