"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copies a product reference so buyers can paste it into an email or order. */
export function CopyReference({ reference }: { reference: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const shown = e.currentTarget.previousElementSibling;
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: select the reference on screen so it can be copied by hand.
      if (!shown) return;
      const range = document.createRange();
      range.selectNodeContents(shown);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Reference copied" : `Copy reference ${reference}`}
      title={copied ? "Copied" : "Copy reference"}
      className="ml-1 inline-grid h-8 w-8 place-items-center align-middle text-stone transition-colors hover:text-charcoal print:hidden"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-bronze-strong" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      <span className="sr-only" aria-live="polite">
        {copied ? "Reference copied to clipboard" : ""}
      </span>
    </button>
  );
}
