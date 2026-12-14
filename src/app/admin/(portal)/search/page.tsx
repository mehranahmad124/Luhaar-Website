import Link from "next/link";
import { requireStaff } from "@/lib/auth/session";
import { firstParam } from "@/lib/utils";
import { Card, EmptyState, PageHeader, StatusBadge } from "@/components/admin/ui";

export const metadata = { title: "Search" };

/** Portal-wide search across the areas the signed-in user may access. */
export default async function AdminSearch({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requireStaff();
  const raw = firstParam((await searchParams).q)?.trim().slice(0, 100) ?? "";
  const q = raw.replace(/[%,()]/g, " ").trim();
  const db = session.db;

  type Hit = { href: string; title: string; sub: string; status?: string };
  const groups: { title: string; hits: Hit[] }[] = [];
  if (q.length >= 2) {
    const tasks: Promise<void>[] = [];
    if (session.can("products.read"))
      tasks.push(
        Promise.resolve(db.from("products").select("id, name, sku, status").is("deleted_at", null).or(`name.ilike.%${q}%,sku.ilike.%${q}%,slug.ilike.%${q}%`).limit(10)).then(({ data }) => {
          groups.push({ title: "Products", hits: (data ?? []).map((p) => ({ href: `/admin/products/${p.id}`, title: p.name, sub: p.sku, status: p.status })) });
        }),
      );
    if (session.can("categories.read"))
      tasks.push(
        Promise.resolve(db.from("categories").select("id, name, slug").is("deleted_at", null).ilike("name", `%${q}%`).limit(10)).then(({ data }) => {
          groups.push({ title: "Categories", hits: (data ?? []).map((c) => ({ href: `/admin/categories/${c.id}`, title: c.name, sub: `/collections/${c.slug}` })) });
        }),
      );
    if (session.can("pages.read"))
      tasks.push(
        Promise.resolve(db.from("pages").select("id, title, slug, status").is("deleted_at", null).or(`title.ilike.%${q}%,slug.ilike.%${q}%`).limit(10)).then(({ data }) => {
          groups.push({ title: "Pages", hits: (data ?? []).map((p) => ({ href: `/admin/pages/${p.id}`, title: p.title, sub: `/${p.slug}`, status: p.status })) });
        }),
      );
    if (session.can("inquiries.read"))
      tasks.push(
        Promise.resolve(db.from("inquiries").select("id, reference, full_name, email, status").is("deleted_at", null).or(`reference.ilike.%${q}%,full_name.ilike.%${q}%,email.ilike.%${q}%,company.ilike.%${q}%`).order("created_at", { ascending: false }).limit(10)).then(({ data }) => {
          groups.push({ title: "Inquiries", hits: (data ?? []).map((i) => ({ href: `/admin/inquiries/${i.id}`, title: `${i.reference} · ${i.full_name}`, sub: i.email, status: i.status })) });
        }),
      );
    if (session.can("media.read"))
      tasks.push(
        Promise.resolve(db.from("media_assets").select("id, filename, alt_text").is("deleted_at", null).or(`filename.ilike.%${q}%,alt_text.ilike.%${q}%`).limit(10)).then(({ data }) => {
          groups.push({ title: "Images", hits: (data ?? []).map((m) => ({ href: `/admin/media?q=${encodeURIComponent(m.filename)}`, title: m.filename, sub: m.alt_text || "No alt text" })) });
        }),
      );
    await Promise.all(tasks);
  }
  const found = groups.filter((g) => g.hits.length);

  return (
    <>
      <PageHeader title={raw ? `Search: “${raw}”` : "Search"} crumbs={[{ label: "Search" }]} />
      <form method="get" role="search" className="mb-6 flex max-w-xl gap-2">
        <label htmlFor="as-q" className="sr-only">
          Search the portal
        </label>
        <input id="as-q" name="q" type="search" defaultValue={raw} className="admin-input" placeholder="Products, references, inquiries, pages…" />
        <button type="submit" className="admin-btn-primary">
          Search
        </button>
      </form>
      {q.length < 2 ? (
        <p className="text-sm text-admin-muted">Type at least two characters.</p>
      ) : found.length === 0 ? (
        <EmptyState title="Nothing found" description="Try a product reference, a customer name or part of a title." />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {found.map((g) => (
            <Card key={g.title} title={g.title}>
              <ul className="divide-y divide-admin-border text-sm">
                {g.hits.map((h) => (
                  <li key={h.href} className="flex items-center justify-between gap-2 py-2">
                    <Link href={h.href} className="min-w-0 hover:underline">
                      <span className="font-medium">{h.title}</span>
                      <span className="block truncate text-xs text-admin-muted">{h.sub}</span>
                    </Link>
                    {h.status && <StatusBadge status={h.status} />}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
