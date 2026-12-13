"use server";

import { z } from "zod";
import { audit, changedFields, dbError, refreshPublic, runAction, UserError, type ActionResult } from "@/lib/admin/core";
import { createSlugRedirect } from "@/lib/admin/redirects";
import { TAGS } from "@/lib/cache-tags";
import type { HomepageSectionType } from "@/lib/types";
import { pagePath } from "@/lib/urls";
import { homepageContentSchemas, isReservedPageSlug, navItemSchema, pageSchema, socialLinkSchema } from "@/lib/validation/admin";

const id = z.string().uuid();

/* ─── Homepage ──────────────────────────────────────────────────────── */
const sectionInput = z.object({
  id: id,
  type: z.enum(["hero", "collections", "introduction", "featured_products", "craftsmanship", "custom_forging"]),
  is_enabled: z.boolean(),
  content: z.unknown(),
});

function validateSections(input: unknown) {
  const list = z.array(sectionInput).min(1).max(12).parse(input);
  return list.map((s, position) => {
    const schema = homepageContentSchemas[s.type as HomepageSectionType];
    const parsed = schema.safeParse(s.content);
    if (!parsed.success) {
      const issue = parsed.error.issues[0]!;
      throw new UserError(`${s.type.replace(/_/g, " ")}: ${issue.path.join(".") || "content"} — ${issue.message}`, { [`${s.id}.${issue.path.join(".")}`]: issue.message });
    }
    return { id: s.id, type: s.type, position, is_enabled: s.is_enabled, content: parsed.data };
  });
}

/** Saves the working (draft) homepage. Visitors keep seeing the last published version. */
export async function saveHomepageDraft(input: unknown): Promise<ActionResult> {
  return runAction("homepage.write", async (session) => {
    const sections = validateSections(input);
    for (const s of sections) {
      const { error } = await session.db.from("homepage_sections").update({ position: s.position, is_enabled: s.is_enabled, content: s.content, updated_by: session.user.id }).eq("id", s.id);
      if (error) dbError(error, "Saving homepage");
    }
    await audit(session, "homepage.save_draft", "homepage", null, { sections: sections.length });
    return { ok: true, message: "Draft saved — not yet visible on the website" };
  });
}

/** Publishes the draft: stores an immutable revision that the website reads. */
export async function publishHomepage(input: unknown, note: string): Promise<ActionResult> {
  return runAction("homepage.write", async (session) => {
    const sections = validateSections(input);
    for (const s of sections) {
      const { error } = await session.db.from("homepage_sections").update({ position: s.position, is_enabled: s.is_enabled, content: s.content, updated_by: session.user.id }).eq("id", s.id);
      if (error) dbError(error, "Saving homepage");
    }
    const { error } = await session.db.from("homepage_revisions").insert({ sections, note: z.string().trim().max(200).parse(note ?? ""), created_by: session.user.id });
    if (error) dbError(error, "Publishing homepage");
    await audit(session, "homepage.publish", "homepage", null, { sections: sections.length });
    refreshPublic([TAGS.homepage], ["/"]);
    return { ok: true, message: "Homepage published" };
  });
}

/** Restores an earlier published version (as a new revision, so history is never lost). */
export async function restoreHomepageRevision(revisionId: string): Promise<ActionResult> {
  return runAction("homepage.write", async (session) => {
    const { data: rev } = await session.db.from("homepage_revisions").select("sections, created_at").eq("id", id.parse(revisionId)).single();
    if (!rev) throw new UserError("Revision not found.");
    const sections = rev.sections as { id: string; position: number; is_enabled: boolean; content: unknown }[];
    for (const s of sections) await session.db.from("homepage_sections").update({ position: s.position, is_enabled: s.is_enabled, content: s.content, updated_by: session.user.id }).eq("id", s.id);
    const { error } = await session.db.from("homepage_revisions").insert({ sections, note: `Restored version from ${new Date(rev.created_at as string).toISOString().slice(0, 16).replace("T", " ")}`, created_by: session.user.id });
    if (error) dbError(error, "Restoring homepage");
    await audit(session, "homepage.restore", "homepage", revisionId);
    refreshPublic([TAGS.homepage], ["/"]);
    return { ok: true, message: "Earlier version restored and published" };
  });
}

