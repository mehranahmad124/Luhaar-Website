"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Loader2, SlidersHorizontal } from "lucide-react";
import { saveColorTheme } from "@/lib/admin/actions/settings";
import { matchingPreset, THEME_PRESETS, type ThemePreset } from "@/lib/theme";
import type { BrandingSettings } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toast } from "@/components/admin/toast";

/** A miniature of the storefront in a theme's colours and heading font. */
function ThemePreview({ t }: { t: ThemePreset }) {
  const c = t.colors;
  const font = t.heading_font === "cinzel" ? "var(--font-cinzel), serif" : "var(--font-cormorant), serif";
  return (
    <div className="overflow-hidden rounded-xl border" style={{ background: c.parchment, borderColor: c.sandstone }} aria-hidden>
      <div className="flex items-center justify-between px-3 py-2" style={{ background: c.white, borderBottom: `1px solid ${c.sandstone}` }}>
        <span className="text-[13px] font-semibold" style={{ fontFamily: font, color: c.charcoal }}>
          Craftvik
        </span>
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className="block h-1 w-5 rounded-full" style={{ background: c.sandstone }} />
          ))}
        </span>
      </div>
      <div className="px-3 py-4">
        <span className="inline-block rounded-full px-2 py-0.5 text-[8px] font-semibold tracking-[0.16em] uppercase" style={{ background: c.sandstone, color: c.iron }}>
          Hand-forged
        </span>
        <p className="mt-2 text-[17px] leading-tight font-medium" style={{ fontFamily: font, color: c.charcoal }}>
          Tradition Forged in Iron
        </p>
        <p className="mt-1 text-[10px]" style={{ color: c.iron }}>
          Authentic pieces, shaped at the anvil.
        </p>
        <span className="mt-3 inline-block rounded px-3 py-1.5 text-[10px] font-medium" style={{ background: c.iron, color: c.white }}>
          Explore Collections
        </span>
      </div>
      <div className="flex h-5" title="Theme colours">
        {(["charcoal", "iron", "bronze", "sandstone", "parchment", "white"] as const).map((k) => (
          <span key={k} className="flex-1" style={{ background: c[k] }} />
        ))}
      </div>
    </div>
  );
}

/** Admin → Color theme: ready-made colour themes, with the live one marked. */
export function ThemeGallery({ branding, canWrite }: { branding: BrandingSettings; canWrite: boolean }) {
  const live = matchingPreset(branding.colors);
  const savedLiveId = live && live.heading_font === branding.heading_font ? live.id : null;
  // Updated straight away after applying, before the page reloads its data.
  const [applied, setApplied] = useState<string | null>(null);
  const liveId = applied ?? savedLiveId;
  const [selected, setSelected] = useState<string>(savedLiveId ?? THEME_PRESETS[0]!.id);
  const [pending, start] = useTransition();
  const router = useRouter();
  const chosen = THEME_PRESETS.find((t) => t.id === selected)!;

  const apply = () =>
    start(async () => {
      const r = await saveColorTheme(selected);
      toast.result(r);
      if (r.ok) {
        setApplied(selected);
        router.refresh();
      }
    });

  return (
    <div>
      {!liveId && (
        <p className="mb-5 flex items-center gap-2 rounded-lg border border-admin-border bg-admin-panel px-4 py-3 text-sm text-admin-muted">
          <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden />
          Your website uses custom colours set in Website Settings → Branding. Applying a theme below replaces them.
        </p>
      )}
      <div role="radiogroup" aria-label="Website colour theme" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {THEME_PRESETS.map((t) => {
          const active = selected === t.id;
          const isLive = liveId === t.id;
          return (
            <label
              key={t.id}
              className={cn(
                "relative flex cursor-pointer flex-col gap-3 rounded-2xl border bg-admin-panel p-4 transition-all duration-200",
                active ? "border-admin-brand shadow-lg ring-2 ring-admin-brand/80" : "border-admin-border hover:-translate-y-0.5 hover:shadow-md",
              )}
            >
              <input type="radio" className="sr-only" name="color-theme" value={t.id} checked={active} disabled={!canWrite} onChange={() => setSelected(t.id)} />
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-serif text-[15px] font-semibold">
                    {t.name.replace(" (default)", "")}
                    {t.id === "forge" && <span className="rounded-full bg-admin-hover px-2 py-0.5 font-sans text-[0.62rem] font-semibold tracking-wide text-admin-muted uppercase">Craftvik default</span>}
                    {isLive && <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-sans text-[0.62rem] font-semibold tracking-wide text-emerald-800 uppercase dark:bg-emerald-950 dark:text-emerald-300">Currently live</span>}
                  </p>
                  <p className="mt-0.5 text-xs text-admin-muted">{t.description}</p>
                </div>
                <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border", active ? "border-admin-brand bg-admin-brand text-admin-panel" : "border-admin-border")} aria-hidden>
                  {active && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
              </div>
              <ThemePreview t={t} />
            </label>
          );
        })}
      </div>

      {canWrite && (
        <div className="sticky bottom-0 z-30 mt-10 rounded-t-xl border border-b-0 border-admin-border bg-admin-panel/95 shadow-[0_-8px_24px_rgb(0_0_0/0.06)] backdrop-blur">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3">
            <p className="flex-1 text-sm">
              {selected === liveId ? (
                <span className="text-admin-muted">
                  <Check className="mr-1 inline h-4 w-4 text-emerald-600" aria-hidden />
                  &ldquo;{chosen.name.replace(" (default)", "")}&rdquo; is live
                </span>
              ) : (
                <span className="font-medium text-admin-brand">Selected: {chosen.name.replace(" (default)", "")} — not live yet</span>
              )}
            </p>
            <Link href="/admin/settings" className="admin-btn-ghost">
              <SlidersHorizontal className="h-4 w-4" aria-hidden /> Fine-tune colours
            </Link>
            <button type="button" className="admin-btn-primary" disabled={pending || selected === liveId} onClick={apply}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Apply theme
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
