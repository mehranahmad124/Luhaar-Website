import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import type { MediaAsset } from "@/lib/admin/actions/media";
import { clampInt, firstParam } from "@/lib/utils";
import { PageHeader, Pager, withParams } from "@/components/admin/ui";
import { MediaLibrary } from "@/components/admin/media-library";

export const metadata = { title: "Media library" };
const PER_PAGE = 48;

export default async function MediaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requirePermission("media.read");
  const sp = await searchParams;
  const params = { q: firstParam(sp.q)?.trim().slice(0, 100), folder: firstParam(sp.folder), missing: firstParam(sp.missing) };
  const page = clampInt(firstParam(sp.page), 1, 1000, 1);

  let query = session.db
    .from("media_assets")
    .select("id, path, filename, title, alt_text, mime_type, width, height, size_bytes, original_size_bytes, folder, focal_x, focal_y, created_at, deleted_at", { count: "exact" })
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  if (params.q) {
    const q = params.q.replace(/[%,()]/g, " ");
    query = query.or(`filename.ilike.%${q}%,title.ilike.%${q}%,alt_text.ilike.%${q}%`);
  }
  if (params.folder) query = query.eq("folder", params.folder);
  if (params.missing === "alt") query = query.eq("alt_text", "");

  const [{ data, count }, { data: folderRows }] = await Promise.all([query, session.db.from("media_assets").select("folder").is("deleted_at", null).limit(5000)]);
  const folders = [...new Set((folderRows ?? []).map((f) => f.folder as string))].sort();
  const total = count ?? 0;

  return (
    <>
      <PageHeader title="Media library" description="Images are stored on Cloudinary, which keeps the original and serves sized, optimised copies. Always describe each image in its alt text." crumbs={[{ label: "Media library" }]} />
      <form method="get" className="admin-card mb-4 flex flex-wrap items-end gap-3 p-3" role="search" aria-label="Filter media">
        <div className="min-w-48 flex-1">
          <label htmlFor="m-q" className="admin-label">
            Search
          </label>
          <input id="m-q" name="q" type="search" defaultValue={params.q} placeholder="Filename, title or alt text" className="admin-input" />
        </div>
        <div>
          <label htmlFor="m-folder" className="admin-label">
            Folder
          </label>
          <select id="m-folder" name="folder" defaultValue={params.folder ?? ""} className="admin-input">
            <option value="">All folders</option>
            {folders.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </div>
        <label className="flex h-9 items-center gap-2 text-sm">
          <input type="checkbox" name="missing" value="alt" defaultChecked={params.missing === "alt"} /> Missing alt text
        </label>
        <button type="submit" className="admin-btn-primary">
          Apply
        </button>
        {(params.q || params.folder || params.missing) && (
          <Link href="/admin/media" className="admin-btn-ghost">
            Clear
          </Link>
        )}
      </form>
      <MediaLibrary items={(data ?? []) as MediaAsset[]} folders={folders} canWrite={session.can("media.write")} canDelete={session.can("media.delete")} />
      <Pager page={page} pageCount={Math.ceil(total / PER_PAGE)} total={total} hrefFor={(p) => withParams("/admin/media", params, { page: p })} />
    </>
  );
}