/* ─── Pages ─────────────────────────────────────────────────────────── */
export async function savePage(pageId: string | null, input: unknown): Promise<ActionResult<{ id: string; updated_at: string }>> {
  return runAction("pages.write", async (session) => {
    const raw = z.object({ expected_updated_at: z.string().nullable().optional() }).passthrough().parse(input);
    const data = pageSchema.parse(raw);
    const db = session.db;
    let existing: Record<string, unknown> | null = null;
    if (pageId) {
      const { data: row } = await db.from("pages").select("*").eq("id", id.parse(pageId)).maybeSingle();
      if (!row) throw new UserError("This page no longer exists.");
      existing = row;
      if (raw.expected_updated_at && row.updated_at !== raw.expected_updated_at) throw new UserError("This page was changed by someone else since you opened it. Reload to see the latest version (copy your changes first).");
    }
    const isSystem = Boolean(existing?.system_key);
    if (!isSystem && isReservedPageSlug(data.slug)) throw new UserError("That address is reserved by the website. Choose another slug.", { slug: "Reserved address" });
    const row = {
      ...data,
      slug: isSystem ? (existing!.slug as string) : data.slug,
      sections: data.sections,
      published_at: data.status === "published" ? ((existing?.published_at as string | null) ?? new Date().toISOString()) : ((existing?.published_at as string | null) ?? null),
      updated_by: session.user.id,
    };
    const res = existing
      ? await db.from("pages").update(row).eq("id", existing.id as string).select("id, slug, system_key, updated_at").single()
      : await db.from("pages").insert({ ...row, created_by: session.user.id }).select("id, slug, system_key, updated_at").single();
    if (res.error || !res.data) dbError(res.error, "Saving page");
    const saved = res.data;
    await db.from("page_revisions").insert({ page_id: saved.id, snapshot: row, note: data.status, created_by: session.user.id });

    let redirected = false;
    if (existing && !isSystem && existing.status === "published" && existing.slug !== data.slug) {
      redirected = await createSlugRedirect(db, `/${existing.slug}`, `/${data.slug}`, session.user.id);
    }
    await audit(session, existing ? "page.update" : "page.create", "page", saved.id as string, { title: data.title, status: data.status, fields: existing ? changedFields(existing, row) : undefined });
    refreshPublic([TAGS.pages, TAGS.redirects], [pagePath(saved as { slug: string; system_key: string | null }), ...(existing ? [`/${existing.slug}`] : [])]);
    return { ok: true, message: redirected ? "Page saved · redirect from the old URL created" : data.status === "published" ? "Page saved and published" : "Draft saved", data: { id: saved.id as string, updated_at: saved.updated_at as string } };
  });
}

export async function restorePageRevision(revisionId: string): Promise<ActionResult> {
  return runAction("pages.write", async (session) => {
    const { data: rev } = await session.db.from("page_revisions").select("page_id, snapshot, created_at").eq("id", id.parse(revisionId)).single();
    if (!rev) throw new UserError("Revision not found.");
    const snap = rev.snapshot as Record<string, unknown>;
    const { data: page } = await session.db.from("pages").select("system_key, slug").eq("id", rev.page_id).single();
    const allowed = ["title", "excerpt", "body", "sections", "featured_media_id", "gallery_media_ids", "seo_title", "seo_description", "seo_image_id", "noindex", "show_in_sitemap"];
    const patch = Object.fromEntries(Object.entries(snap).filter(([k]) => allowed.includes(k)));
    const { error } = await session.db.from("pages").update({ ...patch, updated_by: session.user.id }).eq("id", rev.page_id);
    if (error) dbError(error, "Restoring page");
    await audit(session, "page.restore_revision", "page", rev.page_id as string, { revision: revisionId });
    refreshPublic([TAGS.pages], page ? [pagePath(page as { slug: string; system_key: string | null })] : []);
    return { ok: true, message: "Content restored from the earlier version" };
  });
}

