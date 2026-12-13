import Link from "next/link";
import { Download } from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { INQUIRY_STATUSES, INQUIRY_TYPES } from "@/lib/types";
import { clampInt, firstParam } from "@/lib/utils";
import { EmptyState, PageHeader, Pager, withParams } from "@/components/admin/ui";
import { InquiryTable, type InquiryRow } from "@/components/admin/inquiry-table";

export const metadata = { title: "Customer inquiries" };
const PER_PAGE = 30;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requirePermission("inquiries.read");
  const sp = await searchParams;
  const params = {
    q: firstParam(sp.q)?.trim().slice(0, 100),
    status: firstParam(sp.status),
    type: firstParam(sp.type),
    country: firstParam(sp.country)?.trim().slice(0, 80),
    from: firstParam(sp.from),
    to: firstParam(sp.to),
    unread: firstParam(sp.unread),
  };
  const page = clampInt(firstParam(sp.page), 1, 1000, 1);

  let query = session.db
    .from("inquiries")
    .select("id, reference, full_name, email, company, country, inquiry_type, product_name, status, is_read, created_at, notification_status, assignee:assigned_to(full_name, email)", { count: "exact" })
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  if (params.q) {
    const q = params.q.replace(/[%,()]/g, " ");
    query = query.or(`reference.ilike.%${q}%,full_name.ilike.%${q}%,email.ilike.%${q}%,company.ilike.%${q}%,product_name.ilike.%${q}%,product_reference.ilike.%${q}%`);
  }
  if (params.status && INQUIRY_STATUSES.some((s) => s.value === params.status)) query = query.eq("status", params.status);
  else query = query.neq("status", "spam");
  if (params.type && INQUIRY_TYPES.some((t) => t.value === params.type)) query = query.eq("inquiry_type", params.type);
  if (params.country) query = query.ilike("country", `%${params.country.replace(/[%,()]/g, " ")}%`);
  if (params.from && DATE.test(params.from)) query = query.gte("created_at", params.from);
  if (params.to && DATE.test(params.to)) query = query.lte("created_at", `${params.to}T23:59:59Z`);
  if (params.unread === "1") query = query.eq("is_read", false);

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);
  const total = count ?? 0;
  const rows: InquiryRow[] = (data ?? []).map((i) => ({
    id: i.id as string,
    reference: i.reference as string,
    name: i.full_name as string,
    email: i.email as string,
    company: (i.company as string) ?? "",
    country: i.country as string,
    type: i.inquiry_type as string,
    product: (i.product_name as string) ?? "",
    status: i.status as string,
    isRead: i.is_read as boolean,
    createdAt: i.created_at as string,
    notification: i.notification_status as string,
    assignee: (i.assignee as unknown as { full_name: string; email: string } | null)?.full_name || null,
  }));
  const exportHref = withParams("/admin/api/export/inquiries", { status: params.status, from: params.from, to: params.to }, {});

  return (
    <>
      <PageHeader
        title="Customer inquiries"
        description="Every inquiry is stored here, even when an email notification could not be delivered."
        crumbs={[{ label: "Customer inquiries" }]}
        actions={
          session.can("inquiries.export") && (
            <a href={exportHref} className="admin-btn-secondary">
              <Download className="h-4 w-4" aria-hidden /> Export CSV
            </a>
          )
        }
      />
      <form method="get" className="admin-card mb-4 grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-4 xl:flex xl:flex-wrap xl:items-end" role="search" aria-label="Filter inquiries">
        <div className="xl:min-w-56 xl:flex-1">
          <label htmlFor="i-q" className="admin-label">
            Search
          </label>
          <input id="i-q" name="q" type="search" defaultValue={params.q} placeholder="Reference, name, email, product" className="admin-input" />
        </div>
        <div>
          <label htmlFor="i-status" className="admin-label">
            Status
          </label>
          <select id="i-status" name="status" defaultValue={params.status ?? ""} className="admin-input">
            <option value="">All (except spam)</option>
            {INQUIRY_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="i-type" className="admin-label">
            Type
          </label>
          <select id="i-type" name="type" defaultValue={params.type ?? ""} className="admin-input">
            <option value="">All types</option>
            {INQUIRY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="i-country" className="admin-label">
            Country
          </label>
          <input id="i-country" name="country" defaultValue={params.country} className="admin-input" />
        </div>
        <div>
          <label htmlFor="i-from" className="admin-label">
            From
          </label>
          <input id="i-from" name="from" type="date" defaultValue={params.from} className="admin-input" />
        </div>
        <div>
          <label htmlFor="i-to" className="admin-label">
            To
          </label>
          <input id="i-to" name="to" type="date" defaultValue={params.to} className="admin-input" />
        </div>
        <label className="flex h-9 items-center gap-2 text-sm">
          <input type="checkbox" name="unread" value="1" defaultChecked={params.unread === "1"} /> Unread only
        </label>
        <div className="flex gap-2">
          <button type="submit" className="admin-btn-primary">
            Apply
          </button>
          {Object.values(params).some(Boolean) && (
            <Link href="/admin/inquiries" className="admin-btn-ghost">
              Clear
            </Link>
          )}
        </div>
      </form>
      {rows.length === 0 ? (
        <EmptyState title="No inquiries found" description={Object.values(params).some(Boolean) ? "Try different filters." : "Inquiries submitted on the website will appear here."} />
      ) : (
        <InquiryTable rows={rows} canWrite={session.can("inquiries.write")} canDelete={session.can("inquiries.delete")} />
      )}
      <Pager page={page} pageCount={Math.ceil(total / PER_PAGE)} total={total} hrefFor={(p) => withParams("/admin/inquiries", params, { page: p })} />
    </>
  );
}
