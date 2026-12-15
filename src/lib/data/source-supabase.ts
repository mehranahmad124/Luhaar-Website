import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAnonClient } from "@/lib/supabase/server";
import { mediaUrl, toMediaImage, type MediaRow } from "@/lib/media";
import { normalisePath } from "@/lib/urls";
import type {
  CategorySummary,
  HomepageSection,
  MediaImage,
  NavItem,
  ProductCard,
  ProductDetail,
  PublicPage,
  PublicSettings,
} from "@/lib/types";
import {
  DEFAULT_ANALYTICS,
  DEFAULT_BRANDING,
  DEFAULT_BUSINESS,
  DEFAULT_PREFERENCES,
  DEFAULT_SEO,
} from "@/lib/data/defaults";
import type { FilterOption, PublicSource, SearchParams, SearchResult, SitemapData } from "@/lib/data/source";

import { AVAILABILITY, DEFAULT_SALES, type Availability, type SalesDetails } from "@/lib/sales";

type Row = Record<string, unknown>;

function db() {
  return createAnonClient();
}

function fail(context: string, error: { message: string } | null): never {
  throw new Error(`[public-data] ${context}: ${error?.message ?? "unknown error"}`);
}

async function getMedia(ids: (string | null | undefined)[]): Promise<Map<string, MediaImage>> {
  const unique = [...new Set(ids.filter((v): v is string => Boolean(v)))];
  const map = new Map<string, MediaImage>();
  if (unique.length === 0) return map;
  const { data, error } = await db().rpc("get_public_media", { p_ids: unique });
  if (error) fail("media", error);
  for (const row of (data ?? []) as MediaRow[]) {
    const img = toMediaImage(row);
    if (img) map.set(img.id, img);
  }
  return map;
}

const CARD_SELECT =
  "id, name, sku, slug, is_new_arrival, primary_category_id, category:categories!products_primary_category_id_fkey(name, slug), product_images(media_id, position, is_primary)";

interface CardRow {
  id: string;
  name: string;
  sku: string;
  slug: string;
  is_new_arrival: boolean;
  primary_category_id: string | null;
  category: { name: string; slug: string } | null;
  product_images: { media_id: string; position: number; is_primary: boolean }[];
}

function primaryImageId(row: CardRow): string | null {
  const imgs = [...(row.product_images ?? [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.position - b.position);
  return imgs[0]?.media_id ?? null;
}

async function toCards(rows: CardRow[]): Promise<ProductCard[]> {
  const media = await getMedia(rows.map(primaryImageId));
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    sku: r.sku,
    slug: r.slug,
    isNewArrival: r.is_new_arrival,
    category: r.category ? { name: r.category.name, slug: r.category.slug } : null,
    image: media.get(primaryImageId(r) ?? "") ?? null,
  }));
}

