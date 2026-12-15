"use client";

import { Printer } from "lucide-react";

/** Opens the browser's print dialog, where visitors can also save the spec sheet as a PDF. */
export function PrintButton({ label = "Print spec sheet" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex min-h-11 items-center gap-2 text-sm text-iron transition-colors hover:text-charcoal">
      <Printer className="h-4 w-4" aria-hidden />
      <span className="link-underline">{label}</span>
    </button>
  );
}
