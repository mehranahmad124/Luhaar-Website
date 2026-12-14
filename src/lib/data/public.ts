import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { isPreviewContent, isSupabaseConfigured } from "@/lib/env";
import { PUBLIC_REVALIDATE_SECONDS, TAGS, type CacheTag } from "@/lib/cache-tags";
import { DEFAULT_ANALYTICS, DEFAULT_BRANDING, DEFAULT_BUSINESS, DEFAULT_PREFERENCES, DEFAULT_SEO } from "@/lib/data/defaults";
import type { PublicSource, SearchParams } from "@/lib/data/source";
import { previewSource } from "@/lib/data/source-preview";
import { supabaseSource } from "@/lib/data/source-supabase";

/** Used when Supabase is not configured and preview content is off: the site renders, but empty. */
const emptySource: PublicSource = {
  getSettings: async () => ({
    business: DEFAULT_BUSINESS,
    social: [],
    branding: DEFAULT_BRANDING,
    preferences: DEFAULT_PREFERENCES,
    seo: DEFAULT_SEO,
    analytics: { ...DEFAULT_ANALYTICS, first_party_enabled: false },
    logo: null,
    lightLogo: null,
    shareImage: null,
  }),
  getCategories: async () => [],
  getNavigation: previewSource.getNavigation,
  searchProducts: async () => ({ items: [], total: 0 }),
  getFilterOptions: async () => [],
  getProductBySlug: async () => null,
  getProductCards: async () => [],
  getFeaturedProducts: async () => [],
  getRelatedProducts: async () => [],
  getPage: async () => null,
  getHomepage: async () => [],
  getMedia: async () => new Map(),
  findRedirect: async () => null,
  getSitemap: async () => ({ products: [], pages: [] }),
};

function source(): PublicSource {
  if (isSupabaseConfigured()) return supabaseSource;
  if (isPreviewContent()) return previewSource;
  return emptySource;
}

function cached<A extends unknown[], R>(key: string, tags: CacheTag[], fn: (...args: A) => Promise<R>) {
  // React cache() de-duplicates within one render; unstable_cache persists across requests
  // and is invalidated by revalidateTag() from admin actions.
  return cache((...args: A): Promise<R> => {
    if (!isSupabaseConfigured()) return fn(...args);
    return unstable_cache(fn, [key], { tags, revalidate: PUBLIC_REVALIDATE_SECONDS })(...args);
  });
}

export const getSettings = cached("settings", [TAGS.settings, TAGS.media], () => source().getSettings());
export const getCategories = cached("categories", [TAGS.categories, TAGS.media], () => source().getCategories());
export const getNavigation = cached("navigation", [TAGS.navigation, TAGS.categories], async () =>
  source().getNavigation(await source().getCategories()),
);
export const searchProducts = cached("search", [TAGS.products, TAGS.categories, TAGS.media], (params: SearchParams) =>
  source().searchProducts(params),
);
export const getFilterOptions = cached("filters", [TAGS.products], (categorySlug?: string) => source().getFilterOptions(categorySlug));
export const getProductBySlug = cached("product", [TAGS.products, TAGS.categories, TAGS.media], (slug: string) =>
  source().getProductBySlug(slug),
);
export const getProductCards = cached("cards", [TAGS.products, TAGS.media], (ids: string[]) => source().getProductCards(ids));
export const getFeaturedProducts = cached("featured", [TAGS.products, TAGS.media], (limit: number) => source().getFeaturedProducts(limit));
export const getRelatedProducts = cached("related", [TAGS.products, TAGS.media], (id: string, categoryId: string | null, limit: number) =>
  source().getRelatedProducts(id, categoryId, limit),
);
export const getSystemPage = cached("system-page", [TAGS.pages, TAGS.media], (systemKey: string) => source().getPage({ systemKey }));
export const getCustomPage = cached("custom-page", [TAGS.pages, TAGS.media], (slug: string) => source().getPage({ slug }));
export const getHomepage = cached("homepage", [TAGS.homepage], () => source().getHomepage());
/** Returns a plain object (cache entries are JSON-serialised, so Maps are not used here). */
export const getMedia = cached("media", [TAGS.media], async (ids: string[]) => Object.fromEntries(await source().getMedia(ids)));
export const findRedirect = cached("redirect", [TAGS.redirects], (path: string) => source().findRedirect(path));
export const getSitemapData = cached("sitemap", [TAGS.products, TAGS.pages], () => source().getSitemap());
