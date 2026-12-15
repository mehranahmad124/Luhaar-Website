"use server";

import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { audit, changedFields, dbError, refreshPublic, runAction, UserError, type ActionResult } from "@/lib/admin/core";
import { createSlugRedirect } from "@/lib/admin/redirects";
import type { StaffSession } from "@/lib/auth/session";
import { TAGS } from "@/lib/cache-tags";
import { slugify } from "@/lib/utils";
import { categoryCode, nextSku, uniqueSlug } from "@/lib/product-codes";
import { isMissingSalesSchema, SALES_MIGRATION_NEEDED } from "@/lib/sales";
import { createServiceClient } from "@/lib/supabase/server";
import { productSchema, type ProductData } from "@/lib/validation/admin";

const id = z.string().uuid();

async function syncRelations(db: SupabaseClient, productId: string, data: ProductData) {
  // The four kinds of links are independent, so they are replaced at the same time (much faster on a distant database).
  await Promise.all([
    // Additional categories
    replaceRows(db, "product_categories", productId, [...new Set(data.extra_category_ids)].filter((c) => c !== data.primary_category_id).map((category_id) => ({ product_id: productId, category_id })), "Saving categories"),
    // Images (order = position, first = primary)
    replaceRows(
      db,
      "product_images",
      productId,
      data.images
        .filter((img, i, arr) => arr.findIndex((x) => x.media_id === img.media_id) === i)
        .map((img, position) => ({ product_id: productId, media_id: img.media_id, position, is_primary: position === 0 })),
      "Saving images",
    ),
    // Specifications (only filled values are stored, so empty fields are never shown)
    replaceRows(
      db,
      "product_specifications",
      productId,
      data.specs
        .filter((s) => s.value_text || s.value_number !== null)
        .map((s) => ({ product_id: productId, definition_id: s.definition_id, value_text: s.value_number !== null ? null : s.value_text, value_number: s.value_number, unit: s.value_number !== null ? s.unit : null })),
      "Saving specifications",
    ),
    syncTags(db, productId, data.tags),
  ]);
}

/** Replaces all of a product's rows in one link table. */
async function replaceRows(db: SupabaseClient, table: string, productId: string, rows: Record<string, unknown>[], what: string) {
  const del = await db.from(table).delete().eq("product_id", productId);
  if (del.error) dbError(del.error, what);
  if (!rows.length) return;
  const { error } = await db.from(table).insert(rows);
  if (error) dbError(error, what);
}

async function syncTags(db: SupabaseClient, productId: string, names: string[]) {
  const tagNames = [...new Map(names.map((t) => [slugify(t), t.trim()])).entries()].filter(([slug]) => slug);
  const [del, upserted] = await Promise.all([
    db.from("product_tags").delete().eq("product_id", productId),
    tagNames.length ? db.from("tags").upsert(tagNames.map(([slug, name]) => ({ slug, name })), { onConflict: "slug" }).select("id") : Promise.resolve({ data: [] as { id: string }[], error: null }),
  ]);
  if (del.error) dbError(del.error, "Saving tags");
  if (upserted.error) dbError(upserted.error, "Saving tags");
  const tags = (upserted.data ?? []) as { id: string }[];
  if (tags.length) {
    const { error } = await db.from("product_tags").insert(tags.map((t) => ({ product_id: productId, tag_id: t.id })));
    if (error) dbError(error, "Saving tags");
  }
}

function assertCanSetStatus(session: StaffSession, from: string | null, to: string) {
  if ((from ?? "draft") !== to && to !== "draft" && !session.can("products.publish")) {
    throw new UserError("Your role can save drafts but not publish or archive products.");
  }
  if (from && from !== "draft" && to === "draft" && !session.can("products.publish")) {
    throw new UserError("Your role cannot unpublish products.");
  }
}

async function salesColumnsExist(db: SupabaseClient): Promise<boolean> {
  const { error } = await db.from("products").select("availability").limit(1);
  return !error;
}

/** Stores the optional price (its own table, so hidden prices stay private), or removes it when cleared. */
async function savePrice(db: SupabaseClient, productId: string, data: ProductData) {
  const res =
    data.price === null
      ? await db.from("product_prices").delete().eq("product_id", productId)
      : await db.from("product_prices").upsert({ product_id: productId, amount: data.price, currency: data.price_currency, show_on_website: data.show_price, updated_at: new Date().toISOString() });
  if (res.error) {
    if (isMissingSalesSchema(res.error.message)) {
      if (data.price !== null) throw new UserError(SALES_MIGRATION_NEEDED);
      return;
    }
    dbError(res.error, "Saving the price");
  }
}

