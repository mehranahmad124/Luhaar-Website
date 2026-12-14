"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

/** Uses the device share sheet where available (phones), otherwise copies the link. */
export function ShareButton({ title, path }: { title: string; path: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  const share = async () => {
    const url = new URL(path, window.location.origin).toString();
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url });
      } catch {
        // Dismissed by the visitor: nothing to do.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("failed");
    }
    window.setTimeout(() => setState("idle"), 2500);
  };

  return (
    <button type="button" onClick={share} className="inline-flex min-h-11 items-center gap-2 text-sm text-iron transition-colors hover:text-charcoal">
      {state === "copied" ? <Check className="h-4 w-4 text-bronze-strong" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
      <span className="link-underline">{state === "copied" ? "Link copied" : state === "failed" ? "Could not copy the link" : "Share this piece"}</span>
      <span className="sr-only" aria-live="polite">
        {state === "copied" ? "Link copied to clipboard" : ""}
      </span>
    </button>
  );
}
