"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, History, Info, LayoutTemplate, Loader2, Monitor, PanelsTopLeft, Plus, Rocket, Smartphone, X } from "lucide-react";
import { publishHomepage, saveHomepageDraft } from "@/lib/admin/actions/content";
import type { CategoryOption } from "@/lib/admin/queries";
import { HIGHLIGHT_ICONS, HOMEPAGE_SECTION_LABELS, type CtaLink, type HighlightIcon, type HomepageSection } from "@/lib/types";
import { applyLayoutTemplate, matchingLayoutTemplate, missingSectionTypes, SECTION_DESCRIPTIONS } from "@/lib/homepage-layouts";
import { LayoutPicker, SectionSketch } from "@/components/admin/layout-picker";
import { cn } from "@/lib/utils";
import { Card, Field } from "@/components/admin/ui";
import { SortableList, useUnsavedChanges } from "@/components/admin/client-ui";
import { ImageField, VideoField } from "@/components/admin/media";
import { toast } from "@/components/admin/toast";

type Img = { id: string; path: string; alt_text: string };
type MediaMap = Record<string, Img>;

export function HomepageEditor({
  sections: initial, media: initialMedia, categories, products, canWrite, history,
}: { sections: HomepageSection[]; media: MediaMap; categories: CategoryOption[]; products: { id: string; label: string }[]; canWrite: boolean; history?: React.ReactNode }) {
  const [sections, setSections] = useState(initial);
  const [media, setMedia] = useState(initialMedia);
  const [open, setOpen] = useState<string | null>(initial[0]?.id ?? null);
  const [dirty, setDirty] = useState(false);
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState<"desktop" | "mobile" | null>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const [tab, setTab] = useState<"sections" | "templates" | "history">("sections");
  const [publishing, setPublishing] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  useUnsavedChanges(dirty && !pending);

  const update = (id: string, content: object) => {
    setSections((list) => list.map((s) => (s.id === id ? ({ ...s, content: { ...s.content, ...content } } as HomepageSection) : s)));
    setDirty(true);
  };
  const imageProps = (sectionId: string, key: string, value: string | null) => ({
    value: value ? (media[value] ?? null) : null,
    onChange: (a: Img | null) => {
      if (a) setMedia((m) => ({ ...m, [a.id]: { id: a.id, path: a.path, alt_text: a.alt_text } }));
      update(sectionId, { [key]: a?.id ?? null });
    },
    folder: "homepage",
  });
  const payload = () => sections.map((s) => ({ id: s.id, type: s.type, is_enabled: s.is_enabled, content: s.content }));

  const run = (publish: boolean) =>
    start(async () => {
      const r = publish ? await publishHomepage(payload(), note) : await saveHomepageDraft(payload());
      toast.result(r);
      if (r.ok) {
        setDirty(false);
        setNote("");
        setPublishing(false);
        setPreviewKey((k) => k + 1);
        router.refresh();
      }
    });

  const currentLayout = matchingLayoutTemplate(sections);
  const missing = missingSectionTypes(sections);
  const selected = sections.find((s) => s.id === open) ?? sections[0];
  const shownCount = sections.filter((s) => s.is_enabled).length;
  const setEnabled = (id: string, on: boolean) => {
    setSections((list) => list.map((x) => (x.id === id ? ({ ...x, is_enabled: on } as HomepageSection) : x)));
    setDirty(true);
  };

  return (
    <div className="space-y-5">
      {/* Status bar: what is live, whether there are unsaved changes, and the main actions. */}
      <div className="sticky top-0 z-20 -mx-1 rounded-lg border border-admin-border bg-admin-panel/95 px-4 py-3 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <dl className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-1 text-sm">
            <div className="flex items-center gap-2">
              <dt className="text-admin-muted">Layout</dt>
              <dd className="font-medium">{currentLayout ? currentLayout.name.replace(" (default)", "") : "Custom"}</dd>
            </div>
            <div className="flex items-center gap-2">
              <dt className="text-admin-muted">Sections</dt>
              <dd className="font-medium">
                {shownCount} shown · {sections.length - shownCount} hidden
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <dt className="sr-only">Status</dt>
              <dd>
                {dirty ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden /> Unsaved changes
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden /> All changes saved
                  </span>
                )}
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="admin-btn-ghost" onClick={() => setPreview("desktop")}>
              <Eye className="h-4 w-4" aria-hidden /> Preview
            </button>
            {canWrite && (
              <>
                <button type="button" className="admin-btn-secondary" disabled={pending || !dirty} onClick={() => run(false)}>
                  Save draft
                </button>
                <button type="button" className="admin-btn-primary" disabled={pending} onClick={() => setPublishing(true)}>
                  {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  <Rocket className="h-4 w-4" aria-hidden /> Publish
                </button>
              </>
            )}
          </div>
        </div>
        {publishing && canWrite && (
          <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-admin-border pt-3">
            <div className="min-w-56 flex-1">
              <label htmlFor="hp-note" className="admin-label">
                Note for this version (optional)
              </label>
              <input id="hp-note" className="admin-input" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="e.g. New winter hero image" autoFocus />
            </div>
            <button type="button" className="admin-btn-primary" disabled={pending} onClick={() => run(true)}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Publish to website
            </button>
            <button type="button" className="admin-btn-ghost" onClick={() => setPublishing(false)}>
              Cancel
            </button>
          </div>
        )}
      </div>

      {missing.length > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>
            <span className="font-medium">{missing.length} new section types are available.</span> Run{" "}
            <code className="rounded bg-amber-100 px-1 font-mono text-xs dark:bg-amber-900">20261216000100_more_homepage_sections.sql</code> in the Supabase SQL Editor to add{" "}
            {missing.map((t) => HOMEPAGE_SECTION_LABELS[t]).join(", ")}.
          </p>
        </div>
      )}

      {/* Tabs */}
      <div role="tablist" aria-label="Homepage editor" className="flex gap-1 border-b border-admin-border">
        {(
          [
            ["sections", "Sections", PanelsTopLeft],
            ["templates", "Page templates", LayoutTemplate],
            ["history", "Version history", History],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn(
              "-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm transition-colors",
              tab === key ? "border-admin-accent font-semibold text-admin-text" : "border-transparent text-admin-muted hover:text-admin-text",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden /> {label}
          </button>
        ))}
      </div>

      {tab === "sections" && (
        <div role="tabpanel" aria-label="Sections" className="grid items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <fieldset disabled={!canWrite} className="min-w-0 lg:sticky lg:top-24">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-xs font-semibold tracking-wide text-admin-muted uppercase">Page sections</p>
              <p className="text-xs text-admin-muted">Drag to reorder</p>
            </div>
            <SortableList
              label="Homepage sections"
              items={sections}
              getKey={(s) => s.id}
              onChange={(next) => {
                setSections(next);
                setDirty(true);
              }}
              render={(s) => (
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setOpen(s.id)}
                    aria-current={selected?.id === s.id ? "true" : undefined}
                    className={cn("flex min-w-0 flex-1 items-center gap-2.5 rounded px-1 py-0.5 text-left", selected?.id === s.id && "font-semibold")}
                  >
                    <MiniSketch type={s.type} size="sm" className={cn(!s.is_enabled && "opacity-35 grayscale")} />
                    <span className={cn("min-w-0 truncate text-sm", !s.is_enabled && "text-admin-muted")}>{HOMEPAGE_SECTION_LABELS[s.type]}</span>
                    {selected?.id === s.id && <span className="ml-auto h-5 w-1 shrink-0 rounded-full bg-admin-accent" aria-hidden />}
                  </button>
                  <Switch checked={s.is_enabled} onChange={(on) => setEnabled(s.id, on)} label={`Show ${HOMEPAGE_SECTION_LABELS[s.type]} on the homepage`} />
                </div>
              )}
            />
          </fieldset>

          {selected && (
            <section aria-label={`${HOMEPAGE_SECTION_LABELS[selected.type]} settings`} className="admin-card overflow-hidden">
              <div className="flex flex-wrap items-center gap-4 border-b border-admin-border bg-admin-hover/40 px-5 py-4">
                <MiniSketch type={selected.type} size="lg" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-serif text-lg font-semibold">{HOMEPAGE_SECTION_LABELS[selected.type]}</h2>
                  <p className="text-xs text-admin-muted">{SECTION_DESCRIPTIONS[selected.type]}</p>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={selected.is_enabled} onChange={(on) => setEnabled(selected.id, on)} label={`Show ${HOMEPAGE_SECTION_LABELS[selected.type]} on the homepage`} disabled={!canWrite} />
                  <span className={selected.is_enabled ? "font-medium text-emerald-700 dark:text-emerald-400" : "text-admin-muted"}>{selected.is_enabled ? "Visible" : "Hidden"}</span>
                </label>
              </div>
              <fieldset disabled={!canWrite} className="p-5">
                {renderForm(selected)}
              </fieldset>
            </section>
          )}
        </div>
      )}

      {tab === "templates" && (
        <div role="tabpanel" aria-label="Layout templates">
          <LayoutPicker
            current={currentLayout}
            missing={missing}
            disabled={!canWrite}
            onApply={(t) => {
              setSections((list) => applyLayoutTemplate(list, t));
              setDirty(true);
              setTab("sections");
              toast.success(`"${t.name}" layout applied. Review the sections, then save or publish.`);
            }}
          />
        </div>
      )}

      {tab === "history" && (
        <div role="tabpanel" aria-label="Version history">
          {history}
        </div>
      )}

      {preview && (
        <Card
          title="Draft preview"
          description={dirty ? "Showing the last saved draft. Save the draft to include your latest changes." : "Showing your saved draft, as visitors would see it after publishing."}
          actions={
            <div className="flex gap-1">
              <button type="button" className={cn("admin-btn-ghost h-8 px-2", preview === "desktop" && "bg-admin-hover")} onClick={() => setPreview("desktop")} aria-label="Desktop width" aria-pressed={preview === "desktop"}>
                <Monitor className="h-4 w-4" aria-hidden />
              </button>
              <button type="button" className={cn("admin-btn-ghost h-8 px-2", preview === "mobile" && "bg-admin-hover")} onClick={() => setPreview("mobile")} aria-label="Mobile width" aria-pressed={preview === "mobile"}>
                <Smartphone className="h-4 w-4" aria-hidden />
              </button>
              <button type="button" className="admin-btn-ghost h-8 px-2" onClick={() => setPreview(null)} aria-label="Close preview">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          }
        >
          <div className="overflow-x-auto bg-admin-hover p-3">
            <iframe key={previewKey} title="Homepage draft preview" src="/preview/homepage" className={cn("mx-auto h-[80vh] rounded border border-admin-border bg-white", preview === "mobile" ? "w-[390px]" : "w-full min-w-[1024px]")} />
          </div>
        </Card>
      )}
    </div>
  );

  function renderForm(s: HomepageSection) {
    switch (s.type) {
      case "hero":
        return (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <Text label="Heading" max={90} value={s.content.heading} onChange={(v) => update(s.id, { heading: v })} />
              <Text label="Description" max={260} rows={3} value={s.content.description} onChange={(v) => update(s.id, { description: v })} />
              <Cta label="Primary button" value={s.content.primary_cta} onChange={(v) => update(s.id, { primary_cta: v })} />
              <Cta label="Secondary button" value={s.content.secondary_cta} onChange={(v) => update(s.id, { secondary_cta: v })} />
            </div>
            <div className="space-y-4">
              <ImageField label="Desktop image (landscape, at least 2000px wide)" aspect="aspect-video" {...imageProps(s.id, "desktop_media_id", s.content.desktop_media_id)} />
              <ImageField label="Mobile image (portrait, optional)" aspect="aspect-[3/4]" {...imageProps(s.id, "mobile_media_id", s.content.mobile_media_id)} />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1" checked={Boolean(s.content.text_below_image)} onChange={(e) => update(s.id, { text_below_image: e.target.checked })} />
                <span>
                  Show the heading below the image
                  <span className="block text-xs text-admin-muted">For images that already contain a logo or text: shows the whole image, uncropped, with the heading and buttons underneath.</span>
                </span>
              </label>
              {!s.content.text_below_image && (
                <VideoField
                  label="Background video (optional)"
                  backgroundOnly
                  value={s.content.background_video_url ?? ""}
                  onChange={(v) => update(s.id, { background_video_url: v })}
                  help="A direct video file link (Cloudinary or .mp4). Plays silently on a loop behind the heading, with a pause button. The image above shows while it loads, and instead of it for visitors who prefer reduced motion or save data. 10–30 seconds works best."
                />
              )}
            </div>
          </div>
        );
      case "collections":
        return (
          <div className="space-y-4">
            <Text label="Heading" max={90} value={s.content.heading} onChange={(v) => update(s.id, { heading: v })} />
            <Text label="Introduction" max={300} rows={2} value={s.content.intro} onChange={(v) => update(s.id, { intro: v })} />
            <ItemPicker
              label="Categories to show (empty = featured categories)"
              options={categories.map((c) => ({ id: c.id, label: `${"— ".repeat(c.depth)}${c.name}` }))}
              value={s.content.category_ids}
              onChange={(ids) => update(s.id, { category_ids: ids })}
            />
          </div>
        );
      case "introduction":
        return (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <Text label="Small heading" max={40} value={s.content.eyebrow} onChange={(v) => update(s.id, { eyebrow: v })} />
              <Text label="Heading" max={120} value={s.content.heading} onChange={(v) => update(s.id, { heading: v })} />
              <Text label="Text" max={1200} rows={6} value={s.content.body} onChange={(v) => update(s.id, { body: v })} />
              <div className="grid gap-2 sm:grid-cols-2">
                <Text label="Link text" max={40} value={s.content.link_label} onChange={(v) => update(s.id, { link_label: v })} />
                <Text label="Link address" max={200} value={s.content.link_href} onChange={(v) => update(s.id, { link_href: v })} />
              </div>
            </div>
            <div className="space-y-4">
              <ImageField label="Image" {...imageProps(s.id, "media_id", s.content.media_id)} />
              <VideoField label="Video (optional)" value={s.content.video_url ?? ""} onChange={(v) => update(s.id, { video_url: v })} help="Shown instead of the image, which becomes its cover picture." />
            </div>
          </div>
        );
      case "featured_products":
        return (
          <div className="space-y-4">
            <Text label="Heading" max={90} value={s.content.heading} onChange={(v) => update(s.id, { heading: v })} />
            <Text label="Introduction" max={300} rows={2} value={s.content.intro} onChange={(v) => update(s.id, { intro: v })} />
            <Field label="Number of products (when none are picked below)" htmlFor={`hp-limit-${s.id}`}>
              <input id={`hp-limit-${s.id}`} type="number" min={2} max={24} className="admin-input w-28" value={s.content.limit} onChange={(e) => update(s.id, { limit: Number(e.target.value) })} />
            </Field>
            <ItemPicker label="Hand-picked products, in order (empty = products marked Featured)" options={products} value={s.content.product_ids} onChange={(ids) => update(s.id, { product_ids: ids })} ordered />
          </div>
        );
      case "craftsmanship":
        return (
          <div className="space-y-4">
            <Text label="Heading" max={90} value={s.content.heading} onChange={(v) => update(s.id, { heading: v })} />
            <Text label="Introduction" max={300} rows={2} value={s.content.intro} onChange={(v) => update(s.id, { intro: v })} />
            {s.content.steps.map((step, i) => (
              <div key={i} className="grid gap-3 rounded-md border border-admin-border p-3 lg:grid-cols-[1fr_auto]">
                <div className="space-y-3">
                  <Text label={`Step ${i + 1} title`} max={60} value={step.title} onChange={(v) => update(s.id, { steps: s.content.steps.map((x, j) => (j === i ? { ...x, title: v } : x)) })} />
                  <Text label={`Step ${i + 1} text`} max={300} rows={2} value={step.body} onChange={(v) => update(s.id, { steps: s.content.steps.map((x, j) => (j === i ? { ...x, body: v } : x)) })} />
                  {s.content.steps.length > 1 && (
                    <button type="button" className="admin-btn-ghost h-8 text-red-600" onClick={() => update(s.id, { steps: s.content.steps.filter((_, j) => j !== i) })}>
                      Remove step
                    </button>
                  )}
                </div>
                <ImageField
                  label="Image"
                  folder="homepage"
                  value={step.media_id ? (media[step.media_id] ?? null) : null}
                  onChange={(a) => {
                    if (a) setMedia((m) => ({ ...m, [a.id]: { id: a.id, path: a.path, alt_text: a.alt_text } }));
                    update(s.id, { steps: s.content.steps.map((x, j) => (j === i ? { ...x, media_id: a?.id ?? null } : x)) });
                  }}
                />
              </div>
            ))}
            {s.content.steps.length < 6 && (
              <button type="button" className="admin-btn-secondary" onClick={() => update(s.id, { steps: [...s.content.steps, { title: "", body: "", media_id: null }] })}>
                <Plus className="h-4 w-4" aria-hidden /> Add step
              </button>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              <Text label="Link text" max={40} value={s.content.link_label} onChange={(v) => update(s.id, { link_label: v })} />
              <Text label="Link address" max={200} value={s.content.link_href} onChange={(v) => update(s.id, { link_href: v })} />
            </div>
          </div>
        );
      case "custom_forging":
        return (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <Text label="Heading" max={120} value={s.content.heading} onChange={(v) => update(s.id, { heading: v })} />
              <Text label="Text" max={800} rows={4} value={s.content.body} onChange={(v) => update(s.id, { body: v })} />
              <Cta label="Button" value={s.content.cta} onChange={(v) => update(s.id, { cta: v })} />
            </div>
            <ImageField label="Background image (optional)" {...imageProps(s.id, "media_id", s.content.media_id)} />
          </div>
        );
      case "highlights":
        return (
          <div className="space-y-3">
            <p className="text-xs text-admin-muted">A row of short selling points, shown as a strip (up to 4).</p>
            {s.content.items.map((item, i) => {
              const set = (patch: Partial<typeof item>) => update(s.id, { items: s.content.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
              return (
                <div key={i} className="grid gap-3 rounded-md border border-admin-border p-3 sm:grid-cols-[9rem_1fr_1.5fr_auto] sm:items-end">
                  <Field label="Icon" htmlFor={`hl-icon-${s.id}-${i}`}>
                    <select id={`hl-icon-${s.id}-${i}`} className="admin-input" value={item.icon} onChange={(e) => set({ icon: e.target.value as HighlightIcon })}>
                      {HIGHLIGHT_ICONS.map((ic) => (
                        <option key={ic} value={ic}>
                          {ic.charAt(0).toUpperCase() + ic.slice(1)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Text label="Title" max={50} value={item.title} onChange={(v) => set({ title: v })} />
                  <Text label="Short text" max={120} value={item.body} onChange={(v) => set({ body: v })} />
                  {s.content.items.length > 1 && (
                    <button type="button" className="admin-btn-ghost h-9 text-red-600" onClick={() => update(s.id, { items: s.content.items.filter((_, j) => j !== i) })}>
                      Remove
                    </button>
                  )}
                </div>
              );
            })}
            {s.content.items.length < 4 && (
              <button type="button" className="admin-btn-secondary" onClick={() => update(s.id, { items: [...s.content.items, { icon: "star", title: "", body: "" }] })}>
                <Plus className="h-4 w-4" aria-hidden /> Add highlight
              </button>
            )}
          </div>
        );
      case "new_arrivals":
        return (
          <div className="space-y-4">
            <Text label="Heading" max={90} value={s.content.heading} onChange={(v) => update(s.id, { heading: v })} />
            <Text label="Introduction" max={300} rows={2} value={s.content.intro} onChange={(v) => update(s.id, { intro: v })} />
            <Field label="Number of products" htmlFor={`hp-na-${s.id}`} help="The most recently added published products are shown automatically.">
              <input id={`hp-na-${s.id}`} type="number" min={2} max={12} className="admin-input w-28" value={s.content.limit} onChange={(e) => update(s.id, { limit: Number(e.target.value) })} />
            </Field>
          </div>
        );
      case "testimonials":
        return (
          <div className="space-y-4">
            <Text label="Heading" max={90} value={s.content.heading} onChange={(v) => update(s.id, { heading: v })} />
            <Text label="Introduction" max={300} rows={2} value={s.content.intro} onChange={(v) => update(s.id, { intro: v })} />
            <p className="text-xs text-admin-muted">Use only genuine reviews you have permission to share (up to 6).</p>
            {s.content.items.map((item, i) => {
              const set = (patch: Partial<typeof item>) => update(s.id, { items: s.content.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
              return (
                <div key={i} className="space-y-3 rounded-md border border-admin-border p-3">
                  <Text label={`Review ${i + 1}`} max={400} rows={3} value={item.quote} onChange={(v) => set({ quote: v })} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Text label="Name" max={60} value={item.name} onChange={(v) => set({ name: v })} />
                    <Text label="Company, location or product (optional)" max={60} value={item.detail} onChange={(v) => set({ detail: v })} />
                  </div>
                  <div className="flex flex-wrap items-end gap-4">
                    <Field label="Star rating" htmlFor={`ts-rating-${s.id}-${i}`}>
                      <select id={`ts-rating-${s.id}-${i}`} className="admin-input w-36" value={item.rating ?? 5} onChange={(e) => set({ rating: Number(e.target.value) })}>
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            {"★".repeat(n)} ({n})
                          </option>
                        ))}
                      </select>
                    </Field>
                    <label className="flex min-h-9 items-center gap-2 text-sm">
                      <input type="checkbox" checked={Boolean(item.verified)} onChange={(e) => set({ verified: e.target.checked })} />
                      Show a &ldquo;Verified buyer&rdquo; tag
                    </label>
                  </div>
                  {s.content.items.length > 1 && (
                    <button type="button" className="admin-btn-ghost h-8 text-red-600" onClick={() => update(s.id, { items: s.content.items.filter((_, j) => j !== i) })}>
                      Remove review
                    </button>
                  )}
                </div>
              );
            })}
            {s.content.items.length < 6 && (
              <button type="button" className="admin-btn-secondary" onClick={() => update(s.id, { items: [...s.content.items, { quote: "", name: "", detail: "", rating: 5, verified: false }] })}>
                <Plus className="h-4 w-4" aria-hidden /> Add review
              </button>
            )}
          </div>
        );
      case "cta_banner":
        return (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <Text label="Small heading" max={40} value={s.content.eyebrow} onChange={(v) => update(s.id, { eyebrow: v })} />
              <Text label="Heading" max={120} value={s.content.heading} onChange={(v) => update(s.id, { heading: v })} />
              <Text label="Text" max={400} rows={3} value={s.content.body} onChange={(v) => update(s.id, { body: v })} />
              <Cta label="Button" value={s.content.cta} onChange={(v) => update(s.id, { cta: v })} />
            </div>
            <ImageField label="Background image (optional, darkened behind the text)" aspect="aspect-[21/9]" {...imageProps(s.id, "media_id", s.content.media_id)} />
          </div>
        );
    }
  }
}

function Cta({ label, value, onChange }: { label: string; value: CtaLink; onChange: (v: CtaLink) => void }) {
  return (
    <fieldset className="grid gap-2 sm:grid-cols-2">
      <legend className="admin-label">{label}</legend>
      <input aria-label={`${label} text`} className="admin-input" value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value })} placeholder="Button text" />
      <input aria-label={`${label} link`} className="admin-input font-mono" value={value.href} onChange={(e) => onChange({ ...value, href: e.target.value })} placeholder="/collections" />
    </fieldset>
  );
}

function Text({ label, value, onChange, rows, max }: { label: string; value: string; onChange: (v: string) => void; rows?: number; max: number }) {
  const fid = useId();
  return (
    <Field label={label} htmlFor={fid} help={`${value.length}/${max}`}>
      {rows ? (
        <textarea id={fid} rows={rows} maxLength={max} className="admin-textarea" value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={fid} maxLength={max} className="admin-input" value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

function ItemPicker({ label, options, value, onChange, ordered }: { label: string; options: { id: string; label: string }[]; value: string[]; onChange: (ids: string[]) => void; ordered?: boolean }) {
  const [choice, setChoice] = useState("");
  const name = (id: string) => options.find((o) => o.id === id)?.label ?? "(unavailable — unpublished or deleted)";
  return (
    <div>
      <p className="admin-label">{label}</p>
      {value.length > 0 &&
        (ordered ? (
          <SortableList
            label={label}
            items={value}
            getKey={(v) => v}
            onChange={onChange}
            render={(v) => (
              <div className="flex items-center justify-between gap-2 text-sm">
                {name(v)}
                <button type="button" className="admin-btn-ghost h-7 px-2" aria-label={`Remove ${name(v)}`} onClick={() => onChange(value.filter((x) => x !== v))}>
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            )}
          />
        ) : (
          <ul className="mb-2 flex flex-wrap gap-1.5">
            {value.map((v) => (
              <li key={v} className="inline-flex items-center gap-1 rounded-full bg-admin-hover px-2.5 py-1 text-xs">
                {name(v).replace(/^(— )+/, "")}
                <button type="button" aria-label={`Remove ${name(v)}`} onClick={() => onChange(value.filter((x) => x !== v))}>
                  <X className="h-3 w-3" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ))}
      <div className="mt-2 flex gap-2">
        <select aria-label={`Add to: ${label}`} className="admin-input" value={choice} onChange={(e) => setChoice(e.target.value)}>
          <option value="">— Choose —</option>
          {options
            .filter((o) => !value.includes(o.id))
            .map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
        </select>
        <button
          type="button"
          className="admin-btn-secondary"
          disabled={!choice}
          onClick={() => {
            onChange([...value, choice]);
            setChoice("");
          }}
        >
          Add
        </button>
      </div>
    </div>
  );
}

function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent disabled:opacity-50",
        checked ? "bg-emerald-600" : "bg-admin-border",
      )}
    >
      <span className={cn("inline-block h-4 w-4 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[1.125rem]" : "translate-x-0.5")} />
    </button>
  );
}

/** A section drawing shrunk to a small thumbnail (the drawings are designed at 160px wide). */
function MiniSketch({ type, size, className }: { type: HomepageSection["type"]; size: "sm" | "lg"; className?: string }) {
  const box = size === "sm" ? "h-9 w-14" : "h-[4.5rem] w-28";
  const scale = size === "sm" ? "scale-[0.35]" : "scale-[0.7]";
  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-sm border border-admin-border bg-[#F5F1E8]", box, className)} aria-hidden>
      <span className={cn("absolute top-1/2 left-1/2 block w-[160px] -translate-x-1/2 -translate-y-1/2", scale)}>
        <SectionSketch type={type} />
      </span>
    </span>
  );
}