const VIDEO_MIGRATION_NEEDED =
  "Product videos need a one-time database update. Run the file supabase/migrations/20261215000100_product_video.sql in the Supabase SQL editor, then save again.";

export async function saveProduct(productId: string | null, input: unknown): Promise<ActionResult<{ id: string; slug: string; updated_at: string }>> {
  return runAction("products.write", async (session) => {
    const data = productSchema.parse(input);
    const db = session.db;

    let existing: Record<string, unknown> | null = null;
    if (productId) {
      const { data: row } = await db.from("products").select("*").eq("id", id.parse(productId)).maybeSingle();
      if (!row) throw new UserError("This product no longer exists.");
      existing = row;
      if (data.expected_updated_at && row.updated_at !== data.expected_updated_at) {
        throw new UserError("This product was changed by someone else since you opened it. Reload the page to see the latest version (copy your changes first).");
      }
    }
    assertCanSetStatus(session, (existing?.status as string) ?? null, data.status);

    const wasPublished = existing?.status === "published";
    const publishedAt =
      data.published_at ??
      (data.status === "published" ? ((existing?.published_at as string | null) ?? new Date().toISOString()) : ((existing?.published_at as string | null) ?? null));

    // The video column arrives with migration 20261215000100; until it is applied, products save without it.
    const hasVideoColumn = existing ? "video_url" in existing : Boolean(data.video_url);
    if (existing && !hasVideoColumn && data.video_url) throw new UserError(VIDEO_MIGRATION_NEEDED);

    // Sales details arrive with migration 20261217000100; until it is applied, products save without them.
    const hasSalesColumns = existing ? "availability" in existing : await salesColumnsExist(db);
    const salesSet = data.availability !== "made_to_order" || data.min_order_qty !== null || data.lead_time !== null || data.price !== null;
    if (!hasSalesColumns && salesSet) throw new UserError(SALES_MIGRATION_NEEDED);

    const row = {
      ...(hasVideoColumn && { video_url: data.video_url || null }),
      ...(hasSalesColumns && { availability: data.availability, min_order_qty: data.min_order_qty, lead_time: data.lead_time }),
      name: data.name,
      sku: data.sku,
      slug: data.slug,
      primary_category_id: data.primary_category_id,
      short_description: data.short_description,
      description: data.description,
      craftsmanship_notes: data.craftsmanship_notes,
      care_instructions: data.care_instructions,
      customization_available: data.customization_available,
      customization_notes: data.customization_notes,
      status: data.status,
      is_featured: data.is_featured,
      is_new_arrival: data.is_new_arrival,
      display_order: data.display_order,
      published_at: publishedAt,
      seo_title: data.seo_title,
      seo_description: data.seo_description,
      canonical_url: data.canonical_url,
      seo_image_id: data.seo_image_id,
      noindex: data.noindex,
      updated_by: session.user.id,
    };

    let saved: { id: string; slug: string; updated_at: string };
    if (existing) {
      const { data: updated, error } = await db.from("products").update(row).eq("id", existing.id as string).select("id, slug, updated_at").single();
      if (error?.message.includes("video_url")) throw new UserError(VIDEO_MIGRATION_NEEDED);
      if (error || !updated) dbError(error, "Saving product");
      saved = updated as typeof saved;
    } else {
      const { data: created, error } = await db.from("products").insert({ ...row, created_by: session.user.id }).select("id, slug, updated_at").single();
      if (error?.message.includes("video_url")) throw new UserError(VIDEO_MIGRATION_NEEDED);
      if (error || !created) dbError(error, "Creating product");
      saved = created as typeof saved;
    }

    await Promise.all([syncRelations(db, saved.id, data), hasSalesColumns ? savePrice(db, saved.id, data) : null]);

    let redirected = false;
    if (existing && wasPublished && existing.slug !== data.slug) {
      redirected = await createSlugRedirect(db, `/products/${existing.slug}`, `/products/${data.slug}`, session.user.id);
    }

    // Re-read updated_at after relation triggers touched the row.
    const { data: fresh } = await db.from("products").select("updated_at").eq("id", saved.id).single();
    saved.updated_at = (fresh?.updated_at as string) ?? saved.updated_at;

    await audit(session, existing ? "product.update" : "product.create", "product", saved.id, {
      name: data.name,
      sku: data.sku,
      status: data.status,
      fields: existing ? changedFields(existing, row) : undefined,
      redirect: redirected ? `/products/${existing?.slug} → /products/${data.slug}` : undefined,
    });
    refreshPublic([TAGS.products, TAGS.redirects], ["/", "/collections", `/products/${data.slug}`, ...(existing ? [`/products/${existing.slug}`] : [])]);

    const message = data.status === "published" ? (wasPublished ? "Product updated on the website" : "Product published") : data.status === "archived" ? "Product archived" : "Draft saved";
    return { ok: true, message: redirected ? `${message} · redirect from the old URL created` : message, data: saved };
  });
}

