import { getMedia, getSettings } from "@/lib/data/public";
import { cloudinaryTransform, isCloudinaryPath, mediaUrl } from "@/lib/media";

/**
 * /favicon.ico — some search engines and apps only look here. Serves the favicon chosen in
 * Settings → Branding as a small PNG (browsers and crawlers accept PNG data at this address),
 * or the built-in icon when none is set.
 */
export const revalidate = 86400;

export async function GET(request: Request) {
  const fallback = () => Response.redirect(new URL("/apple-icon.png", request.url), 307);
  try {
    const settings = await getSettings();
    const id = settings.branding.favicon_media_id;
    const image = id ? (await getMedia([id]))[id] : undefined;
    if (!image) return fallback();
    const src = isCloudinaryPath(image.path) ? cloudinaryTransform(image.path, "c_pad,w_48,h_48,b_transparent,f_png") : mediaUrl(image.path);
    const res = await fetch(src, { next: { revalidate: 86400 } });
    if (!res.ok) return fallback();
    return new Response(await res.arrayBuffer(), {
      headers: { "Content-Type": res.headers.get("content-type") ?? "image/png", "Cache-Control": "public, max-age=86400, s-maxage=86400" },
    });
  } catch {
    return fallback();
  }
}
