"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useForm, Controller } from "react-hook-form";
import { AlertTriangle, Eye, ImagePlus, Loader2, Trash2, X } from "lucide-react";
import { saveProduct, suggestProductCodes, trashProducts } from "@/lib/admin/actions/products";
import { updateMediaAlt, type MediaAsset } from "@/lib/admin/actions/media";
import type { CategoryOption, SpecDefinition } from "@/lib/admin/queries";
import { fitPhotoToFrame } from "@/lib/photo-frame";
import { slugify } from "@/lib/utils";
import { Card, Field, Notice } from "@/components/admin/ui";
import { ConfirmButton, SerpPreview, SortableList, useUnsavedChanges } from "@/components/admin/client-ui";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { ImageField, MediaPicker, MediaUploader, thumbUrl, uploadImage, VideoField } from "@/components/admin/media";
import { toast } from "@/components/admin/toast";
import { ChatgptHelperPanel } from "@/components/admin/chatgpt-helper";
import { AVAILABILITY, AVAILABILITY_KEYS, CURRENCIES, type Availability } from "@/lib/sales";
import { matchCategory, matchSpecs, type ChatgptAnswer, type ChatgptHelperSettings, type InstructionContext } from "@/lib/chatgpt-helper";

type Img = { id: string; path: string; alt_text: string };
type SpecValue = { value_text: string; value_number: string; unit: string };

export interface EditorProduct {
  id: string;
  name: string;
  sku: string;
  slug: string;
  primary_category_id: string;
  extra_category_ids: string[];
  short_description: string;
  description: string;
  craftsmanship_notes: string;
  care_instructions: string;
  customization_available: boolean;
  customization_notes: string;
  tags: string[];
  is_featured: boolean;
  is_new_arrival: boolean;
  display_order: number;
  status: "draft" | "published" | "archived";
  published_at: string | null;
  canonical_url: string;
  video_url: string;
  availability: Availability;
  /** Text in the form; empty means not set. */
  min_order_qty: string;
  lead_time: string;
  price: string;
  price_currency: string;
  show_price: boolean;
  seo_title: string;
  seo_description: string;
  seo_image: Img | null;
  noindex: boolean;
  images: Img[];
  specs: Record<string, SpecValue>;
  updated_at: string;
  deleted_at: string | null;
}

type FormValues = Omit<EditorProduct, "id" | "updated_at" | "deleted_at" | "published_at"> & { published_at: string };

const UNITS: Record<string, string[]> = { length: ["mm", "cm", "in"], weight: ["g", "kg"] };

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const EMPTY: FormValues = {
  name: "", sku: "", slug: "", primary_category_id: "", extra_category_ids: [], short_description: "", description: "", craftsmanship_notes: "",
  care_instructions: "", customization_available: false, customization_notes: "", tags: [], is_featured: false, is_new_arrival: false,
  display_order: 0, status: "draft", published_at: "", canonical_url: "", video_url: "", availability: "made_to_order", min_order_qty: "", lead_time: "", price: "", price_currency: "USD", show_price: false, seo_title: "", seo_description: "", seo_image: null, noindex: false,
  images: [], specs: {},
};

