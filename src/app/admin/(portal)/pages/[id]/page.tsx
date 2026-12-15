import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { mediaByIds } from "@/lib/admin/queries";
import { restorePageRevision } from "@/lib/admin/actions/content";
import { formatDateTime } from "@/lib/utils";
import { Card, PageHeader } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/client-ui";
import { PageEditor, type EditorPage } from "@/components/admin/page-editor";

export const metadata = { title: "Edit page" };

export default async function PageEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requirePermission("pages.read");
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();

  let page: EditorPage | null = null;
  let revisions: { id: string; note: string; created_at: string; author: string }[] = [];
  if (!isNew) {
    const [{ data }, { data: revs }] = await Promise.all([
      session.db.from("pages").select("*").eq("id", id).maybeSingle(),
      session.db.from("page_revisions").select("id, note, created_at, author:created_by(full_name)").eq("page_id", id).order("created_at", { ascending: false }).limit(15),
    ]);
    if (!data) notFound();
    const sections = (data.sections ?? []) as { heading: string; body: string; media_id: string | null; video_url?: string }[];
    const media = await mediaByIds(session.db, [data.featured_media_id, data.seo_image_id, ...(data.gallery_media_ids ?? []), ...sections.map((s) => s.media_id)]);
    const img = (mid: string | null) => (mid ? (media.get(mid) ?? null) : null);
    page = {
      id: data.id,
      system_key: data.system_key,
      title: data.title,
      slug: data.slug,
      excerpt: data.excerpt ?? "",
      body: data.body ?? "",
      sections: sections.map((s, i) => ({ key: `s${i}`, heading: s.heading ?? "", body: s.body ?? "", media: img(s.media_id), video_url: s.video_url ?? "" })),
      featured: img(data.featured_media_id),
      gallery: ((data.gallery_media_ids ?? []) as string[]).map(img).filter((m): m is NonNullable<typeof m> => Boolean(m)),
      status: data.status,
      show_in_sitemap: data.show_in_sitemap,
      seo_title: data.seo_title ?? "",
      seo_description: data.seo_description ?? "",
      seo_image: img(data.seo_image_id),
      noindex: data.noindex,
      updated_at: data.updated_at,
    };
    revisions = (revs ?? []).map((r) => ({ id: r.id, note: r.note, created_at: r.created_at, author: (r.author as unknown as { full_name: string } | null)?.full_name || "Staff" }));
  }
  const canWrite = session.can("pages.write");

  return (
    <>
      <PageHeader title={page ? page.title : "New page"} crumbs={[{ label: "Website pages", href: "/admin/pages" }, { label: page ? page.title : "New" }]} />
      <PageEditor page={page} canWrite={canWrite} canDelete={session.can("pages.delete")} />
      {revisions.length > 0 && (
        <div className="mt-6">
          <Card title="Version history" description="Each save is kept. Restoring copies the content of that version into the page.">
            <ul className="divide-y divide-admin-border text-sm">
              {revisions.map((r, i) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    {formatDateTime(r.created_at)} · {r.author} <span className="text-admin-muted">({r.note || "saved"})</span>
                    {i === 0 && <span className="ml-2 text-xs text-admin-muted">current</span>}
                  </span>
                  {canWrite && i > 0 && (
                    <ActionButton className="admin-btn-ghost h-8" action={restorePageRevision.bind(null, r.id)}>
                      Restore
                    </ActionButton>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}
