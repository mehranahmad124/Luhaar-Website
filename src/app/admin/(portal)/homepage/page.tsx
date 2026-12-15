import { requirePermission } from "@/lib/auth/session";
import { categoryOptions, mediaByIds } from "@/lib/admin/queries";
import type { HomepageSection } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { Card, PageHeader } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/client-ui";
import { HomepageEditor } from "@/components/admin/homepage-editor";
import { restoreHomepageRevision } from "@/lib/admin/actions/content";

export const metadata = { title: "Homepage" };

function collectMediaIds(sections: HomepageSection[]): (string | null)[] {
  return sections.flatMap((s) => {
    if (s.type === "hero") return [s.content.desktop_media_id, s.content.mobile_media_id];
    if (s.type === "introduction" || s.type === "custom_forging" || s.type === "cta_banner") return [s.content.media_id];
    if (s.type === "craftsmanship") return s.content.steps.map((st) => st.media_id);
    return [];
  });
}

export default async function HomepageAdmin() {
  const session = await requirePermission("homepage.read");
  const db = session.db;
  const [{ data: sections }, { data: revisions }, categories, { data: products }] = await Promise.all([
    db.from("homepage_sections").select("id, type, position, is_enabled, content").order("position"),
    db.from("homepage_revisions").select("id, note, created_at, author:created_by(full_name, email)").order("created_at", { ascending: false }).limit(20),
    categoryOptions(db),
    db.from("products").select("id, name, sku").eq("status", "published").is("deleted_at", null).order("name").limit(500),
  ]);
  const list = (sections ?? []) as HomepageSection[];
  const media = await mediaByIds(db, collectMediaIds(list));
  const canWrite = session.can("homepage.write");

  return (
    <>
      <PageHeader
        title="Homepage"
        description="Design your homepage: choose a layout, arrange and edit sections, preview, then publish."
        crumbs={[{ label: "Homepage" }]}
      />
      <HomepageEditor
        sections={list}
        media={Object.fromEntries(media)}
        categories={categories}
        products={(products ?? []).map((p) => ({ id: p.id as string, label: `${p.name} (${p.sku})` }))}
        canWrite={canWrite}
        history={
            <Card title="Published versions" description="Every time you publish, a version is kept here. The newest is live on the website; restore an earlier one at any time.">
              {(revisions ?? []).length === 0 ? (
                <p className="text-sm text-admin-muted">Nothing published yet.</p>
              ) : (
                <ul className="divide-y divide-admin-border text-sm">
                  {(revisions ?? []).map((r, i) => (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span>
                        {formatDateTime(r.created_at)} · {(r.author as unknown as { full_name: string; email: string } | null)?.full_name || "System"}
                        {r.note && <span className="text-admin-muted"> — {r.note}</span>}
                        {i === 0 && <span className="ml-2 text-xs font-medium text-emerald-600">Live</span>}
                      </span>
                      {canWrite && i > 0 && (
                        <ActionButton className="admin-btn-ghost h-8" action={restoreHomepageRevision.bind(null, r.id as string)}>
                          Restore
                        </ActionButton>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
        }
      />

    </>
  );
}
