"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Eye, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { savePage, trashPage } from "@/lib/admin/actions/content";
import { pagePath } from "@/lib/urls";
import { slugify } from "@/lib/utils";
import { Card, Field, Notice } from "@/components/admin/ui";
import { ConfirmButton, SerpPreview, SortableList, useUnsavedChanges } from "@/components/admin/client-ui";
import { ImageField, MediaPicker, thumbUrl, VideoField } from "@/components/admin/media";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { toast } from "@/components/admin/toast";

type Img = { id: string; path: string; alt_text: string };
type Section = { key: string; heading: string; body: string; media: Img | null; video_url: string };
export interface EditorPage {
  id: string;
  system_key: string | null;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  sections: Section[];
  featured: Img | null;
  gallery: Img[];
  status: "draft" | "published" | "archived";
  show_in_sitemap: boolean;
  seo_title: string;
  seo_description: string;
  seo_image: Img | null;
  noindex: boolean;
  updated_at: string;
}

const EMPTY: EditorPage = {
  id: "", system_key: null, title: "", slug: "", excerpt: "", body: "", sections: [], featured: null, gallery: [], status: "draft", show_in_sitemap: true, seo_title: "", seo_description: "", seo_image: null, noindex: false, updated_at: "",
};
const pick = (a: Img | null) => (a ? { id: a.id, path: a.path, alt_text: a.alt_text } : null);

