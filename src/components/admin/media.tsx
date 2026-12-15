"use client";

/* eslint-disable @next/next/no-img-element -- admin thumbnails use plain <img> to avoid image-optimiser quota */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Check, Film, ImagePlus, Link2, Loader2, Search, UploadCloud, X } from "lucide-react";
import { createUploadTarget, finalizeCloudinaryUpload, finalizeUpload, importImageFromUrl, listMedia, type MediaAsset } from "@/lib/admin/actions/media";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES, mediaThumbUrl } from "@/lib/media";
import { cn, formatBytes } from "@/lib/utils";
import { parseVideo, VIDEO_PROVIDER_NAMES, videoUrlProblem } from "@/lib/video";
import { toast } from "@/components/admin/toast";

export function thumbUrl(asset: Pick<MediaAsset, "path">): string {
  return mediaThumbUrl(asset.path);
}

interface UploadItem {
  key: string;
  name: string;
  progress: number;
  status: "uploading" | "processing" | "done" | "error";
  error?: string;
}

function sendWithProgress(method: "PUT" | "POST", url: string, body: XMLHttpRequestBodyInit, headers: Record<string, string>, onProgress: (p: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve(xhr.responseText);
      let detail = "";
      try {
        detail = (JSON.parse(xhr.responseText) as { error?: { message?: string } }).error?.message ?? "";
      } catch {}
      reject(new Error(detail || `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(body);
  });
}

type ImageType = (typeof ACCEPTED_IMAGE_TYPES)[number];

/**
 * Uploads one file straight from the browser to storage, then records it.
 * Cloudinary when configured on the server, otherwise Supabase Storage + server-side optimisation.
 */
export async function uploadImage(file: File, opts: { folder?: string; replaceId?: string; onProgress?: (p: number) => void; onProcessing?: () => void }): Promise<MediaAsset> {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) throw new Error(`${file.name}: use JPG, PNG, WebP or AVIF`);
  if (file.size > MAX_IMAGE_BYTES) throw new Error(`${file.name}: larger than 25 MB`);
  const target = await createUploadTarget({ filename: file.name, type: file.type as ImageType, size: file.size });
  if (!target.ok || !target.data) throw new Error(target.ok ? "Upload failed" : target.error);
  const onProgress = opts.onProgress ?? (() => {});
  const folder = opts.folder ?? "general";

  let result;
  if (target.data.provider === "cloudinary") {
    const form = new FormData();
    for (const [k, v] of Object.entries(target.data.fields)) form.append(k, v);
    form.append("file", file);
    const response = JSON.parse(await sendWithProgress("POST", target.data.url, form, {}, onProgress)) as { public_id: string; version: number; signature: string };
    opts.onProcessing?.();
    result = await finalizeCloudinaryUpload({ publicId: response.public_id, version: response.version, signature: response.signature, filename: file.name, folder, replaceId: opts.replaceId });
  } else {
    await sendWithProgress("PUT", target.data.url, file, { "Content-Type": file.type, "x-upsert": "false" }, onProgress);
    opts.onProcessing?.();
    result = await finalizeUpload({ originalPath: target.data.path, filename: file.name, type: file.type as ImageType, folder, replaceId: opts.replaceId });
  }
  if (!result.ok || !result.data) throw new Error(result.ok ? "Processing failed" : result.error);
  return result.data;
}

/** Adds an image by its web address: the image is copied to Cloudinary on the server, nothing is uploaded from this computer. */
export function UrlImporter({ folder = "general", replaceId, onAdded }: { folder?: string; replaceId?: string; onAdded?: (asset: MediaAsset) => void }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const value = url.trim();
    if (!value || busy) return;
    setBusy(true);
    const result = await importImageFromUrl({ url: value, folder, replaceId });
    setBusy(false);
    if (!result.ok || !result.data) {
      toast.error(result.ok ? "Could not add that image" : result.error);
      return;
    }
    toast.success(result.message ?? "Image added");
    setUrl("");
    onAdded?.(result.data);
  };

  // Not a <form>: this is rendered inside editor forms (nested forms are invalid HTML).
  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <Link2 className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-admin-muted" aria-hidden />
        <input
          type="url"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            void submit();
          }}
          placeholder="https://… paste an image address"
          aria-label="Image address (URL)"
          className="admin-input pl-8"
          disabled={busy}
        />
      </div>
      <button type="button" className="admin-btn-secondary shrink-0" onClick={() => void submit()} disabled={busy || !url.trim()}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {replaceId ? "Replace from URL" : "Add from URL"}
      </button>
    </div>
  );
}

/** Drag-and-drop multi-file uploader with per-file progress. */
export function MediaUploader({ folder = "general", onUploaded, compact }: { folder?: string; onUploaded?: (asset: MediaAsset) => void; compact?: boolean }) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const update = (key: string, patch: Partial<UploadItem>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      const queued = list.map((f) => ({ key: `${f.name}-${f.size}-${Math.random()}`, name: f.name, progress: 0, status: "uploading" as const }));
      setItems((prev) => [...queued, ...prev].slice(0, 30));
      // Upload sequentially to stay within serverless and storage limits.
      for (let i = 0; i < list.length; i++) {
        const file = list[i]!;
        const key = queued[i]!.key;
        try {
          const asset = await uploadImage(file, { folder, onProgress: (p) => update(key, { progress: p }), onProcessing: () => update(key, { status: "processing", progress: 100 }) });
          update(key, { status: "done" });
          onUploaded?.(asset);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Upload failed";
          update(key, { status: "error", error: message });
          toast.error(message);
        }
      }
    },
    [folder, onUploaded],
  );

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length) void handleFiles(e.dataTransfer.files);
        }}
        className={cn("flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-admin-border text-center transition-colors", compact ? "p-4" : "p-8", dragging && "border-admin-brand bg-admin-brand/[0.06]")}
      >
        <UploadCloud className="h-7 w-7 text-admin-muted" aria-hidden />
        <p className="mt-2 text-sm font-medium">Drag photographs here</p>
        <p className="text-xs text-admin-muted">JPG, PNG, WebP or AVIF · up to 25 MB each · or paste an image address below</p>
        <button type="button" className="admin-btn-secondary mt-3" onClick={() => inputRef.current?.click()}>
          <ImagePlus className="h-4 w-4" aria-hidden /> Choose files
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          className="sr-only"
          aria-label="Choose images to upload"
          onChange={(e) => {
            if (e.target.files?.length) void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      <div className="mt-3">
        <UrlImporter folder={folder} onAdded={onUploaded} />
      </div>
      {items.length > 0 && (
        <ul className="mt-3 space-y-1.5" aria-live="polite">
          {items.map((i) => (
            <li key={i.key} className="flex items-center gap-3 text-sm">
              <span className="w-40 truncate sm:w-64">{i.name}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-admin-hover" role="progressbar" aria-valuenow={i.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Upload progress for ${i.name}`}>
                <div className={cn("h-full transition-all", i.status === "error" ? "bg-red-500" : "bg-admin-brand")} style={{ width: `${i.progress}%` }} />
              </div>
              <span className="w-24 text-right text-xs text-admin-muted">
                {i.status === "uploading" && `${i.progress}%`}
                {i.status === "processing" && "Optimising…"}
                {i.status === "done" && "Done"}
                {i.status === "error" && <span className="text-red-600">Failed</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Dialog to choose image(s) from the library, with search and inline upload. */
export function MediaPicker({
  open,
  onClose,
  onSelect,
  multiple,
  folder = "general",
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (assets: MediaAsset[]) => void;
  multiple?: boolean;
  folder?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<MediaAsset[]>([]);

  const load = useCallback(async (query: string) => {
    setLoading(true);
    const r = await listMedia({ q: query || undefined });
    setLoading(false);
    if (r.ok && r.data) setItems(r.data.items);
    else if (!r.ok) toast.error(r.error);
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      setSelected([]);
      void load("");
    }
    if (!open && d.open) d.close();
  }, [open, load]);

  const toggle = (asset: MediaAsset) => {
    if (!multiple) {
      onSelect([asset]);
      onClose();
      return;
    }
    setSelected((s) => (s.some((x) => x.id === asset.id) ? s.filter((x) => x.id !== asset.id) : [...s, asset]));
  };

  return (
    <dialog ref={ref} onClose={onClose} aria-label="Choose an image" className="m-auto h-[min(48rem,calc(100dvh-2rem))] w-[min(64rem,calc(100vw-2rem))] max-w-none rounded-lg border border-admin-border bg-admin-panel p-0 text-admin-text shadow-xl backdrop:bg-black/50">
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b border-admin-border px-4 py-3">
          <h2 className="font-semibold">Media library</h2>
          {/* Not a <form>: the picker is rendered inside editor forms, and nested forms are invalid HTML
              (they break hydration, and Enter here would submit the surrounding editor). */}
          <div role="search" className="relative ml-auto w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-admin-muted" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                void load(q);
              }}
              type="search"
              placeholder="Search filename or alt text"
              aria-label="Search media"
              className="admin-input pl-8"
            />
          </div>
          <button type="button" className="admin-btn-ghost px-2" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <MediaUploader compact folder={folder} onUploaded={(a) => setItems((list) => [a, ...list])} />
          {loading ? (
            <div className="grid place-items-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-admin-muted" aria-label="Loading" />
            </div>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-sm text-admin-muted">No images found.</p>
          ) : (
            <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {items.map((asset) => {
                const isSelected = selected.some((s) => s.id === asset.id);
                return (
                  <li key={asset.id}>
                    <button
                      type="button"
                      onClick={() => toggle(asset)}
                      aria-pressed={multiple ? isSelected : undefined}
                      className={cn("group relative block w-full overflow-hidden rounded-md border-2 text-left", isSelected ? "border-admin-brand" : "border-transparent hover:border-admin-border")}
                    >
                      <img src={thumbUrl(asset)} alt={asset.alt_text} loading="lazy" className="aspect-square w-full bg-admin-hover object-cover" />
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 grid h-5 w-5 place-items-center rounded-full bg-admin-brand text-admin-panel">
                          <Check className="h-3 w-3" aria-hidden />
                        </span>
                      )}
                      <span className="block truncate px-1 py-1 text-xs">{asset.filename}</span>
                      {!asset.alt_text && <span className="block px-1 pb-1 text-[0.65rem] text-amber-600">Missing alt text</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {multiple && (
          <div className="flex items-center justify-between border-t border-admin-border px-4 py-3">
            <span className="text-sm text-admin-muted">{selected.length} selected</span>
            <button
              type="button"
              className="admin-btn-primary"
              disabled={selected.length === 0}
              onClick={() => {
                onSelect(selected);
                onClose();
              }}
            >
              Add selected
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}

/** Single-image field: preview, choose, replace, remove. Stores the media id. */
export function ImageField({
  label,
  value,
  onChange,
  help,
  folder,
  aspect = "aspect-[4/3]",
}: {
  label: string;
  value: { id: string; path: string; alt_text?: string } | null;
  onChange: (asset: MediaAsset | null) => void;
  help?: string;
  folder?: string;
  aspect?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p className="admin-label">{label}</p>
      <div className="flex items-start gap-3">
        <div className={cn("w-32 shrink-0 overflow-hidden rounded-md border border-admin-border bg-admin-hover", aspect)}>
          {value ? <img src={thumbUrl(value)} alt={value.alt_text ?? ""} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-xs text-admin-muted">No image</div>}
        </div>
        <div className="flex flex-col gap-1.5">
          <button type="button" className="admin-btn-secondary" onClick={() => setOpen(true)}>
            {value ? "Change" : "Choose image"}
          </button>
          {value && (
            <button type="button" className="admin-btn-ghost text-red-600" onClick={() => onChange(null)}>
              Remove
            </button>
          )}
        </div>
      </div>
      {help && <p className="admin-help">{help}</p>}
      <MediaPicker open={open} onClose={() => setOpen(false)} onSelect={(a) => onChange(a[0] ?? null)} folder={folder} />
    </div>
  );
}

/**
 * A video link (videos are never uploaded to this site): YouTube, Vimeo, social media, Google
 * Drive, Cloudinary or a direct video file link. `backgroundOnly`: needs a video file (homepage hero).
 */
export function VideoField({ label, value, onChange, help, error, backgroundOnly = false }: { label: string; value: string; onChange: (url: string) => void; help?: string; error?: string; backgroundOnly?: boolean }) {
  const fieldId = useId();
  const source = parseVideo(value);
  const problem =
    error ??
    (backgroundOnly && source && source.kind !== "file"
      ? `${VIDEO_PROVIDER_NAMES[source.provider]} videos cannot play silently in the background. Use a direct video file link (Cloudinary or .mp4).`
      : videoUrlProblem(value));

  return (
    <div>
      <label htmlFor={fieldId} className="admin-label">
        {label}
      </label>
      <div className="flex flex-wrap items-start gap-3">
        <div className="relative aspect-video w-40 shrink-0 overflow-hidden rounded-md border border-admin-border bg-admin-hover">
          {source?.poster ? (
            <img src={source.poster} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center text-xs text-admin-muted">
              <Film className="h-5 w-5" aria-hidden />
            </div>
          )}
          {source && <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">{VIDEO_PROVIDER_NAMES[source.provider]}</span>}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input
            id={fieldId}
            type="url"
            inputMode="url"
            className="admin-input"
            value={value}
            onChange={(e) => onChange(e.target.value.trim())}
            placeholder={backgroundOnly ? "https://res.cloudinary.com/…/video/upload/….mp4" : "https://www.youtube.com/watch?v=…"}
            aria-invalid={problem ? true : undefined}
            aria-describedby={`${fieldId}-help`}
          />
          {value && (
            <div className="flex flex-wrap items-center gap-2">
              {source && (
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="admin-btn-ghost h-8">
                  Open link
                </a>
              )}
              <button type="button" className="admin-btn-ghost h-8 text-red-600" onClick={() => onChange("")}>
                Remove
              </button>
            </div>
          )}
          {problem && <p className="text-xs text-red-600">{problem}</p>}
          <p id={`${fieldId}-help`} className="admin-help">
            {help ??
              (backgroundOnly
                ? "A direct video file link (Cloudinary or .mp4/.webm). Keep it short (10–30 seconds) and small so it loads quickly."
                : "YouTube (also Shorts), Vimeo, Facebook, Instagram, TikTok, Dailymotion or Google Drive (shared with “Anyone with the link”), a Cloudinary video or a direct .mp4 link.")}
          </p>
        </div>
      </div>
    </div>
  );
}

export { formatBytes };
