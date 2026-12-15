import Link from "next/link";
import { FilePlus, ImagePlus, Inbox, PackagePlus } from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { fillDays, loadSummary, resolveRange } from "@/lib/admin/analytics";
import { isEmailConfigured } from "@/lib/email";
import { formatDateTime } from "@/lib/utils";
import { Card, Notice, PageHeader, StatCard, StatusBadge } from "@/components/admin/ui";
import { DailyAreaChart } from "@/components/admin/charts";
import { RankedList } from "@/components/admin/ranked-list";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const session = await requirePermission("dashboard.read");
  const db = session.db;
  const range = resolveRange({ range: "30d" });
  const canInquiries = session.can("inquiries.read");
  const canAnalytics = session.can("analytics.read");

  const count = (q: PromiseLike<{ count: number | null }>) => Promise.resolve(q).then((r) => r.count ?? 0);
  const [products, published, drafts, categories, newInq, unread, recent, updated, summary] = await Promise.all([
    count(db.from("products").select("id", { count: "exact", head: true }).is("deleted_at", null)),
    count(db.from("products").select("id", { count: "exact", head: true }).is("deleted_at", null).eq("status", "published")),
    count(db.from("products").select("id", { count: "exact", head: true }).is("deleted_at", null).eq("status", "draft")),
    count(db.from("categories").select("id", { count: "exact", head: true }).is("deleted_at", null)),
    canInquiries ? count(db.from("inquiries").select("id", { count: "exact", head: true }).is("deleted_at", null).eq("status", "new")) : Promise.resolve(0),
    canInquiries ? count(db.from("inquiries").select("id", { count: "exact", head: true }).is("deleted_at", null).eq("is_read", false)) : Promise.resolve(0),
    canInquiries ? db.from("inquiries").select("id, reference, full_name, country, status, created_at, product_name").is("deleted_at", null).neq("status", "spam").order("created_at", { ascending: false }).limit(6).then((r) => r.data ?? []) : Promise.resolve([]),
    db.from("products").select("id, name, sku, status, updated_at").is("deleted_at", null).order("updated_at", { ascending: false }).limit(6).then((r) => r.data ?? []),
    canAnalytics ? loadSummary(db, range.from, range.to) : Promise.resolve(null),
  ]);
  const { data: failedRows, count: failedNotifications } = canInquiries
    ? await db.from("inquiries").select("id, reference", { count: "exact" }).eq("notification_status", "failed").is("deleted_at", null).order("created_at", { ascending: false }).limit(3)
    : { data: [], count: 0 };

  return (
    <>
      <PageHeader title={`Welcome${session.profile.full_name ? `, ${session.profile.full_name.split(" ")[0]}` : ""}`} description="Overview of the Craftvik website." />

      <div className="mb-6 space-y-3">
        {!isEmailConfigured() && session.can("settings.read") && (
          <Notice tone="warning">Email delivery is not configured. Inquiries are still saved here, but no notification emails are sent. See the deployment guide to set up the email provider.</Notice>
        )}
        {(failedNotifications ?? 0) > 0 && (
          <Notice tone="error">
            {failedNotifications === 1 ? "1 inquiry notification email failed to send" : `${failedNotifications} inquiry notification emails failed to send`}:{" "}
            {(failedRows ?? []).map((r, i) => (
              <span key={r.id as string}>
                {i > 0 && ", "}
                <Link href={`/admin/inquiries/${r.id}`} className="font-medium underline underline-offset-2">
                  {r.reference as string}
                </Link>
              </span>
            ))}
            . Open it to resend the email or dismiss the warning.
          </Notice>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Products" value={products} hint={`${published} published · ${drafts} drafts`} href="/admin/products" />
        <StatCard label="Categories" value={categories} href="/admin/categories" />
        {canInquiries && <StatCard label="New inquiries" value={newInq} hint={`${unread} unread`} href="/admin/inquiries?status=new" />}
        {summary && <StatCard label="Visitors (30 days)" value={summary.unique_visitors.toLocaleString()} hint={`${summary.page_views.toLocaleString()} page views`} href="/admin/analytics" />}
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {session.can("products.write") && (
          <Link href="/admin/products/new" className="admin-btn-secondary">
            <PackagePlus className="h-4 w-4" aria-hidden /> Add product
          </Link>
        )}
        {session.can("media.write") && (
          <Link href="/admin/media" className="admin-btn-secondary">
            <ImagePlus className="h-4 w-4" aria-hidden /> Upload images
          </Link>
        )}
        {session.can("pages.write") && (
          <Link href="/admin/pages/new" className="admin-btn-secondary">
            <FilePlus className="h-4 w-4" aria-hidden /> New page
          </Link>
        )}
        {canInquiries && (
          <Link href="/admin/inquiries" className="admin-btn-secondary">
            <Inbox className="h-4 w-4" aria-hidden /> View inquiries
          </Link>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        {canInquiries && (
          <Card title="Latest inquiries" actions={<Link href="/admin/inquiries" className="text-xs underline">All inquiries</Link>}>
            {recent.length === 0 ? (
              <p className="text-sm text-admin-muted">No inquiries yet.</p>
            ) : (
              <ul className="divide-y divide-admin-border text-sm">
                {recent.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 py-2">
                    <Link href={`/admin/inquiries/${i.id}`} className="min-w-0 hover:underline">
                      <span className="font-medium">{i.full_name}</span> <span className="text-admin-muted">· {i.country}</span>
                      <span className="block truncate text-xs text-admin-muted">
                        {i.reference}
                        {i.product_name && ` · ${i.product_name}`} · {formatDateTime(i.created_at)}
                      </span>
                    </Link>
                    <StatusBadge status={i.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
        <Card title="Recently updated products" actions={<Link href="/admin/products" className="text-xs underline">All products</Link>}>
          {updated.length === 0 ? (
            <p className="text-sm text-admin-muted">No products yet. Add the first one with real product photographs.</p>
          ) : (
            <ul className="divide-y divide-admin-border text-sm">
              {updated.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                  <Link href={`/admin/products/${p.id}`} className="min-w-0 truncate hover:underline">
                    {p.name} <span className="text-xs text-admin-muted">({p.sku})</span>
                  </Link>
                  <StatusBadge status={p.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
        {summary && (
          <>
            <Card title="Page views — last 30 days">
              <DailyAreaChart data={fillDays(summary.daily, range.from, range.to, { views: 0, visitors: 0 })} valueKey="views" unit="page views" label="Page views per day, last 30 days" />
            </Card>
            <Card>
              <RankedList title="Most viewed products — last 30 days" unit="views" rows={summary.top_products.map((p) => ({ name: `${p.name} (${p.sku})`, count: p.count, href: `/admin/products/${p.id}` }))} />
            </Card>
          </>
        )}
      </div>
    </>
  );
}
