import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { asRole, createMigratedDatabase } from "./supabase-stub";

let db: PGlite;
const admin = "00000000-0000-4000-8000-000000000001";
const viewer = "00000000-0000-4000-8000-000000000002";
const outsider = "00000000-0000-4000-8000-000000000003";

async function makeUser(id: string, email: string, role: string | null) {
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, email]);
  if (role) await db.query(`insert into public.user_roles (user_id, role_key) values ($1, $2)`, [id, role]);
}

beforeAll(async () => {
  db = await createMigratedDatabase();
  await makeUser(admin, "owner@example.test", "super_admin");
  await makeUser(viewer, "viewer@example.test", "viewer");
  await makeUser(outsider, "signup@example.test", null);

  const cat = await db.query<{ id: string }>(`select id from public.categories where slug = 'rings'`);
  const catId = cat.rows[0]!.id;
  await db.query(
    `insert into public.products (name, sku, slug, primary_category_id, short_description, status, published_at)
     values ('Twisted Iron Ring', 'FL-R-001', 'twisted-iron-ring', $1, 'A twisted ring', 'published', now() - interval '1 day'),
            ('Draft Ring', 'FL-R-002', 'draft-ring', $1, 'Not yet public', 'draft', null),
            ('Scheduled Ring', 'FL-R-003', 'scheduled-ring', $1, 'Future', 'published', now() + interval '7 days')`,
    [catId],
  );
  const material = await db.query<{ id: string }>(`select id from public.specification_definitions where key = 'material'`);
  await db.query(
    `insert into public.product_specifications (product_id, definition_id, value_text)
     select id, $1, 'Wrought iron' from public.products where sku = 'FL-R-001'`,
    [material.rows[0]!.id],
  );
});

describe("migrations", () => {
  it("creates the profile automatically for new auth users", async () => {
    const r = await db.query(`select count(*)::int as n from public.profiles`);
    expect((r.rows[0] as { n: number }).n).toBe(3);
  });

  it("seeds roles, categories, pages and a published homepage", async () => {
    const r = await db.query<{ roles: number; cats: number; pages: number; home: number }>(
      `select (select count(*)::int from public.roles) roles, (select count(*)::int from public.categories) cats,
              (select count(*)::int from public.pages) pages, (select count(*)::int from public.homepage_revisions) home`,
    );
    expect(r.rows[0]).toEqual({ roles: 4, cats: 8, pages: 6, home: 1 });
  });
});

describe("row level security", () => {
  it("anonymous visitors only see published, live products", async () => {
    const rows = await asRole(db, "anon", null, () => db.query<{ sku: string }>(`select sku from public.products order by sku`));
    expect(rows.rows.map((r) => r.sku)).toEqual(["FL-R-001"]);
  });

  it("anonymous visitors cannot read inquiries, private settings or audit logs", async () => {
    await db.query(`insert into public.inquiries (full_name, email, country, message) values ('A', 'a@example.test', 'UK', 'Hello')`);
    await asRole(db, "anon", null, async () => {
      expect((await db.query(`select * from public.inquiries`)).rows).toHaveLength(0);
      expect((await db.query(`select * from public.site_settings where key = 'inquiry'`)).rows).toHaveLength(0);
      expect((await db.query(`select * from public.audit_logs`)).rows).toHaveLength(0);
      expect((await db.query(`select * from public.homepage_sections`)).rows).toHaveLength(0);
    });
  });

  it("anonymous visitors cannot insert inquiries directly", async () => {
    await expect(
      asRole(db, "anon", null, () =>
        db.query(`insert into public.inquiries (full_name, email, country, message) values ('B', 'b@example.test', 'UK', 'Hi')`),
      ),
    ).rejects.toThrow();
  });

  it("users without a role (e.g. public sign-ups) get no staff access", async () => {
    const rows = await asRole(db, "authenticated", outsider, () => db.query(`select * from public.inquiries`));
    expect(rows.rows).toHaveLength(0);
    const products = await asRole(db, "authenticated", outsider, () => db.query(`select * from public.products`));
    expect(products.rows).toHaveLength(1);
  });

  it("viewers can read drafts but cannot modify products", async () => {
    const rows = await asRole(db, "authenticated", viewer, () => db.query(`select sku from public.products`));
    expect(rows.rows).toHaveLength(3);
    const updated = await asRole(db, "authenticated", viewer, () =>
      db.query(`update public.products set name = 'Hacked' where sku = 'FL-R-001' returning id`),
    );
    expect(updated.rows).toHaveLength(0);
    const inquiries = await asRole(db, "authenticated", viewer, () => db.query(`select * from public.inquiries`));
    expect(inquiries.rows).toHaveLength(0);
  });

  it("super administrators can manage everything", async () => {
    const updated = await asRole(db, "authenticated", admin, () =>
      db.query(`update public.products set display_order = 5 where sku = 'FL-R-002' returning id`),
    );
    expect(updated.rows).toHaveLength(1);
    const inquiries = await asRole(db, "authenticated", admin, () => db.query(`select * from public.inquiries`));
    expect(inquiries.rows.length).toBeGreaterThan(0);
  });
});

