"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { audit, dbError, refreshPublic, runAction, UserError, type ActionResult } from "@/lib/admin/core";
import type { StaffSession } from "@/lib/auth/session";
import { TAGS } from "@/lib/cache-tags";
import { ACCEPTED_IMAGE_TYPES, cloudinaryTransform, MAX_IMAGE_BYTES, mediaUrl, ORIGINALS_BUCKET, PUBLIC_MEDIA_BUCKET } from "@/lib/media";
import {
  CLOUDINARY_FOLDER,
  CLOUDINARY_REF_PREFIX,
  cloudinaryConfig,
  cloudinaryProblem,
  destroyResource,
  getResource,
  signedUploadFields,
  uploadFromUrl,
  verifyUploadSignature,
  type CloudinaryResource,
} from "@/lib/server/cloudinary";
import { processImage } from "@/lib/server/images";
import { createServiceClient } from "@/lib/supabase/server";
import { safeFilename } from "@/lib/validation/inquiry";
import { renderMarkdown } from "@/lib/markdown";

export interface MediaAsset {
  id: string;
  path: string;
  filename: string;
  title: string;
  alt_text: string;
  mime_type: string;
  width: number | null;
  height: number | null;
  size_bytes: number;
  original_size_bytes: number | null;
  folder: string;
  focal_x: number;
  focal_y: number;
  created_at: string;
  deleted_at: string | null;
}

const MEDIA_COLUMNS = "id, path, filename, title, alt_text, mime_type, width, height, size_bytes, original_size_bytes, folder, focal_x, focal_y, created_at, deleted_at";

const targetSchema = z.object({
  filename: z.string().min(1).max(200),
  type: z.enum(ACCEPTED_IMAGE_TYPES, { errorMap: () => ({ message: "Use JPG, PNG, WebP or AVIF images" }) }),
  size: z.number().int().positive().max(MAX_IMAGE_BYTES, "Images must be 25 MB or smaller"),
});

export type UploadTarget =
  | { provider: "supabase"; path: string; url: string }
  | { provider: "cloudinary"; url: string; fields: Record<string, string> };

/**
 * Step 1: where the browser should send the ORIGINAL file.
 * Cloudinary (when configured): signed fields for a direct upload to Cloudinary.
 * Otherwise: a short-lived signed URL for the private Supabase originals bucket.
 */
export async function createUploadTarget(input: z.input<typeof targetSchema>): Promise<ActionResult<UploadTarget>> {
  return runAction<UploadTarget>("media.write", async () => {
    const file = targetSchema.parse(input);
    const cloud = cloudinaryConfig();
    if (cloud) return { ok: true, data: { provider: "cloudinary", ...signedUploadFields(cloud) } };
    const ext = file.type.split("/")[1]!.replace("jpeg", "jpg");
    const path = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;
    const { data, error } = await createServiceClient().storage.from(ORIGINALS_BUCKET).createSignedUploadUrl(path);
    if (error || !data) throw new UserError("Could not prepare the upload. Check the storage configuration.");
    return { ok: true, data: { provider: "supabase", path, url: data.signedUrl } };
  });
}

interface StoredFile {
  path: string;
  original_path: string | null;
  mime_type: string;
  original_mime_type: string;
  width: number;
  height: number;
  size_bytes: number;
  original_size_bytes: number;
  variants: { width: number; path: string }[];
}

/** Deletes the stored files of a media row, wherever they live. */
async function removeStoredFiles(row: { path: string; original_path: string | null; variants: unknown }) {
  if (row.original_path?.startsWith(CLOUDINARY_REF_PREFIX)) {
    const cloud = cloudinaryConfig();
    if (cloud) await destroyResource(cloud, row.original_path.slice(CLOUDINARY_REF_PREFIX.length));
    return;
  }
  const service = createServiceClient();
  const variants = ((row.variants as { path: string }[]) ?? []).map((v) => v.path);
  await service.storage.from(PUBLIC_MEDIA_BUCKET).remove([row.path, ...variants]);
  if (row.original_path) await service.storage.from(ORIGINALS_BUCKET).remove([row.original_path]);
}

