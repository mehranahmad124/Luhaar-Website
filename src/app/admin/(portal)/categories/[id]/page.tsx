import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { categoryOptions, mediaByIds } from "@/lib/admin/queries";
import { PageHeader } from "@/components/admin/ui";
import { CategoryEditor, type EditorCategory } from "@/components/admin/category-editor";

export const metadata = { title: "Edit category" };

export default async function CategoryEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requirePermission("categories.read");
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();

  let category: EditorCategory | null = null;
  let productCount = 0;
  if (!isNew) {
    const { data } = await session.db.from("categories").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    const [media, { count }] = await Promise.all([
      mediaByIds(session.db, [data.cover_media_id, data.seo_image_id]),
      session.db.from("products").select("id", { count: "exact", head: true }).eq("primary_category_id", id).is("deleted_at", null),
    ]);
    productCount = count ?? 0;
    category = {
      id: data.id,
      name: data.name,
      slug: data.slug,
      parent_id: data.parent_id ?? "",
      description: data.description ?? "",
      display_order: data.display_order,
      is_published: data.is_published,
      is_featured: data.is_featured,
      cover: data.cover_media_id ? (media.get(data.cover_media_id) ?? null) : null,
      seo_title: data.seo_title ?? "",
      seo_description: data.seo_description ?? "",
      seo_image: data.seo_image_id ? (media.get(data.seo_image_id) ?? null) : null,
      noindex: data.noindex,
      deleted_at: data.deleted_at,
    };
  }
  const options = await categoryOptions(session.db);

  return (
    <>
      <PageHeader title={category ? category.name : "New category"} crumbs={[{ label: "Categories", href: "/admin/categories" }, { label: category ? category.name : "New" }]} />
      <CategoryEditor
        category={category}
        productCount={productCount}
        parents={options.filter((o) => o.id !== category?.id)}
        canWrite={session.can("categories.write")}
        canDelete={session.can("categories.delete")}
      />
    </>
  );
}