export async function setProductStatus(ids: string[], status: "draft" | "published" | "archived"): Promise<ActionResult> {
  return runAction("products.publish", async (session) => {
    const list = z.array(id).min(1).max(200).parse(ids);
    const patch: Record<string, unknown> = { status, updated_by: session.user.id };
    const { data: rows, error } = await session.db.from("products").update(patch).in("id", list).is("deleted_at", null).select("id, slug, published_at");
    if (error) dbError(error, "Updating status");
    if (status === "published") {
      const missing = (rows ?? []).filter((r) => !r.published_at).map((r) => r.id as string);
      if (missing.length) await session.db.from("products").update({ published_at: new Date().toISOString() }).in("id", missing);
    }
    await audit(session, `product.${status === "published" ? "publish" : status === "archived" ? "archive" : "unpublish"}`, "product", list.length === 1 ? list[0]! : null, { count: list.length, ids: list });
    refreshPublic([TAGS.products], ["/", "/collections", ...(rows ?? []).map((r) => `/products/${r.slug}`)]);
    return { ok: true, message: `${rows?.length ?? 0} product(s) ${status === "published" ? "published" : status === "archived" ? "archived" : "moved to draft"}` };
  });
}

export async function setProductFlags(ids: string[], flags: { is_featured?: boolean; is_new_arrival?: boolean }): Promise<ActionResult> {
  return runAction("products.write", async (session) => {
    const list = z.array(id).min(1).max(200).parse(ids);
    const patch = z.object({ is_featured: z.boolean().optional(), is_new_arrival: z.boolean().optional() }).parse(flags);
    const { error } = await session.db.from("products").update(patch).in("id", list);
    if (error) dbError(error, "Updating products");
    await audit(session, "product.flags", "product", null, { count: list.length, ...patch });
    refreshPublic([TAGS.products], ["/"]);
    return { ok: true, message: "Products updated" };
  });
}

/** Soft delete → Trash. Removed from the public site immediately. */
export async function trashProducts(ids: string[]): Promise<ActionResult> {
  return runAction("products.delete", async (session) => {
    const list = z.array(id).min(1).max(200).parse(ids);
    const { data, error } = await session.db.from("products").update({ deleted_at: new Date().toISOString(), is_featured: false }).in("id", list).select("slug, name");
    if (error) dbError(error, "Deleting products");
    await audit(session, "product.delete", "product", list.length === 1 ? list[0]! : null, { count: list.length, names: (data ?? []).map((d) => d.name) });
    refreshPublic([TAGS.products], ["/", "/collections", ...(data ?? []).map((d) => `/products/${d.slug}`)]);
    return { ok: true, message: `${list.length} product(s) moved to trash. Restore them from Backup & Recovery → Trash.` };
  });
}

export async function restoreProduct(productId: string): Promise<ActionResult> {
  return runAction("products.delete", async (session) => {
    const { data, error } = await session.db.from("products").update({ deleted_at: null, status: "draft" }).eq("id", id.parse(productId)).select("name").single();
    if (error) dbError(error, "Restoring product");
    await audit(session, "product.restore", "product", productId, { name: data?.name });
    refreshPublic([TAGS.products]);
    return { ok: true, message: "Product restored as a draft" };
  });
}

export async function purgeProduct(productId: string): Promise<ActionResult> {
  return runAction("products.delete", async (session) => {
    const { data: row } = await session.db.from("products").select("name, deleted_at").eq("id", id.parse(productId)).single();
    if (!row?.deleted_at) throw new UserError("Only products in the trash can be deleted permanently.");
    const { error } = await session.db.from("products").delete().eq("id", productId);
    if (error) dbError(error, "Deleting product");
    await audit(session, "product.purge", "product", productId, { name: row.name });
    return { ok: true, message: "Product permanently deleted" };
  });
}

