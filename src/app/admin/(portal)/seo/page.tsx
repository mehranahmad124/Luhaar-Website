import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { DEFAULT_SEO } from "@/lib/data/defaults";
import { absoluteUrl } from "@/lib/env";
import type { SeoSettings } from "@/lib/types";
import { SYSTEM_PAGE_ROUTES } from "@/lib/urls";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { RedirectManager, SeoSettingsForm } from "@/components/admin/seo-tools";

export const metadata = { title: "SEO manager" };

type Issue = { label: string; href: string; detail: string };

export default async function SeoPage() {
  const session = await requirePermission("seo.read");
  const db = session.db;
  const [{ data: settings }, { data: products }, { data: categories }, { data: pages }, { data: media }, { data: nav }, { data: redirects }] = await Promise.all([
    db.from("site_settings").select("value").eq("key", "seo").maybeSingle(),
    db.from("products").select("id, name, slug, seo_title, seo_description, short_description, status").is("deleted_at", null).eq("status", "published"),
    db.from("categories").select("id, name, slug, seo_description, description, is_published").is("deleted_at", null),
    db.from("pages").select("id, title, slug, system_key, seo_title, seo_description, excerpt, status").is("deleted_at", null),
    db.from("media_assets").select("id, filename").is("deleted_at", null).eq("alt_text", "").limit(200),
    db.from("navigation_items").select("label, url"),
    db.from("seo_redirects").select("id, source_path, destination_path, status_code, is_active, hits, created_at").order("created_at", { ascending: false }),
  ]);

  const issues: Issue[] = [];
  for (const p of products ?? []) if (!p.seo_description && !p.short_description) issues.push({ label: p.name, href: `/admin/products/${p.id}`, detail: "Product has no meta description or short description" });
  for (const c of (categories ?? []).filter((x) => x.is_published)) if (!c.seo_description && !c.description) issues.push({ label: c.name, href: `/admin/categories/${c.id}`, detail: "Category has no description" });
  for (const p of (pages ?? []).filter((x) => x.status === "published")) if (!p.seo_description && !p.excerpt) issues.push({ label: p.title, href: `/admin/pages/${p.id}`, detail: "Page has no meta description or introduction" });

  // Duplicate titles across published content.
  const titles = new Map<string, string[]>();
  const addTitle = (t: string, where: string) => titles.set(t.trim().toLowerCase(), [...(titles.get(t.trim().toLowerCase()) ?? []), where]);
  for (const p of products ?? []) addTitle(p.seo_title || p.name, `product “${p.name}”`);
  for (const c of (categories ?? []).filter((x) => x.is_published)) addTitle(c.name, `category “${c.name}”`);
  for (const p of (pages ?? []).filter((x) => x.status === "published")) addTitle(p.seo_title || p.title, `page “${p.title}”`);
  const duplicates = [...titles.entries()].filter(([, w]) => w.length > 1);

  // Broken internal menu links: check every internal /path against known content.
  const known = new Set<string>(["/", "/collections", "/search", ...Object.values(SYSTEM_PAGE_ROUTES)]);
  for (const p of products ?? []) known.add(`/products/${p.slug}`);
  for (const c of (categories ?? []).filter((x) => x.is_published)) known.add(`/collections/${c.slug}`);
  for (const p of (pages ?? []).filter((x) => x.status === "published" && !x.system_key)) known.add(`/${p.slug}`);
  for (const r of (redirects ?? []).filter((x) => x.is_active)) known.add(r.source_path);
  const broken = (nav ?? []).filter((n) => n.url.startsWith("/") && !known.has(n.url.split(/[?#]/)[0]!.replace(/\/+$/, "") || "/"));

  const seo = { ...DEFAULT_SEO, ...((settings?.value as Partial<SeoSettings>) ?? {}) };
  const canWrite = session.can("seo.write");

  return (
    <>
      <PageHeader title="SEO manager" description="Search settings, content checks and URL redirects." crumbs={[{ label: "SEO manager" }]} />
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <SeoSettingsForm initial={seo} canWrite={canWrite} />
          <Card title="Search engine files">
            <ul className="space-y-2 text-sm">
              <li>
                Sitemap:{" "}
                <a href="/sitemap.xml" target="_blank" className="font-mono text-blue-600 underline dark:text-blue-400">
                  {absoluteUrl("/sitemap.xml")}
                </a>{" "}
                — updates automatically when content is published.
              </li>
              <li>
                Robots:{" "}
                <a href="/robots.txt" target="_blank" className="font-mono text-blue-600 underline dark:text-blue-400">
                  {absoluteUrl("/robots.txt")}
                </a>{" "}
                — the admin area and search results are excluded.
              </li>
              <li className="text-admin-muted">Submit the sitemap in Google Search Console after verifying the domain (see the deployment guide).</li>
            </ul>
          </Card>
        </div>

        <Card title={`Content checks (${issues.length + duplicates.length + broken.length + (media?.length ?? 0)})`} description="Fixing these helps search engines and visitors understand each page.">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-semibold">Missing descriptions ({issues.length})</h3>
              {issues.length === 0 ? <p className="text-sm text-admin-muted">None.</p> : (
                <ul className="max-h-72 space-y-1 overflow-y-auto text-sm">
                  {issues.map((i, n) => (
                    <li key={n}>
                      <Link href={i.href} className="underline">{i.label}</Link> <span className="text-admin-muted">— {i.detail}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold">Images without alt text ({media?.length ?? 0})</h3>
              {(media?.length ?? 0) === 0 ? <p className="text-sm text-admin-muted">None.</p> : (
                <p className="text-sm">
                  <Link href="/admin/media?missing=alt" className="underline">Open the media library filtered to these images</Link>
                </p>
              )}
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold">Duplicate titles ({duplicates.length})</h3>
              {duplicates.length === 0 ? <p className="text-sm text-admin-muted">None.</p> : (
                <ul className="space-y-1 text-sm">
                  {duplicates.map(([t, w]) => (
                    <li key={t}>
                      <Badge tone="amber">{t}</Badge> <span className="text-admin-muted">used by {w.join(", ")}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold">Broken menu links ({broken.length})</h3>
              {broken.length === 0 ? <p className="text-sm text-admin-muted">None — every internal menu link points to published content.</p> : (
                <ul className="space-y-1 text-sm">
                  {broken.map((b, n) => (
                    <li key={n}>
                      “{b.label}” → <span className="font-mono">{b.url}</span> — <Link href="/admin/navigation" className="underline">edit menu</Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>

        <RedirectManager redirects={(redirects ?? []) as Parameters<typeof RedirectManager>[0]["redirects"]} canWrite={canWrite} />
      </div>
    </>
  );
}