async function getProductCards(ids: string[]): Promise<ProductCard[]> {
  if (ids.length === 0) return [];
  const { data, error } = await db().from("products").select(CARD_SELECT).in("id", ids);
  if (error) fail("product cards", error);
  const cards = await toCards((data ?? []) as unknown as CardRow[]);
  const order = new Map(ids.map((id, i) => [id, i]));
  return cards.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

function settingValue<T>(rows: Row[], key: string, fallback: T): T {
  const row = rows.find((r) => r.key === key);
  if (!row) return fallback;
  const value = row.value as T;
  if (Array.isArray(fallback)) return (Array.isArray(value) ? value : fallback) as T;
  return { ...fallback, ...(value as object) } as T;
}

function buildTree(items: { id: string; parent_id: string | null; label: string; url: string; open_in_new_tab: boolean; auto_categories: boolean; position: number }[], categories: CategorySummary[]): NavItem[] {
  const byParent = new Map<string | null, typeof items>();
  for (const item of items) {
    const list = byParent.get(item.parent_id) ?? [];
    list.push(item);
    byParent.set(item.parent_id, list);
  }
  const build = (parent: string | null): NavItem[] =>
    (byParent.get(parent) ?? [])
      .sort((a, b) => a.position - b.position)
      .map((item) => ({
        id: item.id,
        label: item.label,
        url: item.url,
        openInNewTab: item.open_in_new_tab,
        children: item.auto_categories
          ? categories
              .filter((c) => !c.parentId)
              .map((c) => ({ id: c.id, label: c.name, url: `/collections/${c.slug}`, openInNewTab: false, children: [] }))
          : build(item.id),
      }));
  return build(null);
}

async function mapCategories(rows: Row[]): Promise<CategorySummary[]> {
  const media = await getMedia(rows.flatMap((r) => [r.cover_media_id as string, r.seo_image_id as string]));
  return rows.map((r) => ({
    id: r.id as string,
    name: r.name as string,
    slug: r.slug as string,
    description: (r.description as string) ?? "",
    parentId: (r.parent_id as string) ?? null,
    displayOrder: r.display_order as number,
    isFeatured: Boolean(r.is_featured),
    cover: media.get(r.cover_media_id as string) ?? null,
    seoTitle: (r.seo_title as string) ?? null,
    seoDescription: (r.seo_description as string) ?? null,
    seoImage: media.get(r.seo_image_id as string) ?? null,
    noindex: Boolean(r.noindex),
    updatedAt: r.updated_at as string,
  }));
}

async function mapPage(r: Row): Promise<PublicPage> {
  const sections = (r.sections as { heading: string; body: string; media_id: string | null }[]) ?? [];
  const gallery = (r.gallery_media_ids as string[]) ?? [];
  const media = await getMedia([r.featured_media_id as string, r.seo_image_id as string, ...gallery, ...sections.map((s) => s.media_id)]);
  return {
    id: r.id as string,
    systemKey: (r.system_key as string) ?? null,
    title: r.title as string,
    slug: r.slug as string,
    excerpt: (r.excerpt as string) ?? "",
    body: (r.body as string) ?? "",
    sections: sections.map((s) => ({ ...s, media: s.media_id ? (media.get(s.media_id) ?? null) : null })),
    featured: media.get(r.featured_media_id as string) ?? null,
    gallery: gallery.map((id) => media.get(id)).filter((m): m is MediaImage => Boolean(m)),
    seoTitle: (r.seo_title as string) ?? null,
    seoDescription: (r.seo_description as string) ?? null,
    seoImage: media.get(r.seo_image_id as string) ?? null,
    noindex: Boolean(r.noindex),
    updatedAt: r.updated_at as string,
  };
}

export const supabaseSource: PublicSource = {
  getMedia,
  getProductCards,

  async getSettings(): Promise<PublicSettings> {
    const { data, error } = await db().from("site_settings").select("key, value").eq("is_public", true);
    if (error) fail("settings", error);
    const rows = (data ?? []) as Row[];
    const branding = settingValue(rows, "branding", DEFAULT_BRANDING);
    branding.colors = { ...DEFAULT_BRANDING.colors, ...branding.colors };
    const preferences = settingValue(rows, "preferences", DEFAULT_PREFERENCES);
    const media = await getMedia([branding.logo_media_id, branding.alt_logo_media_id, preferences.default_share_image_id]);
    return {
      business: settingValue(rows, "business", DEFAULT_BUSINESS),
      social: settingValue(rows, "social", [] as PublicSettings["social"]),
      branding,
      preferences,
      seo: settingValue(rows, "seo", DEFAULT_SEO),
      analytics: settingValue(rows, "analytics", DEFAULT_ANALYTICS),
      logo: media.get(branding.logo_media_id ?? "") ?? null,
      lightLogo: media.get(branding.alt_logo_media_id ?? "") ?? null,
      shareImage: media.get(preferences.default_share_image_id ?? "") ?? null,
    };
  },

  async getCategories() {
    const { data, error } = await db()
      .from("categories")
      .select("id, name, slug, description, parent_id, display_order, is_featured, cover_media_id, seo_title, seo_description, seo_image_id, noindex, updated_at")
      .order("display_order")
      .order("name");
    if (error) fail("categories", error);
    return mapCategories((data ?? []) as Row[]);
  },

  async getNavigation(categories) {
    const { data, error } = await db()
      .from("navigation_items")
      .select("id, parent_id, label, url, open_in_new_tab, auto_categories, position, menu:navigation_menus(key)")
      .eq("is_visible", true)
      .order("position");
    if (error) fail("navigation", error);
    const rows = (data ?? []) as unknown as (Parameters<typeof buildTree>[0][number] & { menu: { key: string } | null })[];
    return {
      main: buildTree(rows.filter((r) => r.menu?.key === "main"), categories),
      footer: buildTree(rows.filter((r) => r.menu?.key === "footer"), categories),
    };
  },

  async searchProducts(params: SearchParams): Promise<SearchResult> {
    const { data, error } = await db().rpc("search_products", {
      p_query: params.query || null,
      p_category_slug: params.categorySlug || null,
      p_filters: params.filters ?? {},
      p_sort: params.sort,
      p_limit: params.perPage,
      p_offset: (params.page - 1) * params.perPage,
    });
    if (error) fail("search", error);
    const rows = (data ?? []) as { id: string; total_count: number }[];
    const total = Number(rows[0]?.total_count ?? 0);
    return { items: await getProductCards(rows.map((r) => r.id)), total };
  },

  async getFilterOptions(categorySlug): Promise<FilterOption[]> {
    const { data, error } = await db().rpc("product_filter_options", { p_category_slug: categorySlug || null });
    if (error) fail("filter options", error);
    const groups = new Map<string, FilterOption>();
    for (const row of (data ?? []) as { key: string; label: string; value: string; product_count: number }[]) {
      const g = groups.get(row.key) ?? { key: row.key, label: row.label, values: [] };
      g.values.push({ value: row.value, count: Number(row.product_count) });
      groups.set(row.key, g);
    }
    return [...groups.values()];
  },

  getProductBySlug: (slug) => loadProductDetail(db(), "slug", slug),

  async getFeaturedProducts(limit) {
    const { data, error } = await db()
      .from("products")
      .select(CARD_SELECT)
      .eq("is_featured", true)
      .order("featured_order")
      .order("published_at", { ascending: false })
      .limit(limit);
    if (error) fail("featured", error);
    return toCards((data ?? []) as unknown as CardRow[]);
  },

  async getRelatedProducts(productId, categoryId, limit) {
    if (!categoryId) return [];
    const { data, error } = await db()
      .from("products")
      .select(CARD_SELECT)
      .eq("primary_category_id", categoryId)
      .neq("id", productId)
      .order("display_order")
      .order("published_at", { ascending: false })
      .limit(limit);
    if (error) fail("related", error);
    return toCards((data ?? []) as unknown as CardRow[]);
  },

  async getPage(by) {
    let query = db().from("pages").select("*");
    query = "systemKey" in by ? query.eq("system_key", by.systemKey) : query.eq("slug", by.slug).is("system_key", null);
    const { data, error } = await query.maybeSingle();
    if (error) fail("page", error);
    return data ? mapPage(data as Row) : null;
  },

  async getHomepage() {
    const { data, error } = await db().from("homepage_revisions").select("sections").order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) fail("homepage", error);
    const sections = ((data?.sections as HomepageSection[]) ?? []).filter((s) => s.is_enabled);
    return sections.sort((a, b) => a.position - b.position);
  },

  async findRedirect(path) {
    const { data, error } = await db()
      .from("seo_redirects")
      .select("destination_path, status_code")
      .eq("source_path", normalisePath(path))
      .maybeSingle();
    if (error) return null;
    return data ? { destination: data.destination_path as string, status: data.status_code as number } : null;
  },

  async getSitemap(): Promise<SitemapData> {
    const [products, pages] = await Promise.all([
      db().from("products").select("slug, updated_at, noindex, product_images(media_id, position, is_primary)").order("updated_at", { ascending: false }).limit(5000),
      db().from("pages").select("slug, system_key, updated_at, noindex, show_in_sitemap"),
    ]);
    if (products.error) fail("sitemap products", products.error);
    if (pages.error) fail("sitemap pages", pages.error);
    type Row = { slug: string; updated_at: string; noindex: boolean; product_images: { media_id: string; position: number; is_primary: boolean }[] | null };
    const rows = ((products.data ?? []) as unknown as Row[]).filter((p) => !p.noindex);
    const ordered = (p: Row) => [...(p.product_images ?? [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.position - b.position).map((i) => i.media_id);
    // One lookup for every product photo (sent in the request body, so its size is not limited by URL length).
    const media = await getMedia(rows.flatMap(ordered));
    return {
      products: rows.map((p) => ({
        slug: p.slug,
        updatedAt: p.updated_at,
        images: ordered(p)
          .map((id) => media.get(id))
          .filter((m): m is MediaImage => Boolean(m && !m.isPlaceholder))
          .map((m) => mediaUrl(m.path)),
      })),
      pages: (pages.data ?? [])
        .filter((p) => !p.noindex && p.show_in_sitemap)
        .map((p) => ({ slug: p.slug as string, systemKey: (p.system_key as string) ?? null, updatedAt: p.updated_at as string })),
    };
  },
};

/** Exposed for staff previews, which read drafts through the signed-in (RLS-checked) client. */
export { mapPage as mapPageRow };

/**
 * The product's video link, read on its own so product pages keep working on a database
 * where the video column has not been added yet (migration 20261215000100).
 */
async function loadProductVideo(client: SupabaseClient, id: string): Promise<string | null> {
  const { data, error } = await client.from("products").select("video_url").eq("id", id).maybeSingle();
  if (error) return null;
  return ((data as { video_url?: string | null } | null)?.video_url ?? null) || null;
}

/**
 * Availability, minimum order, lead time and the price. The price row is only readable when
 * it is shown on the website. Works on a database without migration 20261217000100 (defaults).
 */
async function loadProductSales(client: SupabaseClient, id: string): Promise<SalesDetails> {
  const [{ data: p, error: pErr }, { data: price, error: priceErr }] = await Promise.all([
    client.from("products").select("availability, min_order_qty, lead_time").eq("id", id).maybeSingle(),
    client.from("product_prices").select("amount, currency, show_on_website").eq("product_id", id).maybeSingle(),
  ]);
  const row = pErr ? null : (p as { availability?: string; min_order_qty?: number | null; lead_time?: string | null } | null);
  const shown = !priceErr && price && (price as { show_on_website: boolean }).show_on_website ? (price as { amount: number | string; currency: string }) : null;
  return {
    availability: row?.availability && row.availability in AVAILABILITY ? (row.availability as Availability) : DEFAULT_SALES.availability,
    minOrderQty: row?.min_order_qty ?? null,
    leadTime: row?.lead_time || null,
    price: shown ? { amount: Number(shown.amount), currency: shown.currency } : null,
  };
}

export async function loadProductDetail(client: SupabaseClient, column: "slug" | "id", value: string): Promise<ProductDetail | null> {
    const { data, error } = await client
      .from("products")
      .select(
        `id, name, sku, slug, is_new_arrival, primary_category_id, short_description, description, craftsmanship_notes, care_instructions,
         customization_available, customization_notes, seo_title, seo_description, canonical_url, seo_image_id, noindex, updated_at,
         category:categories!products_primary_category_id_fkey(id, name, slug, parent_id),
         product_images(media_id, position, is_primary),
         product_specifications(value_text, value_number, unit, definition:specification_definitions(key, label, display_order)),
         product_tags(tag:tags(name))`,
      )
      .eq(column, value)
      .maybeSingle();
    if (error) fail("product", error);
    if (!data) return null;
    const r = data as unknown as {
      id: string; name: string; sku: string; slug: string; is_new_arrival: boolean; primary_category_id: string | null;
      short_description: string; description: string; craftsmanship_notes: string; care_instructions: string;
      customization_available: boolean; customization_notes: string; seo_title: string | null; seo_description: string | null;
      canonical_url: string | null; seo_image_id: string | null; noindex: boolean; updated_at: string;
      category: { id: string; name: string; slug: string; parent_id: string | null } | null;
      product_images: { media_id: string; position: number; is_primary: boolean }[];
      product_specifications: { value_text: string | null; value_number: number | null; unit: string | null; definition: { key: string; label: string; display_order: number } | null }[];
      product_tags: { tag: { name: string } | null }[];
    };
    const imageRows = [...r.product_images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.position - b.position);
    const [media, videoUrl, sales] = await Promise.all([getMedia([...imageRows.map((i) => i.media_id), r.seo_image_id]), loadProductVideo(client, r.id), loadProductSales(client, r.id)]);
    const images = imageRows.map((i) => media.get(i.media_id)).filter((m): m is MediaImage => Boolean(m));

    // Category trail (parent → child) for breadcrumbs.
    const trail: { name: string; slug: string }[] = [];
    if (r.category) {
      trail.unshift({ name: r.category.name, slug: r.category.slug });
      let parentId = r.category.parent_id;
      for (let depth = 0; parentId && depth < 5; depth++) {
        const { data: parent } = await client.from("categories").select("name, slug, parent_id").eq("id", parentId).maybeSingle();
        if (!parent) break;
        trail.unshift({ name: parent.name as string, slug: parent.slug as string });
        parentId = parent.parent_id as string | null;
      }
    }

    return {
      id: r.id,
      name: r.name,
      sku: r.sku,
      slug: r.slug,
      isNewArrival: r.is_new_arrival,
      category: r.category ? { name: r.category.name, slug: r.category.slug } : null,
      image: images[0] ?? null,
      images,
      shortDescription: r.short_description,
      description: r.description,
      craftsmanshipNotes: r.craftsmanship_notes,
      careInstructions: r.care_instructions,
      customizationAvailable: r.customization_available,
      customizationNotes: r.customization_notes,
      specs: r.product_specifications
        .filter((s) => s.definition && (s.value_text || s.value_number !== null))
        .sort((a, b) => a.definition!.display_order - b.definition!.display_order)
        .map((s) => ({
          key: s.definition!.key,
          label: s.definition!.label,
          value: s.value_text ?? `${Number(s.value_number)}${s.unit ? ` ${s.unit}` : ""}`,
        })),
      tags: r.product_tags.map((t) => t.tag?.name).filter((t): t is string => Boolean(t)),
      categoryTrail: trail,
      seoTitle: r.seo_title,
      seoDescription: r.seo_description,
      canonicalUrl: r.canonical_url,
      videoUrl,
      sales,
      seoImage: media.get(r.seo_image_id ?? "") ?? null,
      noindex: r.noindex,
      primaryCategoryId: r.primary_category_id,
      updatedAt: r.updated_at,
    } satisfies ProductDetail;
}
