/** The website shows product photos in a 4:5 portrait frame (width / height). */
export const PRODUCT_FRAME_RATIO = 4 / 5;
/** Longest side of a product photo after resizing: sharp on large screens and zoom, still a quick upload. */
export const PRODUCT_MAX_HEIGHT = 2000;

/**
 * Canvas size and placement that fit a photo into the 4:5 frame without cropping:
 * the photo is scaled down (never up) and padded on the sides or top/bottom.
 */
export function frameLayout(width: number, height: number, ratio = PRODUCT_FRAME_RATIO, maxHeight = PRODUCT_MAX_HEIGHT) {
  let canvasW = width;
  let canvasH = height;
  if (width / height > ratio) canvasH = Math.round(width / ratio);
  else canvasW = Math.round(height * ratio);
  const scale = Math.min(1, maxHeight / canvasH);
  const outW = Math.round(canvasW * scale);
  const outH = Math.round(canvasH * scale);
  const drawW = Math.round(width * scale);
  const drawH = Math.round(height * scale);
  return { width: outW, height: outH, x: Math.round((outW - drawW) / 2), y: Math.round((outH - drawH) / 2), drawWidth: drawW, drawHeight: drawH };
}

/** Average colour of the outer edge pixels (RGBA data), used to pad the photo with its own background. */
export function edgeColour(data: Uint8ClampedArray, width: number, height: number): string {
  let r = 0, g = 0, b = 0, n = 0;
  const add = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    r += data[i]!; g += data[i + 1]!; b += data[i + 2]!; n++;
  };
  const stepX = Math.max(1, Math.floor(width / 64));
  const stepY = Math.max(1, Math.floor(height / 64));
  for (let x = 0; x < width; x += stepX) { add(x, 0); add(x, height - 1); }
  for (let y = 0; y < height; y += stepY) { add(0, y); add(width - 1, y); }
  if (!n) return "#ffffff";
  const hex = (v: number) => Math.round(v / n).toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** Resizes a photo to the 4:5 product frame in the browser, padding with its edge colour. Returns a JPEG. */
export async function fitPhotoToFrame(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const { width: w, height: h } = bitmap;
  const layout = frameLayout(w, h);
  if (layout.width === w && layout.height === h && file.type === "image/jpeg") {
    bitmap.close();
    return file;
  }
  // Sample the edges at a small size: fast, and enough for a background colour.
  const sampleW = Math.min(w, 256);
  const sampleH = Math.max(1, Math.round((h / w) * sampleW));
  const sample = document.createElement("canvas");
  sample.width = sampleW;
  sample.height = sampleH;
  const sctx = sample.getContext("2d", { willReadFrequently: true })!;
  sctx.drawImage(bitmap, 0, 0, sampleW, sampleH);
  const fill = edgeColour(sctx.getImageData(0, 0, sampleW, sampleH).data, sampleW, sampleH);

  const canvas = document.createElement("canvas");
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, layout.width, layout.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, layout.x, layout.y, layout.drawWidth, layout.drawHeight);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.[a-z0-9]+$/i, "") + ".jpg", { type: "image/jpeg" });
}
