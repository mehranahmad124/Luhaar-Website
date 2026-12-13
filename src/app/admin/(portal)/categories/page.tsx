import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { mediaByIds } from "@/lib/admin/queries";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { CategoryTree, type CategoryRow } from "@/components/admin/category-tree";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const session = await requirePermission("categories.read");
  const [{ data: cats }, { data: counts }] = await Promise.all([
    session.db.from("categories").select("id, name, slug, parent_id, display_order, is_published, is_featured, cover_media_id").is("deleted_at", null).order("display_order").order("name"),
    session.db.from("products").select("primary_category_id").is("deleted_at", null),
  ]);
  const media = await mediaByIds(session.db, (cats ?? []).map((c) => c.cover_media_id as string | null));
  const countMap = new Map<string, number>();
  for (const p of counts ?? []) if (p.primary_category_id) countMap.set(p.primary_category_id as string, (countMap.get(p.primary_category_id as string) ?? 0) + 1);

  const rows: CategoryRow[] = (cats ?? []).map((c) => ({
    id: c.id as string,
    name: c.name as string,
    slug: c.slug as string,
    parentId: (c.parent_id as string) ?? null,
    isPublished: c.is_published as boolean,
    isFeatured: c.is_featured as boolean,
    productCount: countMap.get(c.id as string) ?? 0,
    cover: c.cover_media_id ? (media.get(c.cover_media_id as string) ?? null) : null,
  }));

  return (
    <>
      <PageHeader
        title="Categories"
        description="Organise the catalogue. Drag to change the order shown on the website. Unpublished categories are hidden from visitors."
        crumbs={[{ label: "Categories" }]}
        actions={
          <>
            <a href="/admin/api/export/categories" className="admin-btn-secondary">
              <Download className="h-4 w-4" aria-hidden /> Export CSV
            </a>
            {session.can("categories.write") && (
              <Link href="/admin/categories/new" className="admin-btn-primary">
                <Plus className="h-4 w-4" aria-hidden /> Add category
              </Link>
            )}
          </>
        }
      />
      {rows.length === 0 ? (
        <EmptyState title="No categories yet" description="Create your first category to start organising products." />
      ) : (
        <CategoryTree rows={rows} canWrite={session.can("categories.write")} />
      )}
    </>
  );
}
