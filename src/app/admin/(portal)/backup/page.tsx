import { Download } from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/utils";
import { Card, Notice, PageHeader } from "@/components/admin/ui";
import { TrashRow } from "@/components/admin/trash";

export const metadata = { title: "Backup & recovery" };

type Item = { id: string; label: string; deleted_at: string };

export default async function BackupPage() {
  const session = await requirePermission("backup.manage");
  const db = session.db;
  const [products, categories, pages, media, inquiries] = await Promise.all([
    db.from("products").select("id, name, sku, deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false }),
    db.from("categories").select("id, name, deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false }),
    db.from("pages").select("id, title, deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false }),
    db.from("media_assets").select("id, filename, deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false }),
    db.from("inquiries").select("id, reference, full_name, deleted_at").not("deleted_at", "is", null).order("deleted_at", { ascending: false }),
  ]);
  const groups: { kind: "product" | "category" | "page" | "media" | "inquiry"; title: string; items: Item[] }[] = [
    { kind: "product", title: "Products", items: (products.data ?? []).map((r) => ({ id: r.id, label: `${r.name} (${r.sku})`, deleted_at: r.deleted_at })) },
    { kind: "category", title: "Categories", items: (categories.data ?? []).map((r) => ({ id: r.id, label: r.name, deleted_at: r.deleted_at })) },
    { kind: "page", title: "Pages", items: (pages.data ?? []).map((r) => ({ id: r.id, label: r.title, deleted_at: r.deleted_at })) },
    { kind: "media", title: "Images", items: (media.data ?? []).map((r) => ({ id: r.id, label: r.filename, deleted_at: r.deleted_at })) },
    { kind: "inquiry", title: "Inquiries", items: (inquiries.data ?? []).map((r) => ({ id: r.id, label: `${r.reference} · ${r.full_name}`, deleted_at: r.deleted_at })) },
  ];
  const trashCount = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <>
      <PageHeader title="Backup & recovery" crumbs={[{ label: "Backup & recovery" }]} description="Download exports of your content, and restore or permanently delete items from the trash." />
      <div className="space-y-6">
        <Card title="Exports">
          <div className="flex flex-wrap gap-2">
            <a href="/admin/api/export/content" className="admin-btn-primary">
              <Download className="h-4 w-4" aria-hidden /> Full content (JSON)
            </a>
            <a href="/admin/api/export/products" className="admin-btn-secondary">
              Products (CSV)
            </a>
            <a href="/admin/api/export/categories" className="admin-btn-secondary">
              Categories (CSV)
            </a>
            <a href="/admin/api/export/pages" className="admin-btn-secondary">
              Pages (CSV)
            </a>
            <a href="/admin/api/export/inquiries" className="admin-btn-secondary">
              Inquiries (CSV)
            </a>
          </div>
          <p className="mt-3 text-xs text-admin-muted">
            The JSON export contains products, categories, pages, homepage, menus, settings, redirects and image records (not the image files, and no passwords or API keys). Inquiries are exported separately because they contain customer personal data — store those files securely.
          </p>
        </Card>

        <Card title="Database and file backups">
          <Notice tone="warning">
            This portal cannot confirm that automatic backups are running. Automatic daily database backups depend on your Supabase plan (Pro and above include them; Point-in-Time Recovery is an add-on), and stored image files are not included in database backups. Check <strong>Supabase dashboard → Database → Backups</strong> and follow the backup section of the deployment guide.
          </Notice>
        </Card>

        <Card title={`Trash (${trashCount})`} description="Deleted items stay here until permanently deleted. Restored products and pages come back as drafts.">
          {trashCount === 0 ? (
            <p className="text-sm text-admin-muted">The trash is empty.</p>
          ) : (
            <div className="space-y-6">
              {groups
                .filter((g) => g.items.length)
                .map((g) => (
                  <div key={g.kind}>
                    <h3 className="mb-2 text-sm font-semibold">{g.title}</h3>
                    <ul className="divide-y divide-admin-border">
                      {g.items.map((i) => (
                        <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                          <span>
                            {i.label} <span className="text-xs text-admin-muted">· deleted {formatDateTime(i.deleted_at)}</span>
                          </span>
                          <TrashRow kind={g.kind} id={i.id} label={i.label} />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
