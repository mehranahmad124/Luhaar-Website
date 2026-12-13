"use server";

import { z } from "zod";
import { audit, changedFields, dbError, refreshPublic, runAction, UserError, type ActionResult } from "@/lib/admin/core";
import { createSlugRedirect } from "@/lib/admin/redirects";
import { TAGS } from "@/lib/cache-tags";
import { categorySchema } from "@/lib/validation/admin";

const id = z.string().uuid();

export async function saveCategory(categoryId: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  return runAction("categories.write", async (session) => {
    const data = categorySchema.parse(input);
    const db = session.db;
    let existing: Record<string, unknown> | null = null;
    if (categoryId) {
      const { data: row } = await db.from("categories").select("*").eq("id", id.parse(categoryId)).maybeSingle();
      if (!row) throw new UserError("This category no longer exists.");
      existing = row;
      if (data.parent_id === categoryId) throw new UserError("A category cannot be its own parent.", { parent_id: "Choose a different parent" });
    }
    const row = { ...data };
    const res = existing
      ? await db.from("categories").update(row).eq("id", existing.id as string).select("id").single()
      : await db.from("categories").insert(row).select("id").single();
    if (res.error || !res.data) dbError(res.error, "Saving category");
    const savedId = res.data.id as string;

    let redirected = false;
    if (existing && existing.is_published && existing.slug !== data.slug) {
      redirected = await createSlugRedirect(db, `/collections/${existing.slug}`, `/collections/${data.slug}`, session.user.id);
    }
    await audit(session, existing ? "category.update" : "category.create", "category", savedId, { name: data.name, fields: existing ? changedFields(existing, row) : undefined });
    refreshPublic([TAGS.categories, TAGS.navigation, TAGS.products, TAGS.redirects], ["/", "/collections", `/collections/${data.slug}`]);
    return { ok: true, message: redirected ? "Category saved · redirect from the old URL created" : "Category saved", data: { id: savedId } };
  });
}

export async function reorderCategories(orderedIds: string[]): Promise<ActionResult> {
  return runAction("categories.write", async (session) => {
    const list = z.array(id).max(500).parse(orderedIds);
    for (const [i, cid] of list.entries()) {
      const { error } = await session.db.from("categories").update({ display_order: (i + 1) * 10 }).eq("id", cid);
      if (error) dbError(error, "Reordering");
    }
    await audit(session, "category.reorder", "category", null, { count: list.length });
    refreshPublic([TAGS.categories, TAGS.navigation], ["/", "/collections"]);
    return { ok: true, message: "Order saved" };
  });
}

/**
 * Moves a category to the trash. Products and subcategories must be reassigned first
 * (optionally in the same step via `reassignTo`), so nothing is left orphaned.
 */
export async function trashCategory(categoryId: string, reassignTo: string | null): Promise<ActionResult> {
  return runAction("categories.delete", async (session) => {
    const cid = id.parse(categoryId);
    const target = reassignTo ? id.parse(reassignTo) : null;
    if (target === cid) throw new UserError("Choose a different category to move products to.");
    const db = session.db;
    const [{ count: products }, { count: children }] = await Promise.all([
      db.from("products").select("id", { count: "exact", head: true }).eq("primary_category_id", cid).is("deleted_at", null),
      db.from("categories").select("id", { count: "exact", head: true }).eq("parent_id", cid).is("deleted_at", null),
    ]);
    if ((products || children) && !target) {
      throw new UserError(`This category has ${products ?? 0} product(s) and ${children ?? 0} subcategory(ies). Choose where to move them first.`);
    }
    if (target) {
      const p = await db.from("products").update({ primary_category_id: target }).eq("primary_category_id", cid);
      if (p.error) dbError(p.error, "Moving products");
      const c = await db.from("categories").update({ parent_id: target }).eq("parent_id", cid);
      if (c.error) dbError(c.error, "Moving subcategories");
      await db.from("product_categories").delete().eq("category_id", cid);
    }
    const { data, error } = await db.from("categories").update({ deleted_at: new Date().toISOString(), is_published: false }).eq("id", cid).select("name, slug").single();
    if (error) dbError(error, "Deleting category");
    await audit(session, "category.delete", "category", cid, { name: data?.name, reassigned_to: target, products, children });
    refreshPublic([TAGS.categories, TAGS.navigation, TAGS.products], ["/", "/collections", `/collections/${data?.slug}`]);
    return { ok: true, message: "Category moved to trash" };
  });
}

export async function restoreCategory(categoryId: string): Promise<ActionResult> {
  return runAction("categories.delete", async (session) => {
    const { data, error } = await session.db.from("categories").update({ deleted_at: null }).eq("id", id.parse(categoryId)).select("name").single();
    if (error) dbError(error, "Restoring category");
    await audit(session, "category.restore", "category", categoryId, { name: data?.name });
    refreshPublic([TAGS.categories]);
    return { ok: true, message: "Category restored (unpublished)" };
  });
}

export async function purgeCategory(categoryId: string): Promise<ActionResult> {
  return runAction("categories.delete", async (session) => {
    const { data: row } = await session.db.from("categories").select("name, deleted_at").eq("id", id.parse(categoryId)).single();
    if (!row?.deleted_at) throw new UserError("Only categories in the trash can be deleted permanently.");
    const { error } = await session.db.from("categories").delete().eq("id", categoryId);
    if (error) dbError(error, "Deleting category");
    await audit(session, "category.purge", "category", categoryId, { name: row.name });
    return { ok: true, message: "Category permanently deleted" };
  });
}