export async function duplicateProduct(productId: string): Promise<ActionResult<{ id: string }>> {
  return runAction("products.write", async (session) => {
    const db = session.db;
    const { data: p } = await db.from("products").select("*").eq("id", id.parse(productId)).single();
    if (!p) throw new UserError("Product not found.");
    const suffix = Math.random().toString(36).slice(2, 6);
    const { data: copy, error } = await db
      .from("products")
      .insert({
        ...Object.fromEntries(Object.entries(p).filter(([k]) => !["id", "created_at", "updated_at", "published_at", "search_document", "deleted_at"].includes(k))),
        name: `${p.name} (copy)`,
        sku: `${p.sku}-COPY-${suffix}`.slice(0, 48).toUpperCase(),
        slug: `${p.slug}-copy-${suffix}`,
        status: "draft",
        is_featured: false,
        created_by: session.user.id,
        updated_by: session.user.id,
      })
      .select("id")
      .single();
    if (error || !copy) dbError(error, "Duplicating product");
    const newId = copy.id as string;
    const [cats, imgs, specs, tags] = await Promise.all([
      db.from("product_categories").select("category_id").eq("product_id", productId),
      db.from("product_images").select("media_id, position, is_primary").eq("product_id", productId),
      db.from("product_specifications").select("definition_id, value_text, value_number, unit").eq("product_id", productId),
      db.from("product_tags").select("tag_id").eq("product_id", productId),
    ]);
    if (cats.data?.length) await db.from("product_categories").insert(cats.data.map((c) => ({ ...c, product_id: newId })));
    if (imgs.data?.length) await db.from("product_images").insert(imgs.data.map((c) => ({ ...c, product_id: newId })));
    if (specs.data?.length) await db.from("product_specifications").insert(specs.data.map((c) => ({ ...c, product_id: newId })));
    if (tags.data?.length) await db.from("product_tags").insert(tags.data.map((c) => ({ ...c, product_id: newId })));
    await audit(session, "product.duplicate", "product", newId, { from: productId });
    return { ok: true, message: "Duplicate created as a draft", data: { id: newId } };
  });
}

export async function reorderFeatured(orderedIds: string[]): Promise<ActionResult> {
  return runAction("products.write", async (session) => {
    const list = z.array(id).max(100).parse(orderedIds);
    for (const [i, productId] of list.entries()) {
      const { error } = await session.db.from("products").update({ featured_order: i }).eq("id", productId);
      if (error) dbError(error, "Reordering");
    }
    await audit(session, "product.reorder_featured", "product", null, { count: list.length });
    refreshPublic([TAGS.products], ["/"]);
    return { ok: true, message: "Featured order saved" };
  });
}

/* ─── CSV import ──────────────────────────────────────────────────────── */
const csvRowSchema = z.object({
  sku: z.string().trim().min(1, "sku is required").max(48).regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, "sku has invalid characters"),
  name: z.string().trim().min(1, "name is required").max(160),
  slug: z.string().trim().optional(),
  category_slug: z.string().trim().optional(),
  short_description: z.string().trim().max(400).optional(),
  description: z.string().trim().max(20000).optional(),
  care_instructions: z.string().trim().max(5000).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  tags: z.string().optional(),
  is_featured: z.string().optional(),
  is_new_arrival: z.string().optional(),
});

export interface ImportPreviewRow {
  line: number;
  sku: string;
  name: string;
  action: "create" | "update" | "error";
  errors: string[];
}

const truthy = (v?: string) => ["1", "true", "yes", "y"].includes((v ?? "").trim().toLowerCase());

