import { NextResponse, type NextRequest } from "next/server";
import { authorize, AuthorizationError } from "@/lib/auth/session";
import { audit } from "@/lib/admin/core";
import { toCsv } from "@/lib/admin/csv";
import type { Permission } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

const PERMISSION: Record<string, Permission> = {
  products: "products.read",
  categories: "categories.read",
  pages: "pages.read",
  inquiries: "inquiries.export",
  content: "backup.manage",
};

function file(body: string, name: string, type: string) {
  return new NextResponse(body, {
    headers: {
      "Content-Type": `${type}; charset=utf-8`,
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  const permission = PERMISSION[resource];
  if (!permission) return NextResponse.json({ error: "Unknown export" }, { status: 404 });

  let session;
  try {
    session = await authorize(permission);
  } catch (e) {
    return NextResponse.json({ error: e instanceof AuthorizationError ? e.message : "Not allowed" }, { status: 403 });
  }
  const db = session.db;
  const stamp = new Date().toISOString().slice(0, 10);

  if (resource === "products") {
    const [{ data: products }, { data: specs }, { data: defs }] = await Promise.all([
      db.from("products").select("id, sku, name, slug, status, short_description, description, care_instructions, is_featured, is_new_arrival, published_at, updated_at, category:categories!products_primary_category_id_fkey(slug), product_tags(tag:tags(name))").is("deleted_at", null).order("sku"),
      db.from("product_specifications").select("product_id, definition_id, value_text, value_number, unit"),
      db.from("specification_definitions").select("id, key").order("display_order"),
    ]);
    const keys = (defs ?? []).map((d) => d.key as string);
    const rows = (products ?? []).map((p) => {
      const own = (specs ?? []).filter((s) => s.product_id === p.id);
      const specCells = (defs ?? []).map((d) => {
        const s = own.find((x) => x.definition_id === d.id);
        return s ? (s.value_number !== null ? `${s.value_number}${s.unit ? ` ${s.unit}` : ""}` : s.value_text) : "";
      });
      const tags = ((p.product_tags ?? []) as unknown as { tag: { name: string } | null }[]).map((t) => t.tag?.name).filter(Boolean);
      return [p.sku, p.name, p.slug, (p.category as unknown as { slug: string } | null)?.slug ?? "", p.short_description, p.description, p.care_instructions, p.status, tags.join(";"), p.is_featured ? "yes" : "no", p.is_new_arrival ? "yes" : "no", ...specCells];
    });
    await audit(session, "export.products", "export", null, { rows: rows.length });
    return file(toCsv(["sku", "name", "slug", "category_slug", "short_description", "description", "care_instructions", "status", "tags", "is_featured", "is_new_arrival", ...keys], rows), `forged-lore-products-${stamp}.csv`, "text/csv");
  }

  if (resource === "categories") {
    const { data } = await db.from("categories").select("name, slug, description, display_order, is_published, is_featured, parent:parent_id(slug)").is("deleted_at", null).order("display_order");
    const rows = (data ?? []).map((c) => [c.name, c.slug, (c.parent as unknown as { slug: string } | null)?.slug ?? "", c.description, c.display_order, c.is_published ? "yes" : "no", c.is_featured ? "yes" : "no"]);
    await audit(session, "export.categories", "export", null, { rows: rows.length });
    return file(toCsv(["name", "slug", "parent_slug", "description", "display_order", "published", "featured"], rows), `forged-lore-categories-${stamp}.csv`, "text/csv");
  }

  if (resource === "pages") {
    const { data } = await db.from("pages").select("title, slug, system_key, status, excerpt, seo_title, seo_description, updated_at").is("deleted_at", null).order("title");
    const rows = (data ?? []).map((p) => [p.title, p.slug, p.system_key ?? "", p.status, p.excerpt, p.seo_title ?? "", p.seo_description ?? "", p.updated_at]);
    await audit(session, "export.pages", "export", null, { rows: rows.length });
    return file(toCsv(["title", "slug", "system_page", "status", "excerpt", "seo_title", "seo_description", "updated_at"], rows), `forged-lore-pages-${stamp}.csv`, "text/csv");
  }

  if (resource === "inquiries") {
    const sp = request.nextUrl.searchParams;
    let query = db.from("inquiries").select("reference, created_at, status, inquiry_type, full_name, email, company, country, phone, product_name, product_reference, quantity, message").is("deleted_at", null).order("created_at", { ascending: false }).limit(10000);
    const status = sp.get("status");
    if (status) query = query.eq("status", status);
    const from = sp.get("from");
    if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) query = query.gte("created_at", from);
    const to = sp.get("to");
    if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) query = query.lte("created_at", `${to}T23:59:59Z`);
    const { data } = await query;
    const rows = (data ?? []).map((i) => [i.reference, i.created_at, i.status, i.inquiry_type, i.full_name, i.email, i.company, i.country, i.phone, i.product_name, i.product_reference, i.quantity, i.message]);
    // Record that customer data left the system, without copying the data into the log.
    await audit(session, "export.inquiries", "export", null, { rows: rows.length, status: status ?? "all", from, to });
    return file(toCsv(["reference", "received", "status", "type", "name", "email", "company", "country", "phone", "product", "product_reference", "quantity", "message"], rows), `forged-lore-inquiries-${stamp}.csv`, "text/csv");
  }

  // Full content export (JSON). Excludes customer inquiries, users and secrets; settings are the
  // stored website settings only (API keys live in environment variables, never in the database).
  const tables = ["categories", "products", "product_categories", "product_images", "product_specifications", "specification_definitions", "specification_definition_categories", "tags", "product_tags", "pages", "homepage_sections", "homepage_revisions", "navigation_menus", "navigation_items", "site_settings", "seo_redirects", "media_assets"] as const;
  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), format: "forged-lore-content-v1" };
  for (const t of tables) {
    const { data, error } = await db.from(t).select("*").limit(20000);
    if (error) return NextResponse.json({ error: `Could not export ${t}` }, { status: 500 });
    out[t] = t === "products" ? (data ?? []).map(({ search_document: _omit, ...rest }) => rest) : data;
  }
  await audit(session, "export.content", "export", null, { tables: tables.length });
  return file(JSON.stringify(out, null, 2), `forged-lore-content-${stamp}.json`, "application/json");
}
