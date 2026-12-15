import { publicEnv } from "@/lib/env";
import type { MediaImage } from "@/lib/types";

export const PUBLIC_MEDIA_BUCKET = "media";
export const ORIGINALS_BUCKET = "media-originals";
export const INQUIRY_BUCKET = "inquiry-files";

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

const CLOUDINARY_DELIVERY = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//;

/** Images stored on Cloudinary keep their full delivery URL as the path. */
export function isCloudinaryPath(path: string): boolean {
  return CLOUDINARY_DELIVERY.test(path);
}

/** Inserts a Cloudinary transformation, e.g. "c_limit,w_480,f_auto,q_auto". */
export function cloudinaryTransform(url: string, transformation: string): string {
  return url.replace("/image/upload/", `/image/upload/${transformation}/`);
}

/**
 * Resolve a stored media path to a URL. Paths starting with "/" are bundled static files,
 * full URLs are Cloudinary images, anything else is a file in the Supabase "media" bucket.
 */
export function mediaUrl(path: string): string {
  if (path.startsWith("/") || isCloudinaryPath(path)) return path;
  return `${publicEnv.supabaseUrl}/storage/v1/object/public/${PUBLIC_MEDIA_BUCKET}/${path}`;
}

/** Small preview (~480 px wide) for admin lists and pickers. */
export function mediaThumbUrl(path: string): string {
  if (isCloudinaryPath(path)) return cloudinaryTransform(path, "c_limit,w_480,f_auto,q_auto");
  if (path.startsWith("/")) return path;
  return mediaUrl(path.replace(/\.webp$/, "-thumb.webp"));
}

export function objectPosition(image: Pick<MediaImage, "focalX" | "focalY">): string {
  return `${Math.round(image.focalX * 100)}% ${Math.round(image.focalY * 100)}%`;
}

export interface MediaRow {
  id: string;
  path: string;
  alt_text: string;
  width: number | null;
  height: number | null;
  focal_x: number | string;
  focal_y: number | string;
  is_placeholder?: boolean;
}

export function toMediaImage(row: MediaRow | null | undefined): MediaImage | null {
  if (!row) return null;
  return {
    id: row.id,
    path: row.path,
    alt: row.alt_text ?? "",
    width: row.width,
    height: row.height,
    focalX: Number(row.focal_x ?? 0.5),
    focalY: Number(row.focal_y ?? 0.5),
    isPlaceholder: Boolean(row.is_placeholder),
  };
}

/** A large still of an image, used as a video's cover picture (plain <img>, not the image optimiser). */
export function posterUrl(path: string): string {
  if (isCloudinaryPath(path)) return cloudinaryTransform(path, "c_limit,w_1600,f_auto,q_auto");
  return mediaUrl(path);
}