export async function trashPage(pageId: string): Promise<ActionResult> {
  return runAction("pages.delete", async (session) => {
    const { data: page } = await session.db.from("pages").select("slug, system_key, title").eq("id", id.parse(pageId)).single();
    if (!page) throw new UserError("Page not found.");
    if (page.system_key) throw new UserError("Core pages (About, Contact, FAQ…) cannot be deleted. Set them to draft to hide their content instead.");
    const { error } = await session.db.from("pages").update({ deleted_at: new Date().toISOString(), status: "draft" }).eq("id", pageId);
    if (error) dbError(error, "Deleting page");
    await audit(session, "page.delete", "page", pageId, { title: page.title });
    refreshPublic([TAGS.pages], [`/${page.slug}`]);
    return { ok: true, message: "Page moved to trash" };
  });
}

export async function restorePage(pageId: string): Promise<ActionResult> {
  return runAction("pages.delete", async (session) => {
    const { error } = await session.db.from("pages").update({ deleted_at: null }).eq("id", id.parse(pageId));
    if (error) dbError(error, "Restoring page");
    await audit(session, "page.restore", "page", pageId);
    return { ok: true, message: "Page restored as a draft" };
  });
}

export async function purgePage(pageId: string): Promise<ActionResult> {
  return runAction("pages.delete", async (session) => {
    const { data: row } = await session.db.from("pages").select("title, deleted_at, system_key").eq("id", id.parse(pageId)).single();
    if (!row?.deleted_at || row.system_key) throw new UserError("Only custom pages in the trash can be deleted permanently.");
    const { error } = await session.db.from("pages").delete().eq("id", pageId);
    if (error) dbError(error, "Deleting page");
    await audit(session, "page.purge", "page", pageId, { title: row.title });
    return { ok: true, message: "Page permanently deleted" };
  });
}

/* ─── Navigation ────────────────────────────────────────────────────── */
const navTreeItem = navItemSchema.extend({ key: z.string().min(1).max(60), parent_key: z.string().max(60).nullable() });

/** Replaces a menu's items with the edited tree (max two levels). */
export async function saveNavigation(menuKey: string, input: unknown): Promise<ActionResult> {
  return runAction("navigation.write", async (session) => {
    const key = z.enum(["main", "footer"]).parse(menuKey);
    const items = z.array(navTreeItem).max(60).parse(input);
    const keys = new Set(items.map((i) => i.key));
    for (const i of items) {
      if (i.parent_key && !keys.has(i.parent_key)) throw new UserError(`“${i.label}” refers to a missing parent item.`);
      const parent = items.find((p) => p.key === i.parent_key);
      if (parent?.parent_key) throw new UserError("Menus support two levels: a top item and its dropdown links.");
    }
    const { data: menu } = await session.db.from("navigation_menus").select("id").eq("key", key).single();
    if (!menu) throw new UserError("Menu not found.");

    const { error: delError } = await session.db.from("navigation_items").delete().eq("menu_id", menu.id);
    if (delError) dbError(delError, "Saving menu");
    const idByKey = new Map<string, string>();
    const insertLevel = async (parentKey: string | null) => {
      const level = items.filter((i) => i.parent_key === parentKey);
      for (const [pos, i] of level.entries()) {
        const { data, error } = await session.db
          .from("navigation_items")
          .insert({ menu_id: menu.id, parent_id: parentKey ? idByKey.get(parentKey) : null, label: i.label, url: i.url, auto_categories: i.auto_categories, open_in_new_tab: i.open_in_new_tab, is_visible: i.is_visible, position: (pos + 1) * 10 })
          .select("id")
          .single();
        if (error || !data) dbError(error, "Saving menu item");
        idByKey.set(i.key, data.id as string);
      }
    };
    await insertLevel(null);
    for (const top of items.filter((i) => !i.parent_key)) if (items.some((c) => c.parent_key === top.key)) await insertLevel(top.key);

    await audit(session, "navigation.save", "navigation", key, { items: items.length });
    refreshPublic([TAGS.navigation], ["/"]);
    return { ok: true, message: "Menu saved" };
  });
}

export async function saveSocialLinks(input: unknown): Promise<ActionResult> {
  return runAction("navigation.write", async (session) => {
    const links = z.array(socialLinkSchema).max(12).parse(input);
    const { error } = await session.db.from("site_settings").upsert({ key: "social", value: links, is_public: true, updated_by: session.user.id });
    if (error) dbError(error, "Saving social links");
    await audit(session, "settings.social", "settings", "social", { count: links.length });
    refreshPublic([TAGS.settings], ["/"]);
    return { ok: true, message: "Social links saved" };
  });
}