/** Creates (or replaces) the media row for a stored file. */
async function saveMediaRecord(
  session: StaffSession,
  record: StoredFile,
  meta: { filename: string; folder: string; alt: string; replaceId?: string; source?: string },
): Promise<ActionResult<MediaAsset>> {
  if (meta.replaceId) {
    // Replacement keeps the same media id, so every product/page using it updates automatically.
    const { data: old } = await session.db.from("media_assets").select("path, original_path, variants").eq("id", meta.replaceId).single();
    const { data: row, error } = await session.db.from("media_assets").update({ ...record, filename: safeFilename(meta.filename) }).eq("id", meta.replaceId).select(MEDIA_COLUMNS).single();
    if (error || !row) dbError(error, "Replacing image");
    if (old) await removeStoredFiles(old as { path: string; original_path: string | null; variants: unknown });
    await audit(session, "media.replace", "media", meta.replaceId, { filename: meta.filename, ...(meta.source && { source: meta.source }) });
    refreshPublic([TAGS.media, TAGS.products, TAGS.categories, TAGS.pages, TAGS.homepage, TAGS.settings], ["/"]);
    return { ok: true, message: "Image replaced", data: row as MediaAsset };
  }

  const { data: row, error } = await session.db
    .from("media_assets")
    .insert({ ...record, filename: safeFilename(meta.filename), title: meta.filename.replace(/\.\w+$/, ""), alt_text: meta.alt, folder: meta.folder, created_by: session.user.id })
    .select(MEDIA_COLUMNS)
    .single();
  if (error || !row) dbError(error, "Saving image");
  await audit(session, "media.upload", "media", row.id as string, { filename: meta.filename, folder: meta.folder, ...(meta.source && { source: meta.source }) });
  return { ok: true, message: `${meta.filename} added`, data: row as MediaAsset };
}

const CLOUDINARY_MIME: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif" };

/** Checks a Cloudinary image against the library rules and maps it to a media row; removes it if it fails. */
async function cloudinaryRecord(cloud: NonNullable<ReturnType<typeof cloudinaryConfig>>, resource: CloudinaryResource): Promise<StoredFile> {
  const mime = CLOUDINARY_MIME[resource.format?.toLowerCase()];
  const problem = !mime
    ? "Use JPG, PNG, WebP or AVIF images."
    : resource.bytes > MAX_IMAGE_BYTES
      ? "Images must be 25 MB or smaller."
      : !resource.width || !resource.height
        ? "That file is not a readable image."
        : null;
  if (problem) {
    await destroyResource(cloud, resource.public_id);
    throw new UserError(problem);
  }
  return {
    path: resource.secure_url,
    original_path: `${CLOUDINARY_REF_PREFIX}${resource.public_id}`,
    mime_type: mime!,
    original_mime_type: mime!,
    width: resource.width,
    height: resource.height,
    size_bytes: resource.bytes,
    original_size_bytes: resource.bytes,
    variants: [],
  };
}

const cloudinaryFinalizeSchema = z.object({
  publicId: z.string().min(1).max(300).regex(/^[\w/.-]+$/),
  version: z.coerce.number().int().positive(),
  signature: z.string().regex(/^[0-9a-f]{40}$/),
  filename: z.string().min(1).max(200),
  folder: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,40}$/).default("general"),
  alt: z.string().trim().max(300).default(""),
  replaceId: z.string().uuid().optional(),
});

/** Step 2 (Cloudinary): verify the browser's upload really came from Cloudinary, then record it. */
export async function finalizeCloudinaryUpload(input: z.input<typeof cloudinaryFinalizeSchema>): Promise<ActionResult<MediaAsset>> {
  return runAction("media.write", async (session) => {
    const data = cloudinaryFinalizeSchema.parse(input);
    const cloud = cloudinaryConfig();
    if (!cloud) throw new UserError(cloudinaryProblem());
    if (!verifyUploadSignature(data.publicId, data.version, data.signature, cloud.apiSecret) || !data.publicId.startsWith(`${CLOUDINARY_FOLDER}/`)) {
      throw new UserError("The upload could not be verified. Please try again.");
    }
    let resource: CloudinaryResource;
    try {
      resource = await getResource(cloud, data.publicId);
    } catch {
      throw new UserError("The upload could not be found on Cloudinary. Please try again.");
    }
    const record = await cloudinaryRecord(cloud, resource);
    return saveMediaRecord(session, record, { filename: data.filename, folder: data.folder, alt: data.alt, replaceId: data.replaceId });
  });
}

