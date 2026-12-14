import type { Metadata } from "next";
import { absoluteUrl, isPreviewContent } from "@/lib/env";
import { mediaUrl } from "@/lib/media";
import type { MediaImage, PublicSettings } from "@/lib/types";
import { stripMarkdown, truncate } from "@/lib/utils";

interface BuildOptions {
  settings: PublicSettings;
  title?: string | null;
  description?: string | null;
  path: string;
  image?: MediaImage | null;
  canonical?: string | null;
  noindex?: boolean;
  type?: "website" | "article";
  /** Use the title verbatim (no template). */
  absoluteTitle?: boolean;
}

/** Metadata for a URL that renders the 404 page, so it doesn't inherit the homepage title. */
export function notFoundMetadata(settings: PublicSettings): Metadata {
  // Override the layout's "index, follow", which would otherwise sit beside Next's own 404 noindex tag.
  return { title: { absolute: notFoundTitle(settings) }, robots: { index: false } };
}

export function notFoundTitle(settings: PublicSettings): string {
  return settings.seo.title_template.replace("%s", "Page not found");
}

/** Consistent page metadata: unique title/description, canonical URL, Open Graph and robots. */
export function buildMetadata(opts: BuildOptions): Metadata {
  const { settings } = opts;
  const title = opts.title ? (opts.absoluteTitle ? opts.title : settings.seo.title_template.replace("%s", opts.title)) : settings.seo.default_title;
  const description = truncate(stripMarkdown(opts.description || settings.seo.default_description), 165);
  const canonical = opts.canonical ? absoluteUrl(opts.canonical) : absoluteUrl(opts.path);
  const image = opts.image ?? settings.shareImage;
  const ogImage = image && !image.path.endsWith(".svg") ? [{ url: absoluteUrl(mediaUrl(image.path)), width: image.width ?? undefined, height: image.height ?? undefined, alt: image.alt }] : undefined;
  const noindex = opts.noindex || isPreviewContent();

  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    openGraph: {
      type: opts.type ?? "website",
      siteName: settings.business.name,
      title,
      description,
      url: canonical,
      locale: "en_GB",
      images: ogImage,
    },
    twitter: { card: ogImage ? "summary_large_image" : "summary", title, description, images: ogImage?.map((i) => i.url) },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true },
  };
}
