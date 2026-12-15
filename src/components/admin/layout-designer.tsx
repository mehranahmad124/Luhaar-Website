"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, ImageIcon, Loader2, RotateCcw } from "lucide-react";
import { saveHomepageDesigns } from "@/lib/admin/actions/settings";
import { DESIGN_GROUPS, designFor, type DesignGroupKey, type HomepageDesigns } from "@/lib/homepage-designs";
import { cn } from "@/lib/utils";
import { useUnsavedChanges } from "@/components/admin/client-ui";
import { DesignSketch } from "@/components/admin/design-sketches";
import { toast } from "@/components/admin/toast";

const resolve = (d: HomepageDesigns) => Object.fromEntries(DESIGN_GROUPS.map((g) => [g.key, designFor(d, g.key)])) as Record<DesignGroupKey, string>;

/** Admin → Layout: a gallery of designs for every homepage section. */
export function LayoutDesigner({ initial, canWrite }: { initial: HomepageDesigns; canWrite: boolean }) {
  const [saved, setSaved] = useState(() => resolve(initial));
  const [value, setValue] = useState(saved);
  const [pending, start] = useTransition();
  const router = useRouter();
  const changed = DESIGN_GROUPS.filter((g) => value[g.key] !== saved[g.key]).length;
  const allDefault = DESIGN_GROUPS.every((g) => value[g.key] === g.designs[0]!.id);
  useUnsavedChanges(changed > 0 && !pending);

  const save = () =>
    start(async () => {
      const r = await saveHomepageDesigns(value);
      toast.result(r);
      if (r.ok) {
        setSaved(value);
        router.refresh();
      }
    });

  return (
    <div>
      <nav aria-label="Sections" className="mb-8 flex flex-wrap gap-2">
        {DESIGN_GROUPS.map((g) => (
          <a key={g.key} href={`#design-${g.key}`} className="rounded-full border border-admin-border bg-admin-panel px-3 py-1 text-xs font-medium text-admin-muted transition-colors hover:border-admin-accent hover:text-admin-text">
            {g.title}
          </a>
        ))}
      </nav>

      <div className="space-y-12">
        {DESIGN_GROUPS.map((g) => (
          <section key={g.key} id={`design-${g.key}`} aria-labelledby={`design-${g.key}-title`} className="scroll-mt-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id={`design-${g.key}-title`} className="font-serif text-2xl font-semibold tracking-tight">
                  {g.title}
                </h2>
                <p className="mt-1 text-sm text-admin-muted">{g.description}</p>
              </div>
              <p className="text-xs text-admin-muted">
                {g.designs.length} designs · Selected: <span className="font-medium text-admin-text">{g.designs.find((d) => d.id === value[g.key])?.name}</span>
              </p>
            </div>
            <div role="radiogroup" aria-labelledby={`design-${g.key}-title`} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {g.designs.map((d, i) => {
                const active = value[g.key] === d.id;
                return (
                  <label
                    key={d.id}
                    className={cn(
                      "group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-admin-panel transition-all duration-200",
                      active ? "border-amber-600 shadow-lg ring-2 ring-amber-600/80" : "border-admin-border hover:-translate-y-0.5 hover:shadow-md",
                      !canWrite && "cursor-default",
                    )}
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      name={`design-${g.key}`}
                      value={d.id}
                      checked={active}
                      disabled={!canWrite}
                      onChange={() => setValue((v) => ({ ...v, [g.key]: d.id }))}
                    />
                    <div className="relative p-3 pb-0">
                      <DesignSketch group={g.key} id={d.id} />
                      <span
                        className={cn(
                          "absolute top-5 right-5 grid h-5 w-5 place-items-center rounded-full border transition-colors",
                          active ? "border-amber-600 bg-amber-600 text-white" : "border-admin-border bg-white/90",
                        )}
                        aria-hidden
                      >
                        {active && <Check className="h-3 w-3" strokeWidth={3} />}
                      </span>
                      {i === 0 && <span className="absolute top-5 left-5 rounded-full bg-white/90 px-2 py-0.5 text-[0.62rem] font-semibold tracking-wide text-stone-700 uppercase shadow-sm">Craftvik original</span>}
                    </div>
                    <div className="flex flex-1 flex-col gap-0.5 px-4 py-3">
                      <span className="font-serif text-[15px] font-semibold">{d.name}</span>
                      <span className="text-xs leading-relaxed text-admin-muted">{d.description}</span>
                    </div>
                    <div className="flex items-start gap-1.5 border-t border-admin-border px-4 py-2.5 text-[11px] leading-relaxed text-admin-muted">
                      <ImageIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                      <span>{d.photo}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {canWrite && (
        <div className="sticky bottom-0 z-30 mt-10 rounded-t-xl border border-b-0 border-admin-border bg-admin-panel/95 shadow-[0_-8px_24px_rgb(0_0_0/0.06)] backdrop-blur">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3">
            <p className="flex-1 text-sm">
              {changed > 0 ? (
                <span className="font-medium text-amber-700 dark:text-amber-400">
                  {changed} {changed === 1 ? "section" : "sections"} changed — not live yet
                </span>
              ) : (
                <span className="text-admin-muted">
                  <Check className="mr-1 inline h-4 w-4 text-emerald-600" aria-hidden />
                  Layout saved and live
                </span>
              )}
            </p>
            <a href="/" target="_blank" rel="noopener" className="admin-btn-ghost">
              <ExternalLink className="h-4 w-4" aria-hidden /> View homepage
            </a>
            <button type="button" className="admin-btn-ghost" disabled={allDefault} onClick={() => setValue(resolve({}))}>
              <RotateCcw className="h-4 w-4" aria-hidden /> Craftvik default
            </button>
            <button type="button" className="admin-btn-secondary" disabled={changed === 0 || pending} onClick={() => setValue(saved)}>
              Discard
            </button>
            <button type="button" className="admin-btn-primary" disabled={changed === 0 || pending} onClick={save}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Save layout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