const urlImportSchema = z.object({
  url: z
    .string()
    .trim()
    .max(2000)
    .url("Enter a full image address starting with https://")
    .refine((u) => /^https?:$/.test(new URL(u).protocol), "Only http and https links can be imported"),
  folder: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,40}$/).default("general"),
  alt: z.string().trim().max(300).default(""),
  replaceId: z.string().uuid().optional(),
});

function filenameFromUrl(url: string, format: string): string {
  const last = decodeURIComponent(new URL(url).pathname.split("/").filter(Boolean).pop() ?? "");
  const stem = last.replace(/\.\w{2,5}$/, "").slice(0, 80) || "image";
  return `${stem}.${format === "jpeg" ? "jpg" : format}`;
}

/** Adds an image from a web address: Cloudinary downloads it directly, nothing is uploaded from this computer. */
export async function importImageFromUrl(input: z.input<typeof urlImportSchema>): Promise<ActionResult<MediaAsset>> {
  return runAction("media.write", async (session) => {
    const data = urlImportSchema.parse(input);
    const cloud = cloudinaryConfig();
    if (!cloud) throw new UserError(`Adding images from a URL needs Cloudinary. ${cloudinaryProblem()}`);
    let resource: CloudinaryResource;
    try {
      resource = await uploadFromUrl(cloud, data.url);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "";
      throw new UserError(`Could not add that image${reason ? `: ${reason}` : ""}. Check that the link opens the image itself (JPG, PNG, WebP or AVIF).`);
    }
    const record = await cloudinaryRecord(cloud, resource);
    return saveMediaRecord(session, record, {
      filename: filenameFromUrl(data.url, resource.format),
      folder: data.folder,
      alt: data.alt,
      replaceId: data.replaceId,
      source: data.url,
    });
  });
}

const finalizeSchema = z.object({
  originalPath: z.string().regex(/^\d{4}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/),
  filename: z.string().min(1).max(200),
  type: z.enum(ACCEPTED_IMAGE_TYPES),
  folder: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,40}$/).default("general"),
  alt: z.string().trim().max(300).default(""),
  replaceId: z.string().uuid().optional(),
});

/** Step 2: validate the uploaded original, create the optimised display copy, record it. */
export async function finalizeUpload(input: z.input<typeof finalizeSchema>): Promise<ActionResult<MediaAsset>> {
  return runAction("media.write", async (session) => {
    const data = finalizeSchema.parse(input);
    const service = createServiceClient();
    const download = await service.storage.from(ORIGINALS_BUCKET).download(data.originalPath);
    if (download.error || !download.data) throw new UserError("The upload could not be found. Please try again.");
    const original = Buffer.from(await download.data.arrayBuffer());
    if (original.length > MAX_IMAGE_BYTES) throw new UserError("Images must be 25 MB or smaller.");

    let processed;
    try {
      processed = await processImage(original, data.type);
    } catch {
      await service.storage.from(ORIGINALS_BUCKET).remove([data.originalPath]);
      throw new UserError(`${data.filename} is not a valid image file.`);
    }

    const base = data.originalPath.replace(/\.\w+$/, "");
    const displayPath = `${base}.webp`;
    const thumbPath = `${base}-thumb.webp`;
    const uploads = await Promise.all([
      service.storage.from(PUBLIC_MEDIA_BUCKET).upload(displayPath, processed.display, { contentType: "image/webp", cacheControl: "31536000", upsert: false }),
      service.storage.from(PUBLIC_MEDIA_BUCKET).upload(thumbPath, processed.thumb, { contentType: "image/webp", cacheControl: "31536000", upsert: false }),
    ]);
    if (uploads.some((u) => u.error)) throw new UserError("Could not store the optimised image.");

    const record: StoredFile = {
      path: displayPath,
      original_path: data.originalPath,
      mime_type: "image/webp",
      original_mime_type: data.type,
      width: processed.width,
      height: processed.height,
      size_bytes: processed.display.length,
      original_size_bytes: original.length,
      variants: [{ width: 480, path: thumbPath }],
    };
    return saveMediaRecord(session, record, { filename: data.filename, folder: data.folder, alt: data.alt, replaceId: data.replaceId });
  });
}

