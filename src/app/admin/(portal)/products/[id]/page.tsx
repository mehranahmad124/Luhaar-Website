import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { categoryOptions, chatgptHelperSettings, chatgptInstructionContext, mediaByIds, specDefinitions } from "@/lib/admin/queries";
import { PageHeader } from "@/components/admin/ui";
import { ProductEditor, type EditorProduct } from "@/components/admin/product-editor";

export const metadata = { title: "Edit product" };

export default async function ProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requirePermission("products.read");
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();

  const [categories, defs, chatgpt] = await Promise.all([categoryOptions(session.db), specDefinitions(session.db), chatgptHelperSettings()]);
  const chatgptContext = await chatgptInstructionContext(session.db, categories, defs);
  let product: EditorProduct | null = null;

  if (!isNew) {
    const { data: p } = await session.db
      .from("products")
      .select("*, product_categories(category_id), product_images(media_id, position), product_specifications(definition_id, value_text, value_number, unit), product_tags(tag:tags(name))")
      .eq("id", id)
      .maybeSingle();
    if (!p) notFound();
    const images = ((p.product_images ?? []) as { media_id: string; position: number }[]).sort((a, b) => a.position - b.position);
    const media = await mediaByIds(session.db, [...images.map((i) => i.media_id), p.seo_image_id as string]);
    product = {
      id: p.id,
      name: p.name,
      sku: p.sku,
      slug: p.slug,
      primary_category_id: p.primary_category_id ?? "",
      extra_category_ids: ((p.product_categories ?? []) as { category_id: string }[]).map((c) => c.category_id),
      short_description: p.short_description,
      description: p.description,
      craftsmanship_notes: p.craftsmanship_notes,
      care_instructions: p.care_instructions,
      customization_available: p.customization_available,
      customization_notes: p.customization_notes,
      tags: ((p.product_tags ?? []) as { tag: { name: string } | null }[]).map((t) => t.tag?.name ?? "").filter(Boolean),
      is_featured: p.is_featured,
      is_new_arrival: p.is_new_arrival,
      display_order: p.display_order,
      status: p.status,
      published_at: p.published_at,
      canonical_url: p.canonical_url ?? "",
      video_url: (p.video_url as string | null | undefined) ?? "",
      seo_title: p.seo_title ?? "",
      seo_description: p.seo_description ?? "",
      seo_image: p.seo_image_id ? (media.get(p.seo_image_id) ?? null) : null,
      noindex: p.noindex,
      images: images.map((i) => media.get(i.media_id)).filter((m): m is NonNullable<typeof m> => Boolean(m)),
      specs: Object.fromEntries(
        ((p.product_specifications ?? []) as { definition_id: string; value_text: string | null; value_number: number | null; unit: string | null }[]).map((s) => [
          s.definition_id,
          { value_text: s.value_text ?? "", value_number: s.value_number === null ? "" : String(s.value_number), unit: s.unit ?? "" },
        ]),
      ),
      updated_at: p.updated_at,
      deleted_at: p.deleted_at,
    };
  }

  return (
    <>
      <PageHeader
        title={isNew ? "Add new product" : (product?.name ?? "Product")}
        crumbs={[{ label: "Products", href: "/admin/products" }, { label: isNew ? "New" : (product?.sku ?? "Edit") }]}
      />
      <ProductEditor
        product={product}
        categories={categories}
        specDefinitions={defs}
        chatgpt={chatgpt}
        chatgptContext={chatgptContext}
        canEditSettings={session.can("settings.write")}
        permissions={{ write: session.can("products.write"), publish: session.can("products.publish"), remove: session.can("products.delete") }}
      />
    </>
  );
}
