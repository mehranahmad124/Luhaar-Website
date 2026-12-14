import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { fillDays, loadSummary, resolveRange } from "@/lib/admin/analytics";
import { firstParam } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Card, Notice, PageHeader, StatCard } from "@/components/admin/ui";
import { DailyAreaChart, DailyBarChart } from "@/components/admin/charts";
import { RankedList } from "@/components/admin/ranked-list";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requirePermission("analytics.read");
  const sp = await searchParams;
  const range = resolveRange({ range: firstParam(sp.range), from: firstParam(sp.from), to: firstParam(sp.to) });
  const [summary, { data: settings }] = await Promise.all([loadSummary(session.db, range.from, range.to), session.db.from("site_settings").select("value").eq("key", "analytics").maybeSingle()]);
  const cfg = (settings?.value ?? {}) as { first_party_enabled?: boolean; ga_measurement_id?: string };
  const daily = summary ? fillDays(summary.daily, range.from, range.to, { views: 0, visitors: 0 }) : [];
  const dailyInq = summary ? fillDays(summary.daily_inquiries, range.from, range.to, { count: 0 }) : [];
  const conversion = summary && summary.unique_visitors > 0 ? ((summary.inquiries / summary.unique_visitors) * 100).toFixed(1) : null;

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Privacy-friendly, first-party statistics: no cookies, no personal data, visitors counted with a daily-rotating anonymous hash. Bots and visitors with Do Not Track / Global Privacy Control are not counted."
        crumbs={[{ label: "Analytics" }]}
      />
      <form method="get" className="admin-card mb-6 flex flex-wrap items-end gap-2 p-3" aria-label="Date range">
        {(["7d", "30d", "90d", "365d"] as const).map((k) => (
          <Link key={k} href={`/admin/analytics?range=${k}`} className={cn("admin-btn-secondary h-8", range.key === k && "bg-admin-hover font-semibold")} aria-current={range.key === k ? "true" : undefined}>
            Last {k.replace("d", " days")}
          </Link>
        ))}
        <div className="ml-auto flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="a-from" className="admin-label">
              From
            </label>
            <input id="a-from" type="date" name="from" defaultValue={range.from} className="admin-input h-8" />
          </div>
          <div>
            <label htmlFor="a-to" className="admin-label">
              To
            </label>
            <input id="a-to" type="date" name="to" defaultValue={range.to} className="admin-input h-8" />
          </div>
          <button type="submit" className="admin-btn-primary h-8">
            Apply
          </button>
        </div>
      </form>

      {cfg.first_party_enabled === false && (
        <div className="mb-4">
          <Notice tone="warning">First-party analytics is switched off in Website Settings → Analytics, so no new visits are being recorded.</Notice>
        </div>
      )}
      {!summary ? (
        <Notice tone="error">Analytics data could not be loaded.</Notice>
      ) : summary.page_views === 0 && summary.inquiries === 0 ? (
        <Notice tone="info">No visits have been recorded for this period yet. Statistics appear here once the live website receives visitors.</Notice>
      ) : null}

      {summary && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard label="Page views" value={summary.page_views.toLocaleString()} />
            <StatCard label="Unique visitors" value={summary.unique_visitors.toLocaleString()} hint="Counted per day" />
            <StatCard label="Product page views" value={summary.product_page_views.toLocaleString()} />
            <StatCard label="Inquiries" value={summary.inquiries.toLocaleString()} hint={`${summary.product_inquiries} about a product`} href="/admin/inquiries" />
            <StatCard label="Inquiry rate" value={conversion ? `${conversion}%` : "—"} hint="Inquiries ÷ visitors" />
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card title="Page views per day">
              <DailyAreaChart data={daily} valueKey="views" unit="page views" label="Page views per day" />
            </Card>
            <Card title="Inquiries per day">
              <DailyBarChart data={dailyInq} valueKey="count" unit="inquiries" label="Inquiries per day" />
            </Card>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
            <Card>
              <RankedList title="Most viewed products" unit="views" rows={summary.top_products.map((p) => ({ name: `${p.name} (${p.sku})`, count: p.count, href: `/admin/products/${p.id}` }))} />
            </Card>
            <Card>
              <RankedList title="Most viewed categories" unit="views" rows={summary.top_categories.map((c) => ({ name: c.name, count: c.count }))} />
            </Card>
            <Card>
              <RankedList title="Top pages" unit="views" rows={summary.top_pages} />
            </Card>
            <Card>
              <RankedList title="Traffic sources" unit="views" rows={summary.sources} />
            </Card>
            <Card>
              <RankedList title="Countries" unit="visitors" rows={summary.countries} empty="Country is only known when the hosting platform provides it (e.g. Vercel)." />
            </Card>
            <Card>
              <RankedList title="Devices" unit="views" rows={summary.devices} />
            </Card>
          </div>
          <p className="text-xs text-admin-muted">
            {cfg.ga_measurement_id
              ? `Google Analytics (${cfg.ga_measurement_id}) is configured and loads only for visitors who accept analytics cookies — view its reports in Google Analytics.`
              : "Google Analytics is not configured. It is optional; add a GA4 measurement ID in Website Settings → Analytics if you want it."}
          </p>
        </div>
      )}
    </>
  );
}
