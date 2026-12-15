"use client";

import { useState } from "react";
import { Check, LayoutTemplate } from "lucide-react";
import { HOMEPAGE_SECTION_LABELS, type HomepageSectionType } from "@/lib/types";
import { LAYOUT_TEMPLATES, SECTION_DESCRIPTIONS, type LayoutTemplate as Template } from "@/lib/homepage-layouts";
import { cn } from "@/lib/utils";

/* Wireframe colours: fixed (not the admin theme), so the sketches look like a page in both admin modes. */
const PAPER = "#F5F1E8";
const INK = "#3F3D38";
const MUTED = "#C9BFAE";
const SOFT = "#E4DCCD";
const DARK = "#2B2B28";

function Bars({ widths, color = MUTED, h = 3 }: { widths: string[]; color?: string; h?: number }) {
  return (
    <span className="flex flex-col gap-[3px]">
      {widths.map((w, i) => (
        <span key={i} className="block rounded-full" style={{ width: w, height: h, background: color }} />
      ))}
    </span>
  );
}

/** A small drawing of one homepage section, roughly as it looks on the site. */
export function SectionSketch({ type, className }: { type: HomepageSectionType; className?: string }) {
  const base = "block w-full overflow-hidden";
  switch (type) {
    case "hero":
      return (
        <span className={cn(base, "relative h-14 rounded-sm", className)} style={{ background: `linear-gradient(135deg, #8C7A62, ${DARK})` }}>
          <span className="absolute bottom-2 left-2 flex flex-col gap-1">
            <Bars widths={["44px", "30px"]} color="#F5F1E8" h={4} />
            <span className="flex gap-1">
              <span className="block h-[6px] w-4 rounded-[1px]" style={{ background: PAPER }} />
              <span className="block h-[6px] w-4 rounded-[1px] border" style={{ borderColor: PAPER }} />
            </span>
          </span>
        </span>
      );
    case "collections":
      return (
        <span className={cn(base, "flex flex-col gap-1 py-1", className)}>
          <Bars widths={["34px"]} color={INK} />
          <span className="grid grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="block aspect-[4/5] rounded-[2px]" style={{ background: i % 2 ? "#B8A88E" : "#A39276" }} />
            ))}
          </span>
        </span>
      );
    case "introduction":
      return (
        <span className={cn(base, "grid grid-cols-2 items-center gap-2 rounded-sm px-1.5 py-1.5", className)} style={{ background: "#FCFAF6" }}>
          <span className="flex flex-col gap-1">
            <Bars widths={["80%"]} color={INK} h={4} />
            <Bars widths={["100%", "90%", "70%"]} />
          </span>
          <span className="block h-8 rounded-[2px]" style={{ background: "#A39276" }} />
        </span>
      );
    case "featured_products":
    case "new_arrivals":
      return (
        <span className={cn(base, "flex flex-col gap-1 py-1", className)}>
          <span className="flex items-center justify-between">
            <Bars widths={["38px"]} color={INK} />
            {type === "new_arrivals" && <span className="rounded-[2px] px-1 text-[6px] leading-[9px] font-bold text-white" style={{ background: "#94734D" }}>NEW</span>}
          </span>
          <span className="grid grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="flex flex-col gap-[3px]">
                <span className="block aspect-square rounded-[2px]" style={{ background: SOFT }} />
                <Bars widths={["90%", "60%"]} h={2} />
              </span>
            ))}
          </span>
        </span>
      );
    case "craftsmanship":
      return (
        <span className={cn(base, "flex flex-col gap-1.5 rounded-sm px-1.5 py-1.5", className)} style={{ background: "#353733" }}>
          <Bars widths={["40px"]} color="#FCFAF6" />
          <span className="grid grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="flex flex-col gap-[3px]">
                <span className="block h-4 rounded-[2px]" style={{ background: "#5A5A52" }} />
                <Bars widths={["80%"]} color="#DDD3C1" h={2} />
              </span>
            ))}
          </span>
        </span>
      );
    case "custom_forging":
      return (
        <span className={cn(base, "flex flex-col gap-1 rounded-sm border px-2 py-1.5", className)} style={{ borderColor: MUTED, background: "#FCFAF6" }}>
          <Bars widths={["55%"]} color={INK} h={4} />
          <Bars widths={["85%", "65%"]} />
          <span className="flex gap-1">
            <span className="block h-[6px] w-5 rounded-[1px]" style={{ background: INK }} />
            <span className="block h-[6px] w-5 rounded-[1px] border" style={{ borderColor: INK }} />
          </span>
        </span>
      );
    case "highlights":
      return (
        <span className={cn(base, "grid grid-cols-4 gap-1 rounded-sm px-1 py-1.5", className)} style={{ background: "#FCFAF6" }}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="flex items-center gap-1">
              <span className="block h-2.5 w-2.5 shrink-0 rounded-full border" style={{ borderColor: "#94734D" }} />
              <Bars widths={["100%", "70%"]} h={2} />
            </span>
          ))}
        </span>
      );
    case "testimonials":
      return (
        <span className={cn(base, "flex flex-col gap-1 py-1", className)}>
          <Bars widths={["40px"]} color={INK} />
          <span className="grid grid-cols-3 gap-1">
            {[0, 1, 2].map((i) => (
              <span key={i} className="flex flex-col gap-[3px] rounded-[2px] border p-1" style={{ borderColor: MUTED, background: PAPER }}>
                <span className="text-[8px] leading-[7px] font-bold" style={{ color: "#94734D" }}>
                  &ldquo;
                </span>
                <Bars widths={["100%", "80%"]} h={2} />
              </span>
            ))}
          </span>
        </span>
      );
    case "cta_banner":
      return (
        <span className={cn(base, "flex flex-col items-center gap-1 rounded-sm py-2", className)} style={{ background: DARK }}>
          <Bars widths={["50px"]} color="#FCFAF6" h={4} />
          <span className="block h-[6px] w-7 rounded-[1px]" style={{ background: PAPER }} />
        </span>
      );
  }
}

