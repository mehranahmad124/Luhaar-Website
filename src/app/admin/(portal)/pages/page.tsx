import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { pagePath } from "@/lib/urls";
import { formatDate } from "@/lib/utils";
import { Badge, PageHeader, StatusBadge } from "@/components/admin/ui";

export const metadata = { title: "Website pages" };

export default async function PagesList() {
  const session = await requirePermission("pages.read");
  const { data } = await session.db.from("pages").select("id, title, slug, system_key, status, updated_at, noindex").is("deleted_at", null).order("system_key", { nullsFirst: false }).order("title");
  const pages = data ?? [];

  return (
    <>
      <PageHeader
        title="Website pages"
        description="Edit the core pages (About, Craftsmanship, FAQ…) and create additional informational pages."
        crumbs={[{ label: "Website pages" }]}
        actions={
          <>
            <a href="/admin/api/export/pages" className="admin-btn-secondary">
              <Download className="h-4 w-4" aria-hidden /> Export CSV
            </a>
            {session.can("pages.write") && (
              <Link href="/admin/pages/new" className="admin-btn-primary">
                <Plus className="h-4 w-4" aria-hidden /> New page
              </Link>
            )}
          </>
        }
      />
      <div className="admin-card overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Title</th>
              <th scope="col">Address</th>
              <th scope="col">Status</th>
              <th scope="col">Updated</th>
            </tr>
          </thead>
          <tbody>
            {pages.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/admin/pages/${p.id}`} className="font-medium hover:underline">
                    {p.title}
                  </Link>{" "}
                  {p.system_key && <Badge>core page</Badge>} {p.noindex && <Badge tone="amber">noindex</Badge>}
                </td>
                <td className="font-mono text-xs">{pagePath(p)}</td>
                <td>
                  <StatusBadge status={p.status} />
                </td>
                <td className="text-xs text-admin-muted">{formatDate(p.updated_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
