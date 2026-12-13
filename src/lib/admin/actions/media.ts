"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { audit, dbError, refreshPublic, runAction, UserError, type ActionResult } from "@/lib/admin/core";
import { TAGS } from "@/lib/cache-tags";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES, ORIGINALS_BUCKET, PUBLIC_MEDIA_BUCKET } from "@/lib/media";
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

/** Step 1: a short-lived signed URL so the browser uploads the ORIGINAL straight to private storage. */
export async function createUploadTarget(input: z.input<typeof targetSchema>): Promise<ActionResult<{ path: string; url: string }>> {
  return runAction("media.write", async () => {
    const file = targetSchema.parse(input);
    const ext = file.type.split("/")[1]!.replace("jpeg", "jpg");
    const path = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;
    const { data, error } = await createServiceClient().storage.from(ORIGINALS_BUCKET).createSignedUploadUrl(path);
    if (error || !data) throw new UserError("Could not prepare the upload. Check the storage configuration.");
    return { ok: true, data: { path, url: data.signedUrl } };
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

    const record = {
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

    if (data.replaceId) {
      // Replacement keeps the same media id, so every product/page using it updates automatically.
      const { data: old } = await session.db.from("media_assets").select("path, original_path, variants").eq("id", data.replaceId).single();
      const { data: row, error } = await session.db.from("media_assets").update({ ...record, filename: safeFilename(data.filename) }).eq("id", data.replaceId).select(MEDIA_COLUMNS).single();
      if (error || !row) dbError(error, "Replacing image");
      if (old) {
        const oldVariants = ((old.variants as { path: string }[]) ?? []).map((v) => v.path);
        await service.storage.from(PUBLIC_MEDIA_BUCKET).remove([old.path as string, ...oldVariants]);
        if (old.original_path) await service.storage.from(ORIGINALS_BUCKET).remove([old.original_path as string]);
      }
      await audit(session, "media.replace", "media", data.replaceId, { filename: data.filename });
      refreshPublic([TAGS.media, TAGS.products, TAGS.categories, TAGS.pages, TAGS.homepage, TAGS.settings], ["/"]);
      return { ok: true, message: "Image replaced", data: row as MediaAsset };
    }

    const { data: row, error } = await session.db
      .from("media_assets")
      .insert({ ...record, filename: safeFilename(data.filename), title: data.filename.replace(/\.\w+$/, ""), alt_text: data.alt, folder: data.folder, created_by: session.user.id })
      .select(MEDIA_COLUMNS)
      .single();
    if (error || !row) dbError(error, "Saving image");
    await audit(session, "media.upload", "media", row.id as string, { filename: data.filename, folder: data.folder });
    return { ok: true, message: `${data.filename} uploaded`, data: row as MediaAsset };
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
    const service = createServiceClient();
    const variants = ((row.variants as { path: string }[]) ?? []).map((v) => v.path);
    await service.storage.from(PUBLIC_MEDIA_BUCKET).remove([row.path as string, ...variants]);
    if (row.original_path) await service.storage.from(ORIGINALS_BUCKET).remove([row.original_path as string]);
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
    const { data: row } = await session.db.from("media_assets").select("original_path").eq("id", z.string().uuid().parse(id)).single();
    if (!row?.original_path) throw new UserError("No original file is stored for this image.");
    const { data, error } = await session.db.storage.from(ORIGINALS_BUCKET).createSignedUrl(row.original_path as string, 300, { download: true });
    if (error || !data) throw new UserError("Could not create a download link.");
    return { ok: true, data: data.signedUrl };
  });
}

/** Server-rendered Markdown preview for the editor (same sanitiser as the public site). */
export async function previewMarkdown(markdown: string): Promise<string> {
  return renderMarkdown(markdown.slice(0, 50000));
}