describe("integrity rules", () => {
  it("prevents circular category relationships", async () => {
    const r = await db.query<{ id: string; slug: string }>(`select id, slug from public.categories where slug in ('rings', 'bracelets')`);
    const rings = r.rows.find((c) => c.slug === "rings")!.id;
    const bracelets = r.rows.find((c) => c.slug === "bracelets")!.id;
    await db.query(`update public.categories set parent_id = $1 where id = $2`, [rings, bracelets]);
    await expect(db.query(`update public.categories set parent_id = $1 where id = $2`, [bracelets, rings])).rejects.toThrow(/Circular/);
    await db.query(`update public.categories set parent_id = null where id = $1`, [bracelets]);
  });

  it("prevents redirect loops", async () => {
    await db.query(`insert into public.seo_redirects (source_path, destination_path) values ('/a', '/b')`);
    await db.query(`insert into public.seo_redirects (source_path, destination_path) values ('/b', '/c')`);
    await expect(db.query(`insert into public.seo_redirects (source_path, destination_path) values ('/c', '/a')`)).rejects.toThrow(/loop/);
  });

  it("rejects unsafe navigation URLs", async () => {
    await expect(
      db.query(`insert into public.navigation_items (menu_id, label, url) select id, 'x', 'javascript:alert(1)' from public.navigation_menus limit 1`),
    ).rejects.toThrow();
  });

  it("keeps at least one active super administrator", async () => {
    await expect(db.query(`delete from public.user_roles where user_id = $1`, [admin])).rejects.toThrow(/super administrator/);
    await expect(db.query(`update public.profiles set is_active = false where id = $1`, [admin])).rejects.toThrow(/super administrator/);
  });

  it("makes audit logs append-only", async () => {
    await db.query(`insert into public.audit_logs (action, resource_type) values ('test', 'test')`);
    await expect(db.query(`delete from public.audit_logs`)).rejects.toThrow(/cannot be modified/);
  });

  it("generates unique inquiry references", async () => {
    const r = await db.query<{ reference: string }>(`select reference from public.inquiries`);
    expect(r.rows[0]!.reference).toMatch(/^FL-\d{6}-\d{5}$/);
  });

  it("enforces fixed-window rate limits", async () => {
    const results: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      const r = await db.query<{ ok: boolean }>(`select public.check_rate_limit('test-key', 3, 60) as ok`);
      results.push(r.rows[0]!.ok);
    }
    expect(results).toEqual([true, true, true, false]);
  });
});

describe("catalogue search", () => {
  it("finds published products by name, SKU, category and specification text", async () => {
    for (const q of ["twisted", "FL-R-001", "rings", "wrought"]) {
      const r = await asRole(db, "anon", null, () => db.query<{ id: string }>(`select * from public.search_products($1)`, [q]));
      expect(r.rows, q).toHaveLength(1);
    }
  });

  it("filters by category and specification and never returns drafts", async () => {
    const r = await asRole(db, "anon", null, () =>
      db.query<{ total_count: number }>(`select * from public.search_products(null, 'rings', '{"material":"wrought iron"}'::jsonb)`),
    );
    expect(r.rows).toHaveLength(1);
    const none = await asRole(db, "anon", null, () =>
      db.query(`select * from public.search_products(null, 'bracelets')`),
    );
    expect(none.rows).toHaveLength(0);
  });

  it("returns filter options for filterable specifications", async () => {
    const r = await asRole(db, "anon", null, () => db.query<{ key: string; value: string }>(`select * from public.product_filter_options('rings')`));
    expect(r.rows).toEqual([expect.objectContaining({ key: "material", value: "Wrought iron" })]);
  });
});