async function analyseImport(db: SupabaseClient, rows: Record<string, string>[]) {
  const [{ data: categories }, { data: defs }, { data: existing }] = await Promise.all([
    db.from("categories").select("id, slug").is("deleted_at", null),
    db.from("specification_definitions").select("id, key, value_type, unit_kind"),
    db.from("products").select("id, sku, slug").in("sku", rows.map((r) => (r.sku ?? "").trim()).filter(Boolean)),
  ]);
  const seen = new Map<string, number>();
  const preview: ImportPreviewRow[] = [];
  const valid: { line: number; productId: string | null; data: ProductData }[] = [];

  rows.forEach((raw, i) => {
    const line = i + 2; // header is line 1
    const errors: string[] = [];
    const parsed = csvRowSchema.safeParse(raw);
    if (!parsed.success) errors.push(...parsed.error.issues.map((x) => x.message));
    const sku = (raw.sku ?? "").trim();
    const key = sku.toUpperCase();
    if (sku && seen.has(key)) errors.push(`duplicate sku (also on line ${seen.get(key)})`);
    seen.set(key, line);
    const categorySlug = (raw.category_slug ?? "").trim();
    const category = categorySlug ? categories?.find((c) => c.slug === categorySlug) : null;
    if (categorySlug && !category) errors.push(`unknown category_slug "${categorySlug}"`);
    const match = existing?.find((p) => (p.sku as string).toUpperCase() === key);

    const specs: ProductData["specs"] = [];
    for (const def of defs ?? []) {
      const cell = (raw[def.key as string] ?? "").trim();
      if (!cell) continue;
      if (def.value_type === "number") {
        const m = /^([\d.]+)\s*(mm|cm|in|g|kg)?$/i.exec(cell);
        if (!m) errors.push(`${def.key}: "${cell}" is not a number with an optional unit`);
        else specs.push({ definition_id: def.id as string, value_text: null, value_number: Number(m[1]), unit: (m[2]?.toLowerCase() as ProductData["specs"][number]["unit"]) ?? null });
      } else specs.push({ definition_id: def.id as string, value_text: cell.slice(0, 200), value_number: null, unit: null });
    }

    preview.push({ line, sku, name: (raw.name ?? "").trim(), action: errors.length ? "error" : match ? "update" : "create", errors });
    if (!errors.length && parsed.success) {
      const d = parsed.data;
      const data = productSchema.safeParse({
        name: d.name,
        sku: d.sku,
        slug: d.slug || (match?.slug as string) || slugify(d.name),
        primary_category_id: category?.id ?? null,
        short_description: d.short_description ?? "",
        description: d.description ?? "",
        care_instructions: d.care_instructions ?? "",
        status: d.status ?? "draft",
        tags: (d.tags ?? "").split(/[;|]/).map((t) => t.trim()).filter(Boolean),
        is_featured: truthy(d.is_featured),
        is_new_arrival: truthy(d.is_new_arrival),
        specs,
      });
      if (data.success) valid.push({ line, productId: (match?.id as string) ?? null, data: data.data });
      else {
        preview[preview.length - 1]!.action = "error";
        preview[preview.length - 1]!.errors.push(...data.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`));
      }
    }
  });
  return { preview, valid };
}

export async function previewProductImport(rows: Record<string, string>[]): Promise<ActionResult<ImportPreviewRow[]>> {
  return runAction("products.write", async (session) => {
    if (!Array.isArray(rows) || rows.length === 0) throw new UserError("The file has no data rows.");
    if (rows.length > 2000) throw new UserError("Import at most 2,000 rows at a time.");
    const { preview } = await analyseImport(session.db, rows);
    return { ok: true, data: preview };
  });
}

export async function commitProductImport(rows: Record<string, string>[]): Promise<ActionResult<{ created: number; updated: number; failed: number }>> {
  return runAction("products.write", async (session) => {
    if (rows.length > 2000) throw new UserError("Import at most 2,000 rows at a time.");
    const { preview, valid } = await analyseImport(session.db, rows);
    if (preview.some((p) => p.action === "error")) throw new UserError("Fix the rows with errors before importing.");
    const wantsPublish = valid.some((v) => v.data.status !== "draft");
    if (wantsPublish && !session.can("products.publish")) throw new UserError("Your role can only import drafts. Set status to draft.");
    let created = 0;
    let updated = 0;
    let failed = 0;
    for (const v of valid) {
      const result = await saveProductInternal(session, v.productId, v.data);
      if (!result) failed++;
      else if (v.productId) updated++;
      else created++;
    }
    await audit(session, "product.import", "product", null, { created, updated, failed });
    refreshPublic([TAGS.products], ["/", "/collections"]);
    return { ok: true, message: `Import finished: ${created} created, ${updated} updated${failed ? `, ${failed} failed` : ""}`, data: { created, updated, failed } };
  });
}

/** Import helper: keeps existing images when updating via CSV. */
async function saveProductInternal(session: StaffSession, productId: string | null, data: ProductData): Promise<boolean> {
  const db = session.db;
  const row = {
    name: data.name, sku: data.sku, slug: data.slug, primary_category_id: data.primary_category_id, short_description: data.short_description,
    description: data.description, care_instructions: data.care_instructions, status: data.status, is_featured: data.is_featured,
    is_new_arrival: data.is_new_arrival, updated_by: session.user.id,
    ...(data.status === "published" ? { published_at: new Date().toISOString() } : {}),
  };
  const res = productId
    ? await db.from("products").update(row).eq("id", productId).select("id").single()
    : await db.from("products").insert({ ...row, created_by: session.user.id }).select("id").single();
  if (res.error || !res.data) {
    console.error("[import]", data.sku, res.error?.message);
    return false;
  }
  const pid = res.data.id as string;
  if (data.specs.length) {
    await db.from("product_specifications").delete().eq("product_id", pid).in("definition_id", data.specs.map((s) => s.definition_id));
    await db.from("product_specifications").insert(data.specs.map((s) => ({ product_id: pid, ...s })));
  }
  if (data.tags.length) {
    const { data: tags } = await db.from("tags").upsert(data.tags.map((t) => ({ slug: slugify(t), name: t })), { onConflict: "slug" }).select("id");
    await db.from("product_tags").delete().eq("product_id", pid);
    await db.from("product_tags").insert((tags ?? []).map((t) => ({ product_id: pid, tag_id: t.id })));
  }
  return true;
}

/* ─── Specification definitions (admin-defined fields) ───────────────── */
const specDefSchema = z.object({
  key: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_]{1,47}$/, "Use lowercase letters, numbers and underscores"),
  label: z.string().trim().min(1).max(60),
  value_type: z.enum(["text", "number"]),
  unit_kind: z.enum(["none", "length", "weight"]),
  is_filterable: z.boolean(),
  display_order: z.coerce.number().int().min(0).max(10000),
  category_ids: z.array(id).max(50),
});

export async function saveSpecDefinition(defId: string | null, input: unknown): Promise<ActionResult> {
  return runAction("products.write", async (session) => {
    const data = specDefSchema.parse(input);
    const { category_ids, ...row } = data;
    const res = defId
      ? await session.db.from("specification_definitions").update(row).eq("id", id.parse(defId)).select("id").single()
      : await session.db.from("specification_definitions").insert(row).select("id").single();
    if (res.error || !res.data) dbError(res.error, "Saving field");
    const did = res.data.id as string;
    await session.db.from("specification_definition_categories").delete().eq("definition_id", did);
    if (category_ids.length) await session.db.from("specification_definition_categories").insert(category_ids.map((category_id) => ({ definition_id: did, category_id })));
    await audit(session, defId ? "spec_field.update" : "spec_field.create", "specification_definition", did, { key: data.key });
    refreshPublic([TAGS.products]);
    return { ok: true, message: "Specification field saved" };
  });
}

export async function deleteSpecDefinition(defId: string): Promise<ActionResult> {
  return runAction("products.write", async (session) => {
    const { count } = await session.db.from("product_specifications").select("product_id", { count: "exact", head: true }).eq("definition_id", id.parse(defId));
    if (count) throw new UserError(`This field has values on ${count} product(s). Clear them before deleting the field.`);
    const { error } = await session.db.from("specification_definitions").delete().eq("id", defId);
    if (error) dbError(error, "Deleting field");
    await audit(session, "spec_field.delete", "specification_definition", defId);
    return { ok: true, message: "Field deleted" };
  });
}

/**
 * A free product reference (CV-<category code>-<number>) and URL slug for a new product,
 * so the ChatGPT helper can fill every required field. Trashed products count as taken:
 * the database keeps their codes unique too.
 */
export async function suggestProductCodes(input: { name: string; categoryName?: string | null; productId?: string | null }): Promise<ActionResult<{ sku: string; slug: string }>> {
  return runAction("products.write", async () => {
    const name = z.string().trim().max(160).parse(input.name);
    const code = categoryCode(input.categoryName);
    const base = slugify(name) || "product";
    const db = createServiceClient();
    const [skus, slugs] = await Promise.all([
      db.from("products").select("sku").ilike("sku", `CV-${code}-%`),
      db.from("products").select("id, slug").like("slug", `${base}%`),
    ]);
    if (skus.error) dbError(skus.error, "Checking product references");
    if (slugs.error) dbError(slugs.error, "Checking product URLs");
    return {
      ok: true,
      data: {
        sku: nextSku(code, (skus.data ?? []).map((r) => r.sku as string)),
        slug: uniqueSlug(name, (slugs.data ?? []).filter((r) => r.id !== input.productId).map((r) => r.slug as string)),
      },
    };
  });
}
