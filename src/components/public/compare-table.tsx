"use client";

import { useState } from "react";

/**
 * Wraps the server-rendered comparison table and adds a "Show differences only" switch, which
 * hides rows marked data-same (every piece has the same value).
 */
export function CompareTable({ children, canFilter }: { children: React.ReactNode; canFilter: boolean }) {
  const [diffOnly, setDiffOnly] = useState(false);
  return (
    <div data-diff-only={diffOnly || undefined} className="[&[data-diff-only]_tr[data-same]]:hidden">
      {canFilter && (
        <label className="mb-4 inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm text-iron">
          <input type="checkbox" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} className="h-5 w-5 accent-[var(--color-iron)]" />
          Show differences only
        </label>
      )}
      {children}
    </div>
  );
}