const updateSchema = z.object({
  id: z.string().uuid(),
  filename: z.string().trim().min(1).max(200),
  title: z.string().trim().max(200),
  alt_text: z.string().trim().max(300),
  folder: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,40}$/, "Folder: lowercase letters, numbers and dashes"),
  focal_x: z.coerce.number().min(0).max(1),
  focal_y: z.coerce.number().min(0).max(1),
});

export async function updateMedia(input: z.input<typeof updateSchema>): Promise<ActionResult> {
  return runAction("media.write", async (session) => {
    const data = updateSchema.parse(input);
    const { error } = await session.db.from("media_assets").update({ ...data, filename: safeFilename(data.filename) }).eq("id", data.id);
    if (error) dbError(error, "Updating image");
    await audit(session, "media.update", "media", data.id, { fields: ["filename", "title", "alt_text", "folder", "focal"] });
    refreshPublic([TAGS.media, TAGS.products, TAGS.categories, TAGS.pages, TAGS.homepage]);
    return { ok: true, message: "Image details saved" };
  });
}

export async function updateMediaAlt(mediaId: string, alt: string): Promise<ActionResult> {
  return runAction("media.write", async (session) => {
    const { error } = await session.db.from("media_assets").update({ alt_text: z.string().trim().max(300).parse(alt) }).eq("id", z.string().uuid().parse(mediaId));
    if (error) dbError(error, "Saving alt text");
    refreshPublic([TAGS.media, TAGS.products]);
    return { ok: true, message: "Alt text saved" };
  });
}

export async function getMediaUsage(id: string): Promise<ActionResult<{ resource_type: string; resource_id: string | null; label: string; is_public: boolean }[]>> {
  return runAction("media.read", async (session) => {
    const { data, error } = await session.db.rpc("media_usage", { p_media_id: z.string().uuid().parse(id) });
    if (error) dbError(error, "Checking usage");
    return { ok: true, data: data ?? [] };
  });
}

/** Moves an image to the trash. Blocked while it is used anywhere. */
export async function trashMedia(id: string): Promise<ActionResult> {
  return runAction("media.delete", async (session) => {
    const mediaId = z.string().uuid().parse(id);
    const { data: usage } = await session.db.rpc("media_usage", { p_media_id: mediaId });
    const uses = (usage ?? []) as { label: string; resource_type: string }[];
    if (uses.length > 0) {
      throw new UserError(`This image is in use (${uses.slice(0, 3).map((u) => `${u.resource_type}: ${u.label}`).join(", ")}${uses.length > 3 ? "…" : ""}). Remove it from those items first.`);
    }
    const { error } = await session.db.from("media_assets").update({ deleted_at: new Date().toISOString() }).eq("id", mediaId);
    if (error) dbError(error, "Deleting image");
    await audit(session, "media.trash", "media", mediaId);
    return { ok: true, message: "Image moved to trash" };
  });
}

export async function restoreMedia(id: string): Promise<ActionResult> {
  return runAction("media.delete", async (session) => {
    const { error } = await session.db.from("media_assets").update({ deleted_at: null }).eq("id", z.string().uuid().parse(id));
    if (error) dbError(error, "Restoring image");
    await audit(session, "media.restore", "media", id);
    return { ok: true, message: "Image restored" };
  });
}

