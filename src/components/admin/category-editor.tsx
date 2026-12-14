"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { saveCategory, trashCategory } from "@/lib/admin/actions/categories";
import type { CategoryOption } from "@/lib/admin/queries";
import { slugify } from "@/lib/utils";
import { Card, Field, Notice } from "@/components/admin/ui";
import { ConfirmButton, SerpPreview, useUnsavedChanges } from "@/components/admin/client-ui";
import { ImageField } from "@/components/admin/media";
import { toast } from "@/components/admin/toast";

type Img = { id: string; path: string; alt_text: string };
export interface EditorCategory {
  id: string;
  name: string;
  slug: string;
  parent_id: string;
  description: string;
  display_order: number;
  is_published: boolean;
  is_featured: boolean;
  cover: Img | null;
  seo_title: string;
  seo_description: string;
  seo_image: Img | null;
  noindex: boolean;
  deleted_at: string | null;
}

const EMPTY: Omit<EditorCategory, "id" | "deleted_at"> = {
  name: "", slug: "", parent_id: "", description: "", display_order: 100, is_published: false, is_featured: false, cover: null, seo_title: "", seo_description: "", seo_image: null, noindex: false,
};

export function CategoryEditor({ category, productCount, parents, canWrite, canDelete }: { category: EditorCategory | null; productCount: number; parents: CategoryOption[]; canWrite: boolean; canDelete: boolean }) {
  const [v, setV] = useState(category ?? { ...EMPTY, id: "", deleted_at: null });
  const [dirty, setDirty] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reassign, setReassign] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  useUnsavedChanges(dirty && !pending);

  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) => {
    setV((prev) => ({ ...prev, [k]: value }));
    setDirty(true);
  };

  const save = () =>
    start(async () => {
      const r = await saveCategory(category?.id ?? null, {
        name: v.name, slug: v.slug, parent_id: v.parent_id, description: v.description, display_order: v.display_order,
        is_published: v.is_published, is_featured: v.is_featured, cover_media_id: v.cover?.id ?? null,
        seo_title: v.seo_title, seo_description: v.seo_description, seo_image_id: v.seo_image?.id ?? null, noindex: v.noindex,
      });
      toast.result(r);
      if (!r.ok) return setErrors(r.fieldErrors ?? {});
      setErrors({});
      setDirty(false);
      if (!category) router.replace(`/admin/categories/${r.data!.id}`);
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
        {category?.deleted_at && <Notice tone="warning">This category is in the trash. Restore it from Backup & Recovery → Trash.</Notice>}
        <Card title="Category details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name *" htmlFor="c-name" error={errors.name}>
              <input
                id="c-name"
                className="admin-input"
                value={v.name}
                onChange={(e) => {
                  set("name", e.target.value);
                  if (!slugTouched) set("slug", slugify(e.target.value));
                }}
              />
            </Field>
            <Field label="URL slug *" htmlFor="c-slug" error={errors.slug} help={`/collections/${v.slug || "…"}`}>
              <input
                id="c-slug"
                className="admin-input font-mono"
                value={v.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value);
                }}
              />
            </Field>
            <Field label="Parent category" htmlFor="c-parent" error={errors.parent_id} help="Leave empty for a top-level category">
              <select id="c-parent" className="admin-input" value={v.parent_id} onChange={(e) => set("parent_id", e.target.value)}>
                <option value="">— None (top level) —</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {"— ".repeat(p.depth)}
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Display order" htmlFor="c-order" help="Lower numbers appear first">
              <input id="c-order" type="number" className="admin-input" value={v.display_order} onChange={(e) => set("display_order", Number(e.target.value))} />
            </Field>
            <Field label="Description" htmlFor="c-desc" className="sm:col-span-2" help={`${v.description.length}/1000`}>
              <textarea id="c-desc" rows={4} maxLength={1000} className="admin-textarea" value={v.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
            <div className="sm:col-span-2">
              <ImageField label="Cover image" folder="categories" value={v.cover} onChange={(a) => set("cover", a ? { id: a.id, path: a.path, alt_text: a.alt_text } : null)} />
            </div>
          </div>
        </Card>

        <Card title="Search engine optimisation">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <Field label="SEO title" htmlFor="c-seo-title">
                <input id="c-seo-title" maxLength={70} className="admin-input" value={v.seo_title} onChange={(e) => set("seo_title", e.target.value)} />
              </Field>
              <Field label="Meta description" htmlFor="c-seo-desc">
                <textarea id="c-seo-desc" rows={3} maxLength={170} className="admin-textarea" value={v.seo_description} onChange={(e) => set("seo_description", e.target.value)} />
              </Field>
              <ImageField label="Social sharing image" folder="categories" value={v.seo_image} onChange={(a) => set("seo_image", a ? { id: a.id, path: a.path, alt_text: a.alt_text } : null)} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={v.noindex} onChange={(e) => set("noindex", e.target.checked)} /> Hide from search engines (noindex)
              </label>
            </div>
            <SerpPreview title={`${v.seo_title || v.name || "Category"} | Craftvik`} description={v.seo_description || v.description} url={`craftvik.com › collections › ${v.slug}`} />
          </div>
        </Card>
      </fieldset>

      <aside className="space-y-6">
        <Card title="Visibility">
          <fieldset disabled={!canWrite} className="space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={v.is_published} onChange={(e) => set("is_published", e.target.checked)} /> Published (visible on the website)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={v.is_featured} onChange={(e) => set("is_featured", e.target.checked)} /> Featured on the homepage
            </label>
            <button type="submit" className="admin-btn-primary w-full" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              Save category
            </button>
            {category && v.is_published && (
              <Link href={`/collections/${category.slug}`} target="_blank" className="block text-center text-xs text-admin-muted underline">
                View on website
              </Link>
            )}
          </fieldset>
        </Card>

        {category && canDelete && !category.deleted_at && (
          <Card title="Delete">
            <p className="mb-3 text-sm text-admin-muted">{productCount} product(s) use this as their main category.</p>
            <Field label="Move products and subcategories to" htmlFor="c-reassign">
              <select id="c-reassign" className="admin-input" value={reassign} onChange={(e) => setReassign(e.target.value)}>
                <option value="">— Choose —</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {"— ".repeat(p.depth)}
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="mt-3">
              <ConfirmButton
                className="admin-btn-ghost w-full text-red-600"
                title={`Move “${category.name}” to the trash?`}
                description={reassign ? "Its products and subcategories will be moved to the category you chose." : "The category must be empty, or choose where to move its contents."}
                confirmLabel="Move to trash"
                action={() => trashCategory(category.id, reassign || null)}
                onDone={(r) => r.ok && router.push("/admin/categories")}
              >
                <Trash2 className="h-4 w-4" aria-hidden /> Delete category
              </ConfirmButton>
            </div>
          </Card>
        )}
      </aside>
    </form>
  );
}
