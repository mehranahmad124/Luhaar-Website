import Link from "next/link";
import { Download, Plus, Upload, SlidersHorizontal } from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { clampInt, firstParam } from "@/lib/utils";
import { PageHeader, Pager, withParams } from "@/components/admin/ui";
import { ProductTable, type ProductRow } from "@/components/admin/product-table";

export const metadata = { title: "Products" };
const PER_PAGE = 25;

const SORTS: Record<string, { column: string; ascending: boolean }> = {
  updated: { column: "updated_at", ascending: false },
  name: { column: "name", ascending: true },
  sku: { column: "sku", ascending: true },
  newest: { column: "created_at", ascending: false },
  order: { column: "display_order", ascending: true },
};

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requirePermission("products.read");
  const sp = await searchParams;
  const params = {
    q: firstParam(sp.q)?.trim().slice(0, 100),
    status: firstParam(sp.status),
    category: firstParam(sp.category),
    featured: firstParam(sp.featured),
    sort: firstParam(sp.sort) ?? "updated",
  };
  const page = clampInt(firstParam(sp.page), 1, 1000, 1);
  const sort = SORTS[params.sort] ?? SORTS.updated!;

  let query = session.db
    .from("products")
    .select("id, name, sku, slug, status, is_featured, is_new_arrival, published_at, updated_at, category:categories!products_primary_category_id_fkey(name), product_images(media_id, is_primary, media:media_assets(path, alt_text))", { count: "exact" })
    .is("deleted_at", null)
    .order(sort.column, { ascending: sort.ascending })
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  if (params.q) {
    const q = params.q.replace(/[%,()]/g, " ");
    query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%,slug.ilike.%${q}%`);
  }
  if (params.status && ["draft", "published", "archived"].includes(params.status)) query = query.eq("status", params.status);
  if (params.category) query = query.eq("primary_category_id", params.category);
  if (params.featured === "1") query = query.eq("is_featured", true);

  const [{ data, count, error }, { data: categories }] = await Promise.all([query, session.db.from("categories").select("id, name").is("deleted_at", null).order("name")]);
  if (error) throw new Error(error.message);

  const rows: ProductRow[] = (data ?? []).map((p) => {
    const images = (p.product_images ?? []) as unknown as { is_primary: boolean; media: { path: string; alt_text: string } | null }[];
    const primary = images.find((i) => i.is_primary) ?? images[0];
    const scheduled = p.status === "published" && p.published_at && new Date(p.published_at as string) > new Date();
    return {
      id: p.id as string,
      name: p.name as string,
      sku: p.sku as string,
      slug: p.slug as string,
      status: scheduled ? "scheduled" : (p.status as string),
      isFeatured: p.is_featured as boolean,
      isNew: p.is_new_arrival as boolean,
      category: (p.category as unknown as { name: string } | null)?.name ?? null,
      thumb: primary?.media?.path ?? null,
      updatedAt: p.updated_at as string,
    };
  });
  const total = count ?? 0;

  return (
    <>
      <PageHeader
        title="Products"
        description="Create, edit and publish catalogue products. Prices are never shown on the website."
        crumbs={[{ label: "Products" }]}
        actions={
          <>
            <Link href="/admin/products/specifications" className="admin-btn-secondary">
              <SlidersHorizontal className="h-4 w-4" aria-hidden /> Specification fields
            </Link>
            <a href="/admin/api/export/products" className="admin-btn-secondary">
              <Download className="h-4 w-4" aria-hidden /> Export CSV
            </a>
            {session.can("products.write") && (
              <>
                <Link href="/admin/products/import" className="admin-btn-secondary">
                  <Upload className="h-4 w-4" aria-hidden /> Import CSV
                </Link>
                <Link href="/admin/products/new" className="admin-btn-primary">
                  <Plus className="h-4 w-4" aria-hidden /> Add New Product
                </Link>
              </>
            )}
          </>
        }
      />

      <form method="get" className="admin-card mb-4 flex flex-wrap items-end gap-3 p-3" role="search" aria-label="Filter products">
        <div className="min-w-48 flex-1">
          <label htmlFor="p-q" className="admin-label">
            Search
          </label>
          <input id="p-q" name="q" type="search" defaultValue={params.q} placeholder="Name, reference or slug" className="admin-input" />
        </div>
        <div>
          <label htmlFor="p-status" className="admin-label">
            Status
          </label>
          <select id="p-status" name="status" defaultValue={params.status ?? ""} className="admin-input">
            <option value="">All</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div>
          <label htmlFor="p-cat" className="admin-label">
            Category
          </label>
          <select id="p-cat" name="category" defaultValue={params.category ?? ""} className="admin-input">
            <option value="">All</option>
            {(categories ?? []).map((c) => (
              <option key={c.id as string} value={c.id as string}>
                {c.name as string}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="p-sort" className="admin-label">
            Sort
          </label>
          <select id="p-sort" name="sort" defaultValue={params.sort} className="admin-input">
            <option value="updated">Recently updated</option>
            <option value="newest">Newest</option>
            <option value="name">Name</option>
            <option value="sku">Reference</option>
            <option value="order">Display order</option>
          </select>
        </div>
        <label className="flex h-9 items-center gap-2 text-sm">
          <input type="checkbox" name="featured" value="1" defaultChecked={params.featured === "1"} /> Featured only
        </label>
        <button type="submit" className="admin-btn-primary">
          Apply
        </button>
        {(params.q || params.status || params.category || params.featured) && (
          <Link href="/admin/products" className="admin-btn-ghost">
            Clear
          </Link>
        )}
      </form>

      <ProductTable rows={rows} canPublish={session.can("products.publish")} canDelete={session.can("products.delete")} canWrite={session.can("products.write")} />
      <Pager page={page} pageCount={Math.ceil(total / PER_PAGE)} total={total} hrefFor={(p) => withParams("/admin/products", params, { page: p })} />
    </>
  );
}