/** Permanently removes a trashed image and its files. */
export async function purgeMedia(id: string): Promise<ActionResult> {
  return runAction("media.delete", async (session) => {
    const mediaId = z.string().uuid().parse(id);
    const { data: row } = await session.db.from("media_assets").select("path, original_path, variants, deleted_at").eq("id", mediaId).single();
    if (!row?.deleted_at) throw new UserError("Only images in the trash can be deleted permanently.");
    await removeStoredFiles(row as { path: string; original_path: string | null; variants: unknown });
    const { error } = await session.db.from("media_assets").delete().eq("id", mediaId);
    if (error) dbError(error, "Deleting image");
    await audit(session, "media.purge", "media", mediaId);
    return { ok: true, message: "Image permanently deleted" };
  });
}

export async function listMedia(params: { q?: string; folder?: string; page?: number }): Promise<ActionResult<{ items: MediaAsset[]; total: number }>> {
  return runAction("media.read", async (session) => {
    const page = Math.max(1, params.page ?? 1);
    let query = session.db.from("media_assets").select(MEDIA_COLUMNS, { count: "exact" }).is("deleted_at", null).order("created_at", { ascending: false }).range((page - 1) * 40, page * 40 - 1);
    if (params.q) {
      const q = params.q.replace(/[%,()]/g, " ").trim();
      query = query.or(`filename.ilike.%${q}%,alt_text.ilike.%${q}%,title.ilike.%${q}%`);
    }
    if (params.folder) query = query.eq("folder", params.folder);
    const { data, count, error } = await query;
    if (error) dbError(error, "Loading media");
    return { ok: true, data: { items: (data ?? []) as MediaAsset[], total: count ?? 0 } };
  });
}

export async function getOriginalUrl(id: string): Promise<ActionResult<string>> {
  return runAction("media.read", async (session) => {
    const { data: row } = await session.db.from("media_assets").select("path, original_path").eq("id", z.string().uuid().parse(id)).single();
    if (!row?.original_path) throw new UserError("No original file is stored for this image.");
    // Cloudinary keeps the original; fl_attachment makes the browser download it.
    if ((row.original_path as string).startsWith(CLOUDINARY_REF_PREFIX)) return { ok: true, data: cloudinaryTransform(row.path as string, "fl_attachment") };
    const { data, error } = await session.db.storage.from(ORIGINALS_BUCKET).createSignedUrl(row.original_path as string, 300, { download: true });
    if (error || !data) throw new UserError("Could not create a download link.");
    return { ok: true, data: data.signedUrl };
  });
}

/** Library images (trashed included) whose files still live in Supabase Storage. Bundled "/..." files are left alone. */
function supabaseStoredMedia(db: StaffSession["db"]) {
  return db.from("media_assets").select("id, path, original_path, filename", { count: "exact" }).not("path", "like", "https://%").not("path", "like", "/%");
}

export async function countMediaToMigrate(): Promise<ActionResult<{ remaining: number; configured: boolean }>> {
  return runAction("media.write", async (session) => {
    const { count, error } = await supabaseStoredMedia(session.db).limit(1);
    if (error) dbError(error, "Counting images");
    return { ok: true, data: { remaining: count ?? 0, configured: Boolean(cloudinaryConfig()) } };
  });
}

/**
 * Moves a small batch of Supabase-stored images to Cloudinary. Call repeatedly until nothing is left.
 * Cloudinary fetches each untouched original through a short-lived signed link; the media id stays
 * the same, so every product and page keeps its images. The old Supabase files are kept as a backup.
 */
