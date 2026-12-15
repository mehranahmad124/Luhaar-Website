import type { Metadata } from "next";
import { getSettings, getSystemPage } from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo/metadata";
import { systemPageTitle } from "@/lib/seo/descriptions";
import { SYSTEM_PAGE_ROUTES } from "@/lib/urls";

export async function systemPageMetadata(systemKey: string, fallbackTitle: string): Promise<Metadata> {
  const [settings, page] = await Promise.all([getSettings(), getSystemPage(systemKey)]);
  return buildMetadata({
    settings,
    title: page?.seoTitle || systemPageTitle(systemKey, page?.title || fallbackTitle, settings.business.location),
    description: page?.seoDescription || page?.excerpt,
    path: SYSTEM_PAGE_ROUTES[systemKey] ?? "/",
    image: page?.seoImage ?? page?.featured,
    noindex: page?.noindex,
  });
}
