"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CloudUpload, Download, Loader2, RefreshCw, X } from "lucide-react";
import { countMediaToMigrate, getMediaUsage, getOriginalUrl, migrateMediaBatch, supabaseMediaLeftovers, trashMedia, updateMedia, type MediaAsset } from "@/lib/admin/actions/media";
import { mediaUrl } from "@/lib/media";
import { cn, formatBytes, formatDate } from "@/lib/utils";
import { Badge, EmptyState, Field } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/client-ui";
import { MediaUploader, thumbUrl, uploadImage, UrlImporter } from "@/components/admin/media";
import { toast } from "@/components/admin/toast";

type Usage = { resource_type: string; resource_id: string | null; label: string; is_public: boolean };

export function MediaLibrary({ items, folders, canWrite, canDelete }: { items: MediaAsset[]; folders: string[]; canWrite: boolean; canDelete: boolean }) {
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const router = useRouter();

  return (
    <div className="space-y-4">
      {canWrite && <MigrateToCloudinary />}
      {canDelete && <SupabaseLeftovers />}
      {canWrite && <MediaUploader folder="general" onUploaded={() => router.refresh()} />}
      {items.length === 0 ? (
        <EmptyState title="No images found" description="Upload product photographs, banners and page images here." />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6 2xl:grid-cols-8">
          {items.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setSelected(m)}
                className={cn("block w-full overflow-hidden rounded-md border-2 bg-admin-panel text-left", selected?.id === m.id ? "border-admin-brand" : "border-transparent hover:border-admin-border")}
              >
                <img src={thumbUrl(m)} alt={m.alt_text} loading="lazy" className="aspect-square w-full bg-admin-hover object-cover" />
                <span className="block truncate px-1.5 pt-1 text-xs">{m.filename}</span>
                <span className="block px-1.5 pb-1.5 text-[0.65rem] text-admin-muted">
                  {m.width}×{m.height} · {m.folder}
                  {!m.alt_text && <span className="ml-1 text-amber-600">· no alt</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected && <MediaDetails key={selected.id} asset={selected} folders={folders} canWrite={canWrite} canDelete={canDelete} onClose={() => setSelected(null)} />}
    </div>
  );
}

function MediaDetails({ asset, folders, canWrite, canDelete, onClose }: { asset: MediaAsset; folders: string[]; canWrite: boolean; canDelete: boolean; onClose: () => void }) {
  const [v, setV] = useState({ filename: asset.filename, title: asset.title, alt_text: asset.alt_text, folder: asset.folder, focal_x: Number(asset.focal_x), focal_y: Number(asset.focal_y) });
  const [usage, setUsage] = useState<Usage[] | null>(null);
  const [replacing, setReplacing] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  useEffect(() => {
    void getMediaUsage(asset.id).then((r) => setUsage(r.ok ? (r.data ?? []) : []));
  }, [asset.id]);

  const save = () =>
    start(async () => {
      const r = await updateMedia({ id: asset.id, ...v });
      toast.result(r);
      if (r.ok) router.refresh();
    });

  const replace = async (file: File | undefined) => {
    if (!file) return;
    try {
      setReplacing(0);
      await uploadImage(file, { replaceId: asset.id, onProgress: setReplacing });
      toast.success("Image replaced everywhere it is used");
      router.refresh();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Replacement failed");
    } finally {
      setReplacing(null);
    }
  };

  return (
    <div role="dialog" aria-modal="false" aria-label="Image details" className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-admin-border bg-admin-panel shadow-2xl">
      <div className="flex items-center justify-between border-b border-admin-border px-4 py-3">
        <h2 className="font-semibold">Image details</h2>
        <button type="button" className="admin-btn-ghost px-2" onClick={onClose} aria-label="Close details">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div>
          <p className="admin-label">Focal point {canWrite && <span className="font-normal text-admin-muted">— click the image to set the most important area</span>}</p>
          <button
            type="button"
            disabled={!canWrite}
            className="relative block w-full overflow-hidden rounded-md bg-admin-hover"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setV({ ...v, focal_x: Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 1000, focal_y: Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 1000 });
            }}
          >
            <img src={mediaUrl(asset.path)} alt={asset.alt_text} className="w-full" />
            <span aria-hidden className="absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-admin-brand/70 shadow" style={{ left: `${v.focal_x * 100}%`, top: `${v.focal_y * 100}%` }} />
          </button>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <dt className="text-admin-muted">Dimensions</dt>
          <dd>
            {asset.width} × {asset.height}px
          </dd>
          <dt className="text-admin-muted">Website copy</dt>
          <dd>{formatBytes(asset.size_bytes)} ({asset.path.startsWith("https://res.cloudinary.com/") ? "Cloudinary" : "WebP"})</dd>
          <dt className="text-admin-muted">Original</dt>
          <dd>{asset.original_size_bytes ? formatBytes(asset.original_size_bytes) : "—"}</dd>
          <dt className="text-admin-muted">Uploaded</dt>
          <dd>{formatDate(asset.created_at)}</dd>
        </dl>
        <fieldset disabled={!canWrite} className="space-y-3">
          <Field label="Alt text" htmlFor="md-alt" help="Describe what the image shows, e.g. “Hand-forged iron bracelet with twisted pattern on a dark wooden table”.">
            <textarea id="md-alt" rows={3} maxLength={300} className="admin-textarea" value={v.alt_text} onChange={(e) => setV({ ...v, alt_text: e.target.value })} />
          </Field>
          <Field label="Title" htmlFor="md-title">
            <input id="md-title" className="admin-input" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
          </Field>
          <Field label="Filename" htmlFor="md-filename">
            <input id="md-filename" className="admin-input" value={v.filename} onChange={(e) => setV({ ...v, filename: e.target.value })} />
          </Field>
          <Field label="Folder" htmlFor="md-folder" help="Lowercase letters, numbers and dashes">
            <input id="md-folder" list="md-folders" className="admin-input" value={v.folder} onChange={(e) => setV({ ...v, folder: e.target.value })} />
            <datalist id="md-folders">
              {folders.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
          </Field>
          <button type="button" className="admin-btn-primary w-full" disabled={pending} onClick={save}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Save details
          </button>
        </fieldset>

        <div>
          <p className="admin-label">Used in</p>
          {usage === null ? (
            <p className="text-xs text-admin-muted">Checking…</p>
          ) : usage.length === 0 ? (
            <p className="text-xs text-admin-muted">Not used anywhere.</p>
          ) : (
            <ul className="space-y-1 text-xs">
              {usage.map((u, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Badge tone={u.is_public ? "green" : "gray"}>{u.resource_type}</Badge> {u.label}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-admin-border pt-4">
          {canWrite && (
            <label className="admin-btn-secondary cursor-pointer">
              {replacing !== null ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <RefreshCw className="h-4 w-4" aria-hidden />}
              {replacing !== null ? `Uploading ${replacing}%` : "Replace image"}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => void replace(e.target.files?.[0])} />
            </label>
          )}
          <button
            type="button"
            className="admin-btn-secondary"
            onClick={async () => {
              const r = await getOriginalUrl(asset.id);
              if (r.ok && r.data) window.location.href = r.data;
              else if (!r.ok) toast.error(r.error);
            }}
          >
            <Download className="h-4 w-4" aria-hidden /> Original
          </button>
          {canDelete && (
            <ConfirmButton
              className="admin-btn-ghost text-red-600"
              title="Move this image to the trash?"
              description="Images that are still used by products, pages or settings cannot be deleted."
              confirmLabel="Move to trash"
              disabled={!!usage?.length}
              action={() => trashMedia(asset.id)}
              onDone={(r) => r.ok && onClose()}
            >
              Delete
            </ConfirmButton>
          )}
        </div>
        {canWrite && (
          <UrlImporter
            replaceId={asset.id}
            onAdded={() => {
              router.refresh();
              onClose();
            }}
          />
        )}
      </div>
    </div>
  );
}

/** One-off move of images still stored in Supabase to Cloudinary, in small batches. */
function MigrateToCloudinary() {
  const [state, setState] = useState<{ remaining: number; configured: boolean } | null>(null);
  const [running, setRunning] = useState(false);
  const [moved, setMoved] = useState(0);
  const [failed, setFailed] = useState<{ id: string; filename: string; error: string }[]>([]);
  const router = useRouter();

  useEffect(() => {
    void countMediaToMigrate().then((r) => r.ok && r.data && setState(r.data));
  }, []);

  if (!state || !state.configured || (state.remaining === 0 && !running && moved === 0 && failed.length === 0)) return null;

  const run = async () => {
    setRunning(true);
    setFailed([]);
    const skip: string[] = [];
    let total = moved;
    for (;;) {
      const r = await migrateMediaBatch(skip);
      if (!r.ok || !r.data) {
        toast.error(r.ok ? "The move stopped unexpectedly" : r.error);
        break;
      }
      total += r.data.moved;
      setMoved(total);
      if (r.data.failed.length) {
        skip.push(...r.data.failed.map((f) => f.id));
        setFailed((list) => [...list, ...r.data!.failed]);
      }
      setState((st) => (st ? { ...st, remaining: r.data!.remaining } : st));
      if (r.data.moved === 0 && r.data.failed.length === 0) break;
      if (r.data.remaining - skip.length <= 0) break;
    }
    setRunning(false);
    router.refresh();
    toast.success(`${total} image${total === 1 ? "" : "s"} moved to Cloudinary`);
  };

  const left = state.remaining;
  return (
    <div className="admin-card flex flex-wrap items-center gap-3 p-3 text-sm" aria-live="polite">
      <CloudUpload className="h-5 w-5 shrink-0 text-admin-brand" aria-hidden />
      <p className="min-w-48 flex-1">
        {left > 0 ? (
          <>
            <strong>{left}</strong> image{left === 1 ? " is" : "s are"} still stored in Supabase. Move {left === 1 ? "it" : "them"} to Cloudinary; products and pages keep their images, and the old files stay as a backup.
          </>
        ) : (
          <>All images are on Cloudinary.</>
        )}
        {(moved > 0 || running) && <span className="ml-1 text-admin-muted">Moved so far: {moved}.</span>}
        {failed.length > 0 && (
          <span className="mt-1 block text-red-600">
            Could not move {failed.length}: {failed.slice(0, 3).map((f) => `${f.filename} (${f.error})`).join("; ")}
            {failed.length > 3 ? "…" : ""}
          </span>
        )}
      </p>
      {left > 0 && (
        <button type="button" className="admin-btn-primary" disabled={running} onClick={() => void run()}>
          {running && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {running ? "Moving…" : failed.length ? "Retry the rest" : "Move to Cloudinary"}
        </button>
      )}
    </div>
  );
}

/** Offers to delete old Supabase copies that no library image uses any more (after the move to Cloudinary). */
function SupabaseLeftovers() {
  const [info, setInfo] = useState<{ files: number; bytes: number } | null>(null);

  useEffect(() => {
    void supabaseMediaLeftovers(false).then((r) => r.ok && r.data && setInfo(r.data));
  }, []);

  if (!info || info.files === 0) return null;
  return (
    <div className="admin-card flex flex-wrap items-center gap-3 p-3 text-sm">
      <p className="min-w-48 flex-1">
        <strong>{info.files}</strong> old Supabase file{info.files === 1 ? "" : "s"} ({formatBytes(info.bytes)}) {info.files === 1 ? "is" : "are"} no longer used by any image. They were kept as a backup after the move to Cloudinary.
      </p>
      <ConfirmButton
        className="admin-btn-secondary text-red-600"
        title="Delete the old Supabase copies?"
        description={`This permanently deletes ${info.files} files (${formatBytes(info.bytes)}) from Supabase Storage. Images on Cloudinary are not affected. This cannot be undone.`}
        confirmLabel="Delete permanently"
        typeToConfirm="DELETE"
        action={async () => {
          const r = await supabaseMediaLeftovers(true);
          return r.ok ? { ok: true, message: `${r.data?.deleted ?? 0} old files deleted` } : r;
        }}
        onDone={(r) => r.ok && setInfo({ files: 0, bytes: 0 })}
      >
        Delete old copies
      </ConfirmButton>
    </div>
  );
}