export function PageEditor({ page, canWrite, canDelete }: { page: EditorPage | null; canWrite: boolean; canDelete: boolean }) {
  const [v, setV] = useState<EditorPage>(page ?? EMPTY);
  const [dirty, setDirty] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(page));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(page?.updated_at ?? null);
  const [pending, start] = useTransition();
  const router = useRouter();
  useUnsavedChanges(dirty && !pending);
  const isSystem = Boolean(v.system_key);
  const path = pagePath(v);

  const set = <K extends keyof EditorPage>(k: K, value: EditorPage[K]) => {
    setV((p) => ({ ...p, [k]: value }));
    setDirty(true);
  };
  const setSection = (key: string, patch: Partial<Section>) => set("sections", v.sections.map((s) => (s.key === key ? { ...s, ...patch } : s)));

  const save = (status?: EditorPage["status"]) =>
    start(async () => {
      const r = await savePage(page?.id ?? null, {
        title: v.title, slug: v.slug, excerpt: v.excerpt, body: v.body,
        sections: v.sections.map((s) => ({ heading: s.heading, body: s.body, media_id: s.media?.id ?? null, video_url: s.video_url ?? "" })),
        featured_media_id: v.featured?.id ?? null, gallery_media_ids: v.gallery.map((g) => g.id),
        status: status ?? v.status, show_in_sitemap: v.show_in_sitemap, seo_title: v.seo_title, seo_description: v.seo_description,
        seo_image_id: v.seo_image?.id ?? null, noindex: v.noindex, expected_updated_at: updatedAt,
      });
      toast.result(r);
      if (!r.ok) return setErrors(r.fieldErrors ?? {});
      setErrors({});
      setDirty(false);
      if (status) setV((p) => ({ ...p, status }));
      setUpdatedAt(r.data!.updated_at);
      if (!page) router.replace(`/admin/pages/${r.data!.id}`);
      else router.refresh();
    });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <fieldset disabled={!canWrite} className="min-w-0 space-y-6">
        {isSystem && <Notice tone="info">This is a core page. Its address ({path}) is fixed; you can change all of its content.</Notice>}
        <Card title="Page">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title *" htmlFor="pg-title" error={errors.title}>
              <input
                id="pg-title"
                className="admin-input"
                value={v.title}
                onChange={(e) => {
                  set("title", e.target.value);
                  if (!slugTouched && !isSystem) set("slug", slugify(e.target.value));
                }}
              />
            </Field>
            <Field label="Address *" htmlFor="pg-slug" error={errors.slug} help={isSystem ? "Fixed for core pages" : `${path} · use / for nested pages, e.g. guides/ring-sizes`}>
              <input
                id="pg-slug"
                className="admin-input font-mono"
                value={v.slug}
                disabled={isSystem}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value.toLowerCase());
                }}
              />
            </Field>
            <Field label="Introduction" htmlFor="pg-excerpt" className="sm:col-span-2" help="Shown under the title and used as the default search description">
              <textarea id="pg-excerpt" rows={2} maxLength={400} className="admin-textarea" value={v.excerpt} onChange={(e) => set("excerpt", e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card title="Main content">
          <MarkdownEditor label="Body" value={v.body} onChange={(x) => set("body", x)} rows={14} error={errors.body} />
        </Card>

        <Card
          title="Content sections"
          description="Optional blocks with a heading, text and an image, shown in order after the main content."
          actions={
            <button type="button" className="admin-btn-secondary h-8" onClick={() => set("sections", [...v.sections, { key: `n${Date.now()}`, heading: "", body: "", media: null, video_url: "" }])}>
              <Plus className="h-4 w-4" aria-hidden /> Add section
            </button>
          }
        >
          {v.sections.length === 0 ? (
            <p className="text-sm text-admin-muted">No sections.</p>
          ) : (
            <SortableList
              label="Page sections"
              items={v.sections}
              getKey={(s) => s.key}
              onChange={(next) => set("sections", next)}
              render={(s, i) => (
                <div className="grid gap-3 p-1 lg:grid-cols-[1fr_auto]">
                  <div className="space-y-3">
                    <Field label={`Section ${i + 1} heading`} htmlFor={`sec-h-${s.key}`}>
                      <input id={`sec-h-${s.key}`} className="admin-input" value={s.heading} onChange={(e) => setSection(s.key, { heading: e.target.value })} />
                    </Field>
                    <MarkdownEditor label={`Section ${i + 1} text`} value={s.body} onChange={(x) => setSection(s.key, { body: x })} rows={6} />
                    <button type="button" className="admin-btn-ghost h-8 text-red-600" onClick={() => set("sections", v.sections.filter((x) => x.key !== s.key))}>
                      Remove section
                    </button>
                  </div>
                  <div className="space-y-4 lg:w-80">
                    <ImageField label="Image" folder="pages" value={s.media} onChange={(a) => setSection(s.key, { media: pick(a) })} help={s.video_url ? "Used as the video's cover picture." : undefined} />
                    <VideoField label="Video (optional)" value={s.video_url ?? ""} onChange={(url) => setSection(s.key, { video_url: url })} help="Shown instead of the image." />
                  </div>
                </div>
              )}
            />
          )}
        </Card>

        <Card
          title="Images"
          actions={
            <button type="button" className="admin-btn-secondary h-8" onClick={() => setGalleryOpen(true)}>
              <ImagePlus className="h-4 w-4" aria-hidden /> Add to gallery
            </button>
          }
        >
          <div className="space-y-4">
            <ImageField label="Featured image" folder="pages" value={v.featured} onChange={(a) => set("featured", pick(a))} />
            {v.gallery.length > 0 && (
              <SortableList
                label="Gallery"
                items={v.gallery}
                getKey={(g) => g.id}
                onChange={(next) => set("gallery", next)}
                render={(g) => (
                  <div className="flex items-center gap-3">
                    <img src={thumbUrl(g)} alt="" className="h-12 w-12 rounded object-cover" />
                    <span className="flex-1 truncate text-sm">{g.alt_text || <span className="text-amber-600">Missing alt text</span>}</span>
                    <button type="button" className="admin-btn-ghost h-8 px-2" aria-label="Remove from gallery" onClick={() => set("gallery", v.gallery.filter((x) => x.id !== g.id))}>
                      <X className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                )}
              />
            )}
          </div>
          <MediaPicker open={galleryOpen} multiple folder="pages" onClose={() => setGalleryOpen(false)} onSelect={(assets) => set("gallery", [...v.gallery, ...assets.filter((a) => !v.gallery.some((g) => g.id === a.id)).map((a) => pick(a)!)])} />
        </Card>

        <Card title="Search engine optimisation">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <Field label="SEO title" htmlFor="pg-seo-title">
                <input id="pg-seo-title" maxLength={70} className="admin-input" value={v.seo_title} onChange={(e) => set("seo_title", e.target.value)} />
              </Field>
              <Field label="Meta description" htmlFor="pg-seo-desc">
                <textarea id="pg-seo-desc" rows={3} maxLength={170} className="admin-textarea" value={v.seo_description} onChange={(e) => set("seo_description", e.target.value)} />
              </Field>
              <ImageField label="Social sharing image" folder="pages" value={v.seo_image} onChange={(a) => set("seo_image", pick(a))} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={v.noindex} onChange={(e) => set("noindex", e.target.checked)} /> Hide from search engines (noindex)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={v.show_in_sitemap} onChange={(e) => set("show_in_sitemap", e.target.checked)} /> Include in sitemap
              </label>
            </div>
            <SerpPreview title={`${v.seo_title || v.title || "Page"} | Craftvik`} description={v.seo_description || v.excerpt} url={`craftvik.com${path === "/" ? "" : path.replace(/\//g, " › ")}`} />
          </div>
        </Card>
      </fieldset>

      <aside>
        <div className="space-y-6 xl:sticky xl:top-20">
          <Card title="Publishing">
            <fieldset disabled={!canWrite} className="space-y-3">
              <Field label="Status" htmlFor="pg-status">
                <select id="pg-status" className="admin-input" value={v.status} onChange={(e) => set("status", e.target.value as EditorPage["status"])}>
                  <option value="draft">Draft (hidden)</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived (hidden)</option>
                </select>
              </Field>
              <button type="submit" className="admin-btn-primary w-full" disabled={pending}>
                {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Save
              </button>
              {v.status !== "published" && (
                <button type="button" className="admin-btn-secondary w-full" disabled={pending} onClick={() => save("published")}>
                  Publish now
                </button>
              )}
              {page && (
                <Link href={`/preview/page/${page.id}`} target="_blank" className="admin-btn-ghost w-full">
                  <Eye className="h-4 w-4" aria-hidden /> Preview saved version
                </Link>
              )}
              {page?.status === "published" && (
                <Link href={pagePath(page)} target="_blank" className="block text-center text-xs text-admin-muted underline">
                  View on website
                </Link>
              )}
              {dirty && <p className="text-xs text-amber-600">Unsaved changes</p>}
            </fieldset>
          </Card>
          {page && !isSystem && canDelete && (
            <ConfirmButton className="admin-btn-ghost w-full text-red-600" title="Move this page to the trash?" description="It disappears from the website immediately and can be restored from Backup & Recovery → Trash." confirmLabel="Move to trash" action={() => trashPage(page.id)} onDone={(r) => r.ok && router.push("/admin/pages")}>
              <Trash2 className="h-4 w-4" aria-hidden /> Delete page
            </ConfirmButton>
          )}
        </div>
      </aside>
    </form>
  );
}
