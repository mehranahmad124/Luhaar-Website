"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** ← and → open the previous and next piece, unless the visitor is typing or the image viewer is open. */
export function PagerKeys({ previousHref, nextHref }: { previousHref: string | null; nextHref: string | null }) {
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable], [role=slider], [role=listbox]")) return;
      if (document.querySelector("dialog[open]")) return;
      const href = e.key === "ArrowLeft" ? previousHref : e.key === "ArrowRight" ? nextHref : null;
      if (!href) return;
      e.preventDefault();
      router.push(href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previousHref, nextHref, router]);

  return null;
}
