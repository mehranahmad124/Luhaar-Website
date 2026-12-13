import { publicEnv } from "@/lib/env";
import type { MediaImage } from "@/lib/types";

export const PUBLIC_MEDIA_BUCKET = "media";
export const ORIGINALS_BUCKET = "media-originals";
export const INQUIRY_BUCKET = "inquiry-files";

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

/** Resolve a stored media path to a URL. Paths starting with "/" are bundled static files. */
export function mediaUrl(path: string): string {
  if (path.startsWith("/")) return path;
  return `${publicEnv.supabaseUrl}/storage/v1/object/public/${PUBLIC_MEDIA_BUCKET}/${path}`;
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
