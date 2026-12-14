import "server-only";
import { createHash } from "node:crypto";

/**
 * Minimal Cloudinary client (signed REST calls, no SDK).
 * Configure with CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
 * or the three separate CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET variables.
 * When none are set, uploads fall back to Supabase Storage.
 */
export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export interface CloudinaryResource {
  public_id: string;
  version: number;
  format: string;
  width: number;
  height: number;
  bytes: number;
  secure_url: string;
  resource_type?: string;
  original_filename?: string;
}

export const CLOUDINARY_FOLDER = "forged-lore";
export const CLOUDINARY_FORMATS = "jpg,png,webp,avif";
/** Stored in media_assets.original_path so deletes know where the file lives. */
export const CLOUDINARY_REF_PREFIX = "cloudinary:";

/** Accepts the value as Cloudinary shows it, including a pasted "CLOUDINARY_URL=" prefix or quotes. */
export function normaliseCloudinaryUrl(value: string | undefined): string {
  return (value ?? "")
    .trim()
    .replace(/^(export\s+)?CLOUDINARY_URL\s*=\s*/i, "")
    .replace(/^["'<]+|[>"';]+$/g, "")
    .trim();
}

export function parseCloudinaryUrl(value: string | undefined): CloudinaryConfig | null {
  const m = /^cloudinary:\/\/([^:/@\s]+):([^@\s]+)@([a-z0-9_-]+)\/?$/i.exec(normaliseCloudinaryUrl(value));
  if (!m || /^<.*>$|^your/i.test(m[1]!)) return null;
  return { apiKey: decodeURIComponent(m[1]!), apiSecret: decodeURIComponent(m[2]!), cloudName: m[3]! };
}

/** Why Cloudinary is not available, without revealing any secret. */
export function cloudinaryProblem(): string {
  const raw = process.env.CLOUDINARY_URL;
  if (!raw?.trim()) return "CLOUDINARY_URL is not set on the server. Add it in Vercel (Production) and redeploy.";
  const v = normaliseCloudinaryUrl(raw);
  if (!v.startsWith("cloudinary://")) return "CLOUDINARY_URL is set but does not start with cloudinary:// — copy the API environment variable from the Cloudinary dashboard.";
  if (/<|>|your_api|api_key|api_secret|\*{3}/i.test(v)) {
    return "CLOUDINARY_URL still contains the dashboard's placeholder text (<your_api_key>, <your_api_secret> or *****). Replace them with your real API key and API secret from Settings → API Keys.";
  }
  if (/\s/.test(v)) return "CLOUDINARY_URL contains a space or line break. Paste it again on one line with no spaces.";
  const parts = /^cloudinary:\/\/([^:@]*):?([^@]*)@?(.*)$/.exec(v);
  if (parts) {
    const missing = [!parts[1] && "API key", !parts[2] && "API secret", !parts[3] && "cloud name"].filter(Boolean);
    if (missing.length) return `CLOUDINARY_URL is missing the ${missing.join(" and ")}. It must look like cloudinary://API_KEY:API_SECRET@CLOUD_NAME.`;
  }
  return "CLOUDINARY_URL is set but is not in the form cloudinary://API_KEY:API_SECRET@CLOUD_NAME — check for missing parts or extra spaces.";
}

export function cloudinaryConfig(): CloudinaryConfig | null {
  const fromUrl = parseCloudinaryUrl(process.env.CLOUDINARY_URL);
  if (fromUrl) return fromUrl;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

/** Cloudinary request signature: sorted `key=value` pairs joined by `&`, secret appended, SHA-1. */
export function signParams(params: Record<string, string | number | undefined>, apiSecret: string): string {
  const payload = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(payload + apiSecret).digest("hex");
}

/** Upload responses carry a signature over public_id + version; checking it proves the response came from Cloudinary. */
export function verifyUploadSignature(publicId: string, version: number | string, signature: string, apiSecret: string): boolean {
  return signParams({ public_id: publicId, version }, apiSecret) === signature;
}

function baseUploadParams() {
  return { timestamp: Math.floor(Date.now() / 1000), folder: CLOUDINARY_FOLDER, allowed_formats: CLOUDINARY_FORMATS };
}

/** Fields for a signed upload sent straight from the browser to Cloudinary. */
export function signedUploadFields(cfg: CloudinaryConfig): { url: string; fields: Record<string, string> } {
  const params = baseUploadParams();
  const signature = signParams(params, cfg.apiSecret);
  return {
    url: `https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/upload`,
    fields: { ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), api_key: cfg.apiKey, signature },
  };
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function cloudinaryMessage(body: Record<string, unknown>, fallback: string): string {
  const error = body.error as { message?: string } | undefined;
  return error?.message || fallback;
}

/** Cloudinary fetches the image from `url` itself; the file never passes through this server. */
export async function uploadFromUrl(cfg: CloudinaryConfig, url: string): Promise<CloudinaryResource> {
  const params = baseUploadParams();
  const form = new FormData();
  form.set("file", url);
  for (const [k, v] of Object.entries(params)) form.set(k, String(v));
  form.set("api_key", cfg.apiKey);
  form.set("signature", signParams(params, cfg.apiSecret));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/upload`, { method: "POST", body: form, signal: AbortSignal.timeout(45_000) });
  const body = await readJson(res);
  if (!res.ok) throw new Error(cloudinaryMessage(body, `Cloudinary upload failed (${res.status})`));
  return body as unknown as CloudinaryResource;
}

function encodePublicId(publicId: string): string {
  return publicId.split("/").map(encodeURIComponent).join("/");
}

/** Authoritative details for an uploaded image (Admin API). */
export async function getResource(cfg: CloudinaryConfig, publicId: string): Promise<CloudinaryResource> {
  const auth = Buffer.from(`${cfg.apiKey}:${cfg.apiSecret}`).toString("base64");
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/resources/image/upload/${encodePublicId(publicId)}`, {
    headers: { Authorization: `Basic ${auth}` },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const body = await readJson(res);
  if (!res.ok) throw new Error(cloudinaryMessage(body, `Cloudinary lookup failed (${res.status})`));
  return body as unknown as CloudinaryResource;
}

export async function destroyResource(cfg: CloudinaryConfig, publicId: string): Promise<void> {
  const params = { public_id: publicId, timestamp: Math.floor(Date.now() / 1000), invalidate: "true" };
  const form = new FormData();
  for (const [k, v] of Object.entries(params)) form.set(k, String(v));
  form.set("api_key", cfg.apiKey);
  form.set("signature", signParams(params, cfg.apiSecret));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/destroy`, { method: "POST", body: form, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) console.error("[cloudinary] destroy failed", publicId, res.status);
}
