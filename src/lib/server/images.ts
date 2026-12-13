import "server-only";
import sharp from "sharp";
import { matchesMagicBytes } from "@/lib/validation/inquiry";

export const DISPLAY_MAX_WIDTH = 2560;

export interface ProcessedImage {
  display: Buffer;
  width: number;
  height: number;
  thumb: Buffer;
}

/**
 * Creates the optimised display copy of an uploaded photograph.
 * - Honours EXIF orientation, strips metadata (GPS etc.), keeps colour accurate (sRGB).
 * - Never upscales, never crops or alters the product — only resizes and re-encodes.
 * - High-quality WebP; responsive sizes/AVIF are then generated on demand by next/image.
 */
export async function processImage(input: Buffer, mime: string): Promise<ProcessedImage> {
  if (!matchesMagicBytes(mime, input.subarray(0, 16))) throw new Error("File content does not match its type");
  const base = sharp(input, { failOn: "error", limitInputPixels: 120_000_000 }).rotate().toColourspace("srgb");
  const meta = await base.metadata();
  if (!meta.width || !meta.height) throw new Error("Unreadable image");

  const { data: display, info } = await base
    .clone()
    .resize({ width: DISPLAY_MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 86, effort: 5, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });

  const thumb = await base.clone().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();

  return { display, width: info.width, height: info.height, thumb };
}