export function ProductEditor({
  product,
  categories,
  specDefinitions,
  permissions,
  chatgpt,
  chatgptContext,
  canEditSettings = false,
}: {
  product: EditorProduct | null;
  categories: CategoryOption[];
  specDefinitions: SpecDefinition[];
  permissions: { write: boolean; publish: boolean; remove: boolean };
  chatgpt?: ChatgptHelperSettings;
  chatgptContext?: InstructionContext;
  canEditSettings?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [updatedAt, setUpdatedAt] = useState(product?.updated_at ?? null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [tagInput, setTagInput] = useState("");
  const [restorable, setRestorable] = useState<{ at: string; values: FormValues } | null>(null);
  const draftKey = `fl-product-draft-${product?.id ?? "new"}`;
  const readOnly = !permissions.write;

  const defaults: FormValues = useMemo(
    () => (product ? { ...product, published_at: toLocalInput(product.published_at) } : EMPTY),
    [product],
  );
  const { register, handleSubmit, watch, setValue, getValues, control, reset, setError, formState } = useForm<FormValues>({ defaultValues: defaults });
  const { errors, isDirty } = formState;
  useUnsavedChanges(isDirty && !pending);

  const values = watch();
  const categoryId = values.primary_category_id;
  const applicableDefs = specDefinitions.filter(
    (d) => d.category_ids.length === 0 || (categoryId && d.category_ids.includes(categoryId)) || values.specs[d.id]?.value_text || values.specs[d.id]?.value_number,
  );

  // Local backup of unsaved work (protects against closed tabs / lost connections).
  useEffect(() => {
    const raw = localStorage.getItem(draftKey);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as { at: string; values: FormValues; base: string | null };
      if (parsed.base === (product?.updated_at ?? null)) setRestorable(parsed);
      else localStorage.removeItem(draftKey);
    } catch {
      localStorage.removeItem(draftKey);
    }
  }, [draftKey, product?.updated_at]);

  useEffect(() => {
    if (!isDirty) return;
    const t = setTimeout(() => localStorage.setItem(draftKey, JSON.stringify({ at: new Date().toISOString(), values: getValues(), base: updatedAt })), 1500);
    return () => clearTimeout(t);
  }, [values, isDirty, draftKey, getValues, updatedAt]);

  const onSubmit = useCallback(
    (v: FormValues, statusOverride?: FormValues["status"]) =>
      start(async () => {
        const payload = {
          ...v,
          status: statusOverride ?? v.status,
          primary_category_id: v.primary_category_id || null,
          published_at: v.published_at ? new Date(v.published_at).toISOString() : null,
          seo_image_id: v.seo_image?.id ?? null,
          images: v.images.map((i) => ({ media_id: i.id })),
          show_price: v.show_price && Boolean(v.price.trim()),
          specs: Object.entries(v.specs).map(([definition_id, s]) => ({ definition_id, value_text: s.value_text || null, value_number: s.value_number === "" ? null : s.value_number, unit: s.unit || null })),
          expected_updated_at: updatedAt,
        };
        const r = await saveProduct(product?.id ?? null, payload);
        if (!r.ok) {
          toast.error(r.error);
          for (const [field, message] of Object.entries(r.fieldErrors ?? {})) setError(field as keyof FormValues, { message });
          return;
        }
        toast.success(r.message ?? "Saved");
        localStorage.removeItem(draftKey);
        setUpdatedAt(r.data!.updated_at);
        reset({ ...v, status: statusOverride ?? v.status });
        if (!product) router.replace(`/admin/products/${r.data!.id}`);
        else router.refresh();
      }),
    [product, updatedAt, draftKey, reset, router, setError],
  );

  // Ctrl/Cmd + S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!readOnly) void handleSubmit((v) => onSubmit(v))();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSubmit, onSubmit, readOnly]);

  const addImages = (assets: Pick<MediaAsset, "id" | "path" | "alt_text">[]) => {
    const current = getValues("images");
    const next = [...current, ...assets.filter((a) => !current.some((c) => c.id === a.id)).map((a) => ({ id: a.id, path: a.path, alt_text: a.alt_text }))];
    setValue("images", next, { shouldDirty: true });
  };
  /* ─── ChatGPT helper ─── */
  const [beforeFill, setBeforeFill] = useState<FormValues | null>(null);
  const [aiAlt, setAiAlt] = useState("");

  const [codesBusy, setCodesBusy] = useState(false);
  /** Fills the reference (when empty, or always when forced) and a free URL slug (when not typed by hand). */
  const fillCodes = async (opts: { name: string; categoryId: string; force?: boolean }) => {
    const wantSku = opts.force || !getValues("sku").trim();
    const wantSlug = !slugTouched && Boolean(opts.name.trim());
    if (!wantSku && !wantSlug) return [] as string[];
    setCodesBusy(true);
    const r = await suggestProductCodes({
      name: opts.name || "product",
      categoryName: categories.find((c) => c.id === opts.categoryId)?.name ?? null,
      productId: product?.id ?? null,
    });
    setCodesBusy(false);
    if (!r.ok || !r.data) {
      toast.error((!r.ok && r.error) || "Could not make a product reference. Type one in.");
      return [] as string[];
    }
    const done: string[] = [];
    if (wantSku) {
      setValue("sku", r.data.sku, { shouldDirty: true, shouldValidate: true });
      done.push(`reference ${r.data.sku}`);
    }
    if (wantSlug) setValue("slug", r.data.slug, { shouldDirty: true, shouldValidate: true });
    return done;
  };

  const applyAnswer = (a: ChatgptAnswer) => {
    const prev = getValues();
    setBeforeFill(prev);
    const opts = { shouldDirty: true } as const;
    const filled: string[] = [];
    const text = (field: "name" | "short_description" | "description" | "craftsmanship_notes" | "care_instructions" | "customization_notes" | "seo_title" | "seo_description", label: string) => {
      if (!a[field]) return;
      setValue(field, a[field], opts);
      filled.push(label);
    };
    text("name", "name");
    if (a.name && !slugTouched) setValue("slug", slugify(a.name), opts);
    text("short_description", "short description");
    text("description", "description");
    text("craftsmanship_notes", "craftsmanship");
    text("care_instructions", "care");
    // Customisation: ChatGPT suggests what buyers could ask to adapt; never overwrite notes you wrote.
    if (a.customization_notes && !prev.customization_notes.trim()) {
      setValue("customization_available", true, opts);
      setValue("customization_notes", a.customization_notes, opts);
      filled.push("customisation");
    }
    text("seo_title", "SEO title");
    text("seo_description", "meta description");
    if (a.tags.length) {
      setValue("tags", [...new Set([...prev.tags, ...a.tags])], opts);
      filled.push("tags");
    }
    if (!prev.primary_category_id && a.category) {
      const cat = matchCategory(a.category, categories);
      if (cat) {
        setValue("primary_category_id", cat.id, opts);
        filled.push("category");
      }
    }
    // Other categories the piece also fits ("Also show in").
    const primary = getValues("primary_category_id");
    const extra = a.also_categories.map((n) => matchCategory(n, categories)?.id).filter((id): id is string => Boolean(id) && id !== primary);
    const mergedExtra = [...new Set([...prev.extra_category_ids, ...extra])].filter((id) => id !== primary);
    if (mergedExtra.length > prev.extra_category_ids.length) {
      setValue("extra_category_ids", mergedExtra, opts);
      filled.push("extra categories");
    }
    // A brand-new product is a new arrival.
    if (!product && !prev.is_new_arrival) {
      setValue("is_new_arrival", true, opts);
      filled.push("new arrival");
    }
    const { values: specValues, skipped } = matchSpecs(a.specs, specDefinitions);
    if (Object.keys(specValues).length) {
      setValue("specs", { ...prev.specs, ...specValues }, opts);
      filled.push(`${Object.keys(specValues).length} specification(s)`);
    }
    // Alt text: fill photos that have none or only the product name (the ChatGPT photo pasted next gets it too).
    if (a.alt_text) {
      setAiAlt(a.alt_text);
      const missing = prev.images.filter((i) => !i.alt_text || i.alt_text === prev.name.trim());
      if (missing.length) {
        void Promise.all(missing.map((i) => updateMediaAlt(i.id, a.alt_text))).then((results) => {
          const ids = new Set(missing.map((i) => i.id));
          if (results.every((r) => r.ok)) setValue("images", getValues("images").map((i) => (ids.has(i.id) ? { ...i, alt_text: a.alt_text } : i)), opts);
        });
        filled.push("alt text");
      }
    }
    toast.success(`Filled from ChatGPT: ${filled.join(", ")}. Check everything, then save.`);
    // Required fields ChatGPT cannot know: a free reference and URL, so the product can be saved as a draft at once.
    void fillCodes({ name: getValues("name"), categoryId: getValues("primary_category_id") }).then((done) => {
      if (done.length) toast.info(`Added ${done.join(" and ")}. You can change it before saving.`);
    });
    if (skipped.length) toast.info(`Not filled (no matching field or unclear value): ${skipped.join(", ")}.`);
    if (!prev.price.trim()) toast.info("ChatGPT cannot know your prices: add the price, minimum order and lead time under Price & ordering.");
  };

  const undoFill = () => {
    if (!beforeFill) return;
    // Photos and their alt texts are kept: they are already in the media library.
    reset({ ...beforeFill, images: getValues("images") }, { keepDefaultValues: true });
    setBeforeFill(null);
    toast.info("ChatGPT's details were removed. Photos you added are kept.");
  };

  const addChatgptPhoto = async (original: File) => {
    // Resize to the website's 4:5 product frame (padded with the photo's own background, never cropped).
    const file = await fitPhotoToFrame(original).catch(() => original);
    const ext = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "png";
    const base = slugify(getValues("name") || getValues("sku") || "product") || "product";
    const named = new File([file], `${base}-chatgpt-${Date.now()}.${ext}`, { type: file.type });
    try {
      const asset = await uploadImage(named, { folder: "products" });
      let alt = asset.alt_text;
      // ChatGPT's alt text, or the product name until the details are pasted (they then replace it).
      const wantedAlt = aiAlt || getValues("name").trim();
      if (!alt && wantedAlt) {
        const r = await updateMediaAlt(asset.id, wantedAlt);
        if (r.ok) alt = wantedAlt;
      }
      const current = getValues("images").filter((i) => i.id !== asset.id);
      setValue("images", [{ id: asset.id, path: asset.path, alt_text: alt }, ...current], { shouldDirty: true });
      toast.success("ChatGPT's photo is now the main image. Your original is kept below it — drag to reorder or remove it.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add the photo");
    }
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !values.tags.includes(t)) setValue("tags", [...values.tags, t], { shouldDirty: true });
    setTagInput("");
  };

  const status = values.status;
  const scheduled = status === "published" && values.published_at && new Date(values.published_at) > new Date();
  const missingAlt = values.images.filter((i) => !i.alt_text).length;

  return (
    <form onSubmit={handleSubmit((v) => onSubmit(v))} noValidate className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <fieldset disabled={readOnly} className="min-w-0 space-y-6">
        {readOnly && <Notice tone="info">You have read-only access to products.</Notice>}
        {product?.deleted_at && <Notice tone="warning">This product is in the trash and hidden from the website. Restore it from Backup & Recovery → Trash.</Notice>}
        {restorable && (
          <Notice tone="warning">
            <div className="flex flex-wrap items-center gap-3">
              <span>Unsaved changes from {new Date(restorable.at).toLocaleString()} were found on this device.</span>
              <button type="button" className="admin-btn-secondary h-8" onClick={() => { reset(restorable.values, { keepDefaultValues: true }); setRestorable(null); }}>
                Restore them
              </button>
              <button type="button" className="admin-btn-ghost h-8" onClick={() => { localStorage.removeItem(draftKey); setRestorable(null); }}>
                Discard
              </button>
            </div>
          </Notice>
        )}

        {!readOnly && chatgpt && chatgptContext && (
          <ChatgptHelperPanel
            mainImage={values.images[0] ?? null}
            settings={chatgpt}
            context={chatgptContext}
            canEditSettings={canEditSettings}
            onAnswer={applyAnswer}
            onImage={addChatgptPhoto}
            onUndo={undoFill}
            canUndo={Boolean(beforeFill)}
          />
        )}

        <Card title="Basic information">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Product name *" htmlFor="name" error={errors.name?.message} className="sm:col-span-2">
              <input
                id="name"
                className="admin-input"
                aria-invalid={!!errors.name}
                {...register("name", {
                  required: "Product name is required",
                  onChange: (e) => !slugTouched && setValue("slug", slugify(e.target.value), { shouldDirty: true }),
                })}
              />
            </Field>
            <Field label="Product reference / SKU *" htmlFor="sku" error={errors.sku?.message} help="Unique code shown to customers, e.g. CV-BR-014">
              <div className="flex gap-2">
                <input id="sku" className="admin-input font-mono uppercase" aria-invalid={!!errors.sku} {...register("sku", { required: "Reference is required" })} />
                {!readOnly && (
                  <button
                    type="button"
                    className="admin-btn-secondary shrink-0"
                    disabled={codesBusy}
                    onClick={() => void fillCodes({ name: getValues("name"), categoryId: getValues("primary_category_id"), force: true })}
                    title="Make the next free reference for this category, e.g. CV-BR-015"
                  >
                    {codesBusy ? "…" : "Generate"}
                  </button>
                )}
              </div>
            </Field>
            <Field label="URL slug *" htmlFor="slug" error={errors.slug?.message} help={`/products/${values.slug || "…"}${product && status === "published" ? " · changing it creates a redirect from the old URL" : ""}`}>
              <input id="slug" className="admin-input font-mono" aria-invalid={!!errors.slug} {...register("slug", { required: "Slug is required", onChange: () => setSlugTouched(true) })} />
            </Field>
            <Field label="Short description" htmlFor="short_description" help={`${values.short_description.length}/400 · shown near the top of the product page and in search results`} className="sm:col-span-2">
              <textarea id="short_description" rows={2} maxLength={400} className="admin-textarea" {...register("short_description")} />
            </Field>
          </div>
        </Card>

        <Card
          title="Photographs"
          description="Use the original product photographs. The first image is the main image; drag to reorder."
          actions={
            <button type="button" className="admin-btn-secondary h-8" onClick={() => setPickerOpen(true)}>
              <ImagePlus className="h-4 w-4" aria-hidden /> From library
            </button>
          }
        >
          {missingAlt > 0 && <div className="mb-3"><Notice tone="warning">{missingAlt} image(s) have no alt text. Describe each photograph for accessibility and search engines.</Notice></div>}
          {values.images.length > 0 && (
            <Controller
              control={control}
              name="images"
              render={({ field }) => (
                <SortableList
                  label="Product images"
                  items={field.value}
                  getKey={(i) => i.id}
                  onChange={(next) => field.onChange(next)}
                  render={(img, i) => (
                    <div className="flex items-center gap-3">
                      <img src={thumbUrl(img)} alt="" className="h-16 w-16 shrink-0 rounded object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-admin-muted">{i === 0 ? "Main image" : `Gallery image ${i + 1}`}</p>
                        <input
                          // Re-mount when alt text is set elsewhere (e.g. filled from ChatGPT).
                          key={img.alt_text}
                          aria-label={`Alt text for image ${i + 1}`}
                          defaultValue={img.alt_text}
                          placeholder="Describe the photograph (alt text)"
                          className="admin-input mt-1 h-8"
                          onBlur={async (e) => {
                            const alt = e.target.value.trim();
                            if (alt === img.alt_text) return;
                            const r = await updateMediaAlt(img.id, alt);
                            toast.result(r);
                            if (r.ok) field.onChange(field.value.map((x) => (x.id === img.id ? { ...x, alt_text: alt } : x)));
                          }}
                        />
                      </div>
                      <button type="button" className="admin-btn-ghost h-8 px-2 text-red-600" aria-label={`Remove image ${i + 1}`} onClick={() => field.onChange(field.value.filter((x) => x.id !== img.id))}>
                        <X className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  )}
                />
              )}
            />
          )}
          <div className="mt-4">
            <MediaUploader compact folder="products" onUploaded={(a) => addImages([a])} />
          </div>
          <MediaPicker open={pickerOpen} multiple folder="products" onClose={() => setPickerOpen(false)} onSelect={addImages} />
        </Card>

        <Card title="Video" description="Optional. Shown as the last item in the product's photo gallery, and plays only when a visitor presses play.">
          <Controller
            control={control}
            name="video_url"
            render={({ field }) => <VideoField label="Product video" value={field.value ?? ""} onChange={(url) => field.onChange(url.trim() ? url : "")} error={errors.video_url?.message} />}
          />
        </Card>

        <Card title="Description">
          <Controller control={control} name="description" render={({ field }) => <MarkdownEditor label="Detailed description" value={field.value} onChange={field.onChange} rows={12} />} />
        </Card>

        <Card title="Specifications" description="Only fill in verified details. Empty fields are hidden on the website.">
          {applicableDefs.length === 0 ? (
            <p className="text-sm text-admin-muted">No specification fields apply to this category yet.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {applicableDefs.map((d) => {
                const spec = values.specs[d.id] ?? { value_text: "", value_number: "", unit: "" };
                const set = (patch: Partial<SpecValue>) => setValue(`specs.${d.id}` as `specs.${string}`, { ...spec, ...patch }, { shouldDirty: true });
                return (
                  <Field key={d.id} label={d.label} htmlFor={`spec-${d.id}`} help={d.is_filterable ? "Used as a catalogue filter" : undefined}>
                    {d.value_type === "number" ? (
                      <div className="flex gap-2">
                        <input id={`spec-${d.id}`} type="number" step="any" min="0" className="admin-input" value={spec.value_number} onChange={(e) => set({ value_number: e.target.value, unit: spec.unit || (UNITS[d.unit_kind]?.[0] ?? "") })} />
                        {d.unit_kind !== "none" && (
                          <select aria-label={`${d.label} unit`} className="admin-input w-20" value={spec.unit || UNITS[d.unit_kind]![0]} onChange={(e) => set({ unit: e.target.value })}>
                            {UNITS[d.unit_kind]!.map((u) => (
                              <option key={u}>{u}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    ) : (
                      <input id={`spec-${d.id}`} className="admin-input" value={spec.value_text} onChange={(e) => set({ value_text: e.target.value })} />
                    )}
                  </Field>
                );
              })}
            </div>
          )}
          <p className="admin-help mt-3">
            Need another field (e.g. “Blade steel”)? <Link href="/admin/products/specifications" className="underline">Manage specification fields</Link>.
          </p>
        </Card>

        <Card title="Price & ordering" description="What buyers need before they ask. ChatGPT cannot see prices, so fill these in yourself.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Price" htmlFor="price" error={errors.price?.message} help="Per piece. Leave empty for “Price on request”.">
              <div className="flex gap-2">
                <input id="price" inputMode="decimal" placeholder="e.g. 45.00" className="admin-input" aria-invalid={!!errors.price} {...register("price")} />
                <select aria-label="Currency" className="admin-input w-28 shrink-0" {...register("price_currency")}>
                  {[...new Set([...CURRENCIES, values.price_currency])].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </Field>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" disabled={!values.price.trim()} {...register("show_price")} /> Show the price on the website
              </label>
            </div>
            <Field label="Availability" htmlFor="availability">
              <select id="availability" className="admin-input" {...register("availability")}>
                {AVAILABILITY_KEYS.map((k) => (
                  <option key={k} value={k}>{AVAILABILITY[k]}</option>
                ))}
              </select>
            </Field>
            <Field label="Minimum order (pieces)" htmlFor="min_order_qty" error={errors.min_order_qty?.message} help="Leave empty for no minimum">
              <input id="min_order_qty" inputMode="numeric" placeholder="e.g. 10" className="admin-input" aria-invalid={!!errors.min_order_qty} {...register("min_order_qty")} />
            </Field>
            <Field label="Lead time" htmlFor="lead_time" help="How long until it ships, e.g. “2–3 weeks”" className="sm:col-span-2">
              <input id="lead_time" maxLength={80} placeholder="e.g. 2–3 weeks" className="admin-input" {...register("lead_time")} />
            </Field>
          </div>
          {!values.price.trim() && <p className="admin-help mt-3">Without a price, the product page shows “Price on request” and buyers ask through the inquiry form.</p>}
        </Card>

        <Card title="Craftsmanship, care & customisation">
          <div className="space-y-4">
            <Controller control={control} name="craftsmanship_notes" render={({ field }) => <MarkdownEditor label="Craftsmanship information" value={field.value} onChange={field.onChange} rows={4} help="How this piece is made. Only describe processes that are actually used." />} />
            <Controller control={control} name="care_instructions" render={({ field }) => <MarkdownEditor label="Care instructions" value={field.value} onChange={field.onChange} rows={4} />} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register("customization_available")} /> Customisation available for this product
            </label>
            {values.customization_available && (
              <Field label="Customisation details" htmlFor="customization_notes">
                <textarea id="customization_notes" rows={3} className="admin-textarea" {...register("customization_notes")} />
              </Field>
            )}
          </div>
        </Card>

        <Card title="Search engine optimisation">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <Field label="SEO title" htmlFor="seo_title" help="Leave empty to use the product name">
                <input id="seo_title" maxLength={70} className="admin-input" {...register("seo_title")} />
              </Field>
              <Field label="Meta description" htmlFor="seo_description" help="Leave empty to use the short description">
                <textarea id="seo_description" rows={3} maxLength={170} className="admin-textarea" {...register("seo_description")} />
              </Field>
              <Field label="Canonical URL override" htmlFor="canonical_url" error={errors.canonical_url?.message} help="Rarely needed. Leave empty.">
                <input id="canonical_url" className="admin-input" placeholder="https://…" {...register("canonical_url")} />
              </Field>
              <Controller control={control} name="seo_image" render={({ field }) => <ImageField label="Social sharing image" value={field.value} onChange={(a) => field.onChange(a ? { id: a.id, path: a.path, alt_text: a.alt_text } : null)} help="Defaults to the main photograph" />} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...register("noindex")} /> Hide from search engines (noindex)
              </label>
            </div>
            <SerpPreview
              title={`${values.seo_title || values.name || "Product name"} | Craftvik`}
              description={values.seo_description || values.short_description}
              url={`craftvik.com › products › ${values.slug}`}
            />
          </div>
        </Card>
      </fieldset>

      {/* Sidebar */}
      <aside className="space-y-6">
        <div className="xl:sticky xl:top-20 space-y-6">
          <Card title="Publishing">
            <fieldset disabled={readOnly} className="space-y-4">
              <Field label="Status" htmlFor="status" help={!permissions.publish ? "Your role can save drafts only." : undefined}>
                <select id="status" className="admin-input" {...register("status")}>
                  <option value="draft">Draft (hidden)</option>
                  <option value="published" disabled={!permissions.publish}>Published</option>
                  <option value="archived" disabled={!permissions.publish}>Archived (hidden)</option>
                </select>
              </Field>
              <Field label="Publication date" htmlFor="published_at" help={scheduled ? "Scheduled: the product appears automatically on this date." : "Optional. Set a future date to schedule."}>
                <input id="published_at" type="datetime-local" className="admin-input" {...register("published_at")} />
              </Field>
              <div className="flex flex-col gap-2">
                <button type="submit" className="admin-btn-primary w-full" disabled={pending}>
                  {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  {status === "published" ? (product?.status === "published" ? "Update product" : "Save & publish") : "Save draft"}
                </button>
                {permissions.publish && status !== "published" && (
                  <button type="button" className="admin-btn-secondary w-full" disabled={pending} onClick={handleSubmit((v) => onSubmit(v, "published"))}>
                    Publish now
                  </button>
                )}
                {product && (
                  <Link href={`/preview/product/${product.id}`} target="_blank" className="admin-btn-ghost w-full">
                    <Eye className="h-4 w-4" aria-hidden /> Preview {isDirty ? "(saved version)" : ""}
                  </Link>
                )}
                {product?.status === "published" && (
                  <Link href={`/products/${product.slug}`} target="_blank" className="text-center text-xs text-admin-muted underline">
                    View on website
                  </Link>
                )}
              </div>
              {isDirty && (
                <p className="flex items-center gap-1.5 text-xs text-amber-600" role="status">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden /> Unsaved changes (Ctrl+S to save)
                </p>
              )}
            </fieldset>
          </Card>

          <Card title="Organisation">
            <fieldset disabled={readOnly} className="space-y-4">
              <Field label="Main category" htmlFor="primary_category_id">
                <select id="primary_category_id" className="admin-input" {...register("primary_category_id")}>
                  <option value="">— None —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {"— ".repeat(c.depth)}
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <fieldset>
                <legend className="admin-label">Also show in</legend>
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-admin-border p-2">
                  {categories
                    .filter((c) => c.id !== categoryId)
                    .map((c) => (
                      <label key={c.id} className="flex items-center gap-2 text-sm" style={{ paddingLeft: c.depth * 12 }}>
                        <input
                          type="checkbox"
                          checked={values.extra_category_ids.includes(c.id)}
                          onChange={(e) =>
                            setValue("extra_category_ids", e.target.checked ? [...values.extra_category_ids, c.id] : values.extra_category_ids.filter((x) => x !== c.id), { shouldDirty: true })
                          }
                        />
                        {c.name}
                      </label>
                    ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor="tag-input" className="admin-label">
                  Tags
                </label>
                <div className="mb-2 flex flex-wrap gap-1">
                  {values.tags.map((t) => (
                    <span key={t} className="inline-flex items-center gap-1 rounded-full bg-admin-hover px-2 py-0.5 text-xs">
                      {t}
                      <button type="button" aria-label={`Remove tag ${t}`} onClick={() => setValue("tags", values.tags.filter((x) => x !== t), { shouldDirty: true })}>
                        <X className="h-3 w-3" aria-hidden />
                      </button>
                    </span>
                  ))}
                </div>
                <input
                  id="tag-input"
                  className="admin-input"
                  value={tagInput}
                  placeholder="Type a tag and press Enter"
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  onBlur={addTag}
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...register("is_featured")} /> Featured product
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...register("is_new_arrival")} /> New arrival
              </label>
              <Field label="Display order" htmlFor="display_order" help="Lower numbers appear first">
                <input id="display_order" type="number" className="admin-input" {...register("display_order", { valueAsNumber: true })} />
              </Field>
            </fieldset>
          </Card>

          {product && permissions.remove && !product.deleted_at && (
            <ConfirmButton
              className="admin-btn-ghost w-full text-red-600"
              title="Move this product to the trash?"
              description="It will be removed from the website immediately. You can restore it later from Backup & Recovery → Trash."
              confirmLabel="Move to trash"
              action={() => trashProducts([product.id])}
              onDone={(r) => r.ok && router.push("/admin/products")}
            >
              <Trash2 className="h-4 w-4" aria-hidden /> Delete product
            </ConfirmButton>
          )}
        </div>
      </aside>
    </form>
  );
}