export async function migrateMediaBatch(skip: string[] = []): Promise<ActionResult<{ moved: number; failed: { id: string; filename: string; error: string }[]; remaining: number }>> {
  return runAction("media.write", async (session) => {
    const cloud = cloudinaryConfig();
    if (!cloud) throw new UserError(cloudinaryProblem());
    const skipIds = z.array(z.string().uuid()).max(500).parse(skip);
    let query = supabaseStoredMedia(session.db).order("created_at", { ascending: true }).limit(3);
    if (skipIds.length) query = query.not("id", "in", `(${skipIds.join(",")})`);
    const { data: rows, error } = await query;
    if (error) dbError(error, "Loading images");

    const service = createServiceClient();
    const failed: { id: string; filename: string; error: string }[] = [];
    let moved = 0;

    await Promise.all(
      (rows ?? []).map(async (row) => {
        const { id, path, original_path: originalPath, filename } = row as { id: string; path: string; original_path: string | null; filename: string };
        try {
          let source = mediaUrl(path);
          if (originalPath) {
            const { data: signed } = await service.storage.from(ORIGINALS_BUCKET).createSignedUrl(originalPath, 600);
            if (signed?.signedUrl) source = signed.signedUrl;
          }
          const resource = await uploadFromUrl(cloud, source);
          const record = await cloudinaryRecord(cloud, resource);
          const { error: updateError } = await session.db.from("media_assets").update(record).eq("id", id);
          if (updateError) {
            await destroyResource(cloud, resource.public_id);
            throw new Error(updateError.message);
          }
          await audit(session, "media.migrate", "media", id, { filename, from: path, to: record.path });
          moved++;
        } catch (e) {
          failed.push({ id, filename, error: e instanceof Error ? e.message : "Unknown error" });
        }
      }),
    );

    if (moved) refreshPublic([TAGS.media, TAGS.products, TAGS.categories, TAGS.pages, TAGS.homepage, TAGS.settings], ["/"]);
    const { count } = await supabaseStoredMedia(session.db).limit(1);
    return { ok: true, data: { moved, failed, remaining: count ?? 0 } };
  });
}

type StorageClient = ReturnType<typeof createServiceClient>;

async function listAllFiles(service: StorageClient, bucket: string, prefix = ""): Promise<{ path: string; size: number }[]> {
  const files: { path: string; size: number }[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await service.storage.from(bucket).list(prefix, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new UserError(`Could not list the ${bucket} storage: ${error.message}`);
    for (const entry of data ?? []) {
      const full = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id === null) files.push(...(await listAllFiles(service, bucket, full)));
      else if (entry.name !== ".emptyFolderPlaceholder") files.push({ path: full, size: Number((entry.metadata as { size?: number } | null)?.size ?? 0) });
    }
    if (!data || data.length < 1000) break;
  }
  return files;
}

/**
 * Old Supabase copies of images that now live elsewhere (Cloudinary): files in the media buckets that
 * no library image (trashed ones included) refers to. With `remove`, they are deleted permanently.
 */
export async function supabaseMediaLeftovers(remove = false): Promise<ActionResult<{ files: number; bytes: number; deleted: number; stillUsed: number }>> {
  return runAction("media.delete", async (session) => {
    const service = createServiceClient();
    const { data: rows, error } = await service.from("media_assets").select("path, original_path, variants");
    if (error) dbError(error, "Loading images");
    const used = new Set<string>();
    for (const r of rows ?? []) {
      used.add(r.path as string);
      if (r.original_path) used.add(r.original_path as string);
      for (const v of (r.variants as { path: string }[] | null) ?? []) used.add(v.path);
    }

    const buckets = [PUBLIC_MEDIA_BUCKET, ORIGINALS_BUCKET] as const;
    const leftovers: Record<string, string[]> = {};
    let files = 0;
    let bytes = 0;
    let stillUsed = 0;
    for (const bucket of buckets) {
      const all = await listAllFiles(service, bucket);
      leftovers[bucket] = [];
      for (const f of all) {
        if (used.has(f.path)) {
          stillUsed++;
          continue;
        }
        leftovers[bucket]!.push(f.path);
        files++;
        bytes += f.size;
      }
    }

    let deleted = 0;
    if (remove) {
      for (const bucket of buckets) {
        const list = leftovers[bucket]!;
        for (let i = 0; i < list.length; i += 100) {
          const chunk = list.slice(i, i + 100);
          const { error: removeError } = await service.storage.from(bucket).remove(chunk);
          if (removeError) throw new UserError(`Deleted ${deleted} files, then failed: ${removeError.message}`);
          deleted += chunk.length;
        }
      }
      await audit(session, "media.purge_leftovers", "media", null, { deleted, bytes });
    }
    return { ok: true, data: { files, bytes, deleted, stillUsed } };
  });
}

/** Server-rendered Markdown preview for the editor (same sanitiser as the public site). */
export async function previewMarkdown(markdown: string): Promise<string> {
  return renderMarkdown(markdown.slice(0, 50000));
}