/** A miniature homepage: the template's sections stacked as on the site. */
function PageSketch({ template, missing }: { template: Template; missing: HomepageSectionType[] }) {
  return (
    <span className="block rounded-md border border-admin-border p-1.5 shadow-sm" style={{ background: PAPER }} aria-hidden>
      {/* Browser bar */}
      <span className="mb-1.5 flex items-center gap-[3px]">
        {["#E06B5F", "#E7B84F", "#6DBE6A"].map((c) => (
          <span key={c} className="block h-1.5 w-1.5 rounded-full" style={{ background: c }} />
        ))}
        <span className="ml-1 block h-1.5 flex-1 rounded-full" style={{ background: SOFT }} />
      </span>
      <span className="flex flex-col gap-1.5">
        {template.sections.map((type) => (
          <SectionSketch key={type} type={type} className={missing.includes(type) ? "opacity-30 grayscale" : undefined} />
        ))}
      </span>
    </span>
  );
}

/**
 * Template gallery: each layout as a card with a picture of the page. Choosing one opens its
 * details (every section, what it shows) with a button to apply it.
 */
export function LayoutPicker({ current, missing, disabled, onApply }: { current: Template | undefined; missing: HomepageSectionType[]; disabled?: boolean; onApply: (t: Template) => void }) {
  const [selectedId, setSelectedId] = useState<string>(current?.id ?? LAYOUT_TEMPLATES[0]!.id);
  const selected = LAYOUT_TEMPLATES.find((t) => t.id === selectedId) ?? LAYOUT_TEMPLATES[0]!;
  const isCurrent = current?.id === selected.id;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-3 2xl:grid-cols-5" aria-label="Layout templates">
        {LAYOUT_TEMPLATES.map((t) => {
          const active = current?.id === t.id;
          const chosen = selected.id === t.id;
          return (
            <li key={t.id}>
              <button
                type="button"
                aria-pressed={chosen}
                aria-label={`${t.name}${active ? " (current layout)" : ""}: show details`}
                onClick={() => setSelectedId(t.id)}
                className={cn(
                  "group flex h-full w-full flex-col gap-2 rounded-lg border-2 p-2 text-left transition-colors hover:border-admin-accent/60",
                  chosen ? "border-admin-accent bg-admin-hover" : "border-admin-border",
                )}
              >
                <PageSketch template={t} missing={missing} />
                <span className="flex items-center gap-1.5 px-0.5 text-sm font-medium">
                  <span className="min-w-0 flex-1 truncate">{t.name}</span>
                  {active && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[0.65rem] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      <Check className="h-3 w-3" aria-hidden /> Current
                    </span>
                  )}
                </span>
                <span className="px-0.5 text-xs text-admin-muted">{t.sections.length} sections</span>
              </button>
            </li>
          );
        })}
      </ul>

      <section aria-label={`${selected.name} details`} className="flex flex-col rounded-lg border border-admin-border p-4">
        <p className="flex items-center gap-2 text-base font-semibold">
          <LayoutTemplate className="h-4 w-4 text-admin-muted" aria-hidden />
          {selected.name}
        </p>
        <p className="mt-1 text-sm text-admin-muted">{selected.description}</p>
        <p className="mt-2 text-xs">
          <span className="font-semibold">Best for:</span> {selected.bestFor}
        </p>
        <ol className="mt-3 space-y-2 overflow-y-auto xl:max-h-[26rem]">
          {selected.sections.map((type, i) => {
            const absent = missing.includes(type);
            return (
              <li key={type} className={cn("grid grid-cols-[4.5rem_1fr] items-center gap-3", absent && "opacity-50")}>
                <SectionSketch type={type} className="rounded-sm" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">
                    {i + 1}. {HOMEPAGE_SECTION_LABELS[type]}
                  </span>
                  <span className="block text-xs text-admin-muted">{absent ? "Needs the database update first; skipped for now." : SECTION_DESCRIPTIONS[type]}</span>
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-xs text-admin-muted">Your text and images are kept. Sections not in this layout are hidden, not deleted.</p>
        <button type="button" className="admin-btn-primary mt-3 justify-center" disabled={disabled || isCurrent} onClick={() => onApply(selected)}>
          {isCurrent ? (
            <>
              <Check className="h-4 w-4" aria-hidden /> This is your current layout
            </>
          ) : (
            `Apply ${selected.name.replace(" (default)", "")} layout`
          )}
        </button>
      </section>
    </div>
  );
}
