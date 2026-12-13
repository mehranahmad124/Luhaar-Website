/** Cache tags used by public data reads and invalidated by admin mutations. */
export const TAGS = {
  settings: "settings",
  navigation: "navigation",
  categories: "categories",
  products: "products",
  pages: "pages",
  homepage: "homepage",
  redirects: "redirects",
  media: "media",
} as const;

export type CacheTag = (typeof TAGS)[keyof typeof TAGS];

/** Fallback revalidation window so scheduled publications appear without an admin action. */
export const PUBLIC_REVALIDATE_SECONDS = 900;
