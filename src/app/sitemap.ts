import type { MetadataRoute } from "next";
import { getCategories, getSitemapData } from "@/lib/data/public";
import { absoluteUrl, isPreviewContent } from "@/lib/env";
import { pagePath } from "@/lib/urls";
import { mediaUrl } from "@/lib/media";

export const revalidate = 3600;

/** Only published, indexable public content is listed (RLS already excludes drafts). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (isPreviewContent()) return [];
  const [data, categories] = await Promise.all([getSitemapData(), getCategories()]);
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/collections"), changeFrequency: "weekly", priority: 0.9 },
    ...categories.filter((c) => !c.noindex).map((c) => ({ url: absoluteUrl(`/collections/${c.slug}`), lastModified: c.updatedAt, changeFrequency: "weekly" as const, priority: 0.8, ...(c.cover && !c.cover.isPlaceholder && { images: [absoluteUrl(mediaUrl(c.cover.path))] }) })),
    ...data.products.map((p) => ({ url: absoluteUrl(`/products/${p.slug}`), lastModified: p.updatedAt, changeFrequency: "monthly" as const, priority: 0.7, ...(p.images?.length && { images: p.images.map((u) => absoluteUrl(u)) }) })),
    ...data.pages.map((p) => ({ url: absoluteUrl(pagePath(p)), lastModified: p.updatedAt, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
