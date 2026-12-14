"use client";

import { useState, useTransition } from "react";
import { Loader2, Replace } from "lucide-react";
import { replaceSiteText, type ReplaceSummary } from "@/lib/admin/actions/replace-text";
import { toast } from "@/components/admin/toast";

/** Site-wide find & replace for public content (e.g. renaming the business). Preview first, then apply. */
export function ReplaceSiteText() {
  const [find, setFind] = useState("");
  const [replace, setReplace] = useState("");
  const [preview, setPreview] = useState<(ReplaceSummary & { find: string; replace: string }) | null>(null);
  const [pending, start] = useTransition();

  const run = (apply: boolean) =>
    start(async () => {
      const r = await replaceSiteText({ find, replace, apply });
      if (!r.ok || !r.data) {
        toast.error(r.ok ? "Something went wrong" : r.error);
        return;
      }
      if (apply) {
        toast.success(r.message ?? "Done");
        setPreview(null);
      } else {
        setPreview({ ...r.data, find, replace });
      }
    });

  const previewMatches = preview && preview.find === find && preview.replace === replace;

  return (
    <section className="admin-card space-y-3 p-4" aria-labelledby="replace-text-h">
      <div>
        <h2 id="replace-text-h" className="font-semibold">
          Find and replace across the website
        </h2>
        <p className="text-sm text-admin-muted">
          Changes text in settings, pages, the homepage, collections, products, menus and image descriptions. Matching is exact and case-sensitive. Links, addresses and inquiries are not changed.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="rt-find" className="admin-label">
            Find
          </label>
          <input id="rt-find" className="admin-input" value={find} onChange={(e) => setFind(e.target.value)} maxLength={200} />
        </div>
        <div>
          <label htmlFor="rt-replace" className="admin-label">
            Replace with
          </label>
          <input id="rt-replace" className="admin-input" value={replace} onChange={(e) => setReplace(e.target.value)} maxLength={200} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="admin-btn-secondary" disabled={pending || find.trim().length < 3} onClick={() => run(false)}>
          {pending && !previewMatches ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} Preview changes
        </button>
        {previewMatches && preview.occurrences > 0 && (
          <button type="button" className="admin-btn-primary" disabled={pending} onClick={() => run(true)}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Replace className="h-4 w-4" aria-hidden />} Replace {preview.occurrences} occurrence{preview.occurrences === 1 ? "" : "s"}
          </button>
        )}
      </div>
      {previewMatches && (
        <div aria-live="polite" className="text-sm">
          {preview.occurrences === 0 ? (
            <p className="text-admin-muted">No matches found.</p>
          ) : (
            <>
              <p>
                Found <strong>{preview.occurrences}</strong> occurrence{preview.occurrences === 1 ? "" : "s"} in <strong>{preview.rows}</strong> item{preview.rows === 1 ? "" : "s"}:
              </p>
              <ul className="mt-1 list-inside list-disc text-admin-muted">
                {preview.byArea.map((a) => (
                  <li key={a.area}>
                    {a.area}: {a.occurrences} in {a.rows} item{a.rows === 1 ? "" : "s"}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  );
}
