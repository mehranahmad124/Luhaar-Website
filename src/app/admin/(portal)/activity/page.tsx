import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { clampInt, firstParam, formatDateTime } from "@/lib/utils";
import { EmptyState, PageHeader, Pager, withParams } from "@/components/admin/ui";

export const metadata = { title: "Activity logs" };
const PER_PAGE = 50;
const RESOURCES = ["product", "category", "media", "inquiry", "homepage", "page", "navigation", "settings", "redirect", "user", "auth", "export", "specification_definition"];

function describe(details: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(details ?? {})) {
    if (v === undefined || v === null || k === "ids") continue;
    parts.push(`${k}: ${Array.isArray(v) ? v.slice(0, 6).join(", ") + (v.length > 6 ? "…" : "") : typeof v === "object" ? JSON.stringify(v) : String(v)}`);
  }
  return parts.join(" · ").slice(0, 240);
}

export default async function ActivityPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requirePermission("audit.read");
  const sp = await searchParams;
  const params = { resource: firstParam(sp.resource), actor: firstParam(sp.actor)?.trim().slice(0, 100), from: firstParam(sp.from), to: firstParam(sp.to) };
  const page = clampInt(firstParam(sp.page), 1, 2000, 1);

  let query = session.db.from("audit_logs").select("id, actor_email, action, resource_type, resource_id, details, created_at", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  if (params.resource && RESOURCES.includes(params.resource)) query = query.eq("resource_type", params.resource);
  if (params.actor) query = query.ilike("actor_email", `%${params.actor.replace(/[%,()]/g, "")}%`);
  if (params.from && /^\d{4}-\d{2}-\d{2}$/.test(params.from)) query = query.gte("created_at", params.from);
  if (params.to && /^\d{4}-\d{2}-\d{2}$/.test(params.to)) query = query.lte("created_at", `${params.to}T23:59:59Z`);
  const { data, count } = await query;
  const total = count ?? 0;

  return (
    <>
      <PageHeader title="Activity logs" description="A permanent record of sign-ins and changes made in the portal. Entries cannot be edited or deleted. Passwords and customer messages are never recorded here." crumbs={[{ label: "Activity logs" }]} />
      <form method="get" className="admin-card mb-4 flex flex-wrap items-end gap-3 p-3" aria-label="Filter activity">
        <div>
          <label htmlFor="al-res" className="admin-label">
            Area
          </label>
          <select id="al-res" name="resource" defaultValue={params.resource ?? ""} className="admin-input">
            <option value="">All</option>
            {RESOURCES.map((r) => (
              <option key={r} value={r}>
                {r.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="al-actor" className="admin-label">
            User email
          </label>
          <input id="al-actor" name="actor" defaultValue={params.actor} className="admin-input" />
        </div>
        <div>
          <label htmlFor="al-from" className="admin-label">
            From
          </label>
          <input id="al-from" type="date" name="from" defaultValue={params.from} className="admin-input" />
        </div>
        <div>
          <label htmlFor="al-to" className="admin-label">
            To
          </label>
          <input id="al-to" type="date" name="to" defaultValue={params.to} className="admin-input" />
        </div>
        <button type="submit" className="admin-btn-primary">
          Apply
        </button>
        {Object.values(params).some(Boolean) && (
          <Link href="/admin/activity" className="admin-btn-ghost">
            Clear
          </Link>
        )}
      </form>
      {(data ?? []).length === 0 ? (
        <EmptyState title="No activity found" />
      ) : (
        <div className="admin-card overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Who</th>
                <th scope="col">Action</th>
                <th scope="col">Details</th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((l) => (
                <tr key={l.id}>
                  <td className="text-xs whitespace-nowrap text-admin-muted">{formatDateTime(l.created_at)}</td>
                  <td className="text-xs">{l.actor_email ?? "System"}</td>
                  <td className="font-mono text-xs">{l.action}</td>
                  <td className="max-w-md text-xs text-admin-muted">{describe(l.details as Record<string, unknown>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pageCount={Math.ceil(total / PER_PAGE)} total={total} hrefFor={(p) => withParams("/admin/activity", params, { page: p })} />
    </>
  );
}
