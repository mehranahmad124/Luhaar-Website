/**
 * URL safety helpers shared by navigation, CTAs, redirects and auth flows.
 */

/** Allowed link targets: site-relative paths, https URLs, mailto: and tel:. */
export function isSafeLink(url: string): boolean {
  const value = url.trim();
  if (!value) return false;
  if (/^\s*(javascript|data|vbscript|file):/i.test(value)) return false;
  if (value.startsWith("//")) return false; // protocol-relative → open redirect
  if (value.startsWith("/")) return !/[\s<>"]/.test(value);
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(value)) return true;
  if (/^tel:\+?[\d\s()-]{6,20}$/i.test(value)) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isExternalLink(url: string): boolean {
  return /^https:\/\//i.test(url);
}

/** Only allow same-site relative redirect targets (e.g. after login). */
export function safeRedirectPath(target: string | null | undefined, fallback = "/admin"): string {
  if (!target) return fallback;
  if (!target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) return fallback;
  if (/[\r\n]/.test(target)) return fallback;
  return target;
}

/** Normalises an internal path for redirect matching: leading slash, no trailing slash, no query. */
export function normalisePath(path: string): string {
  let p = path.split("?")[0]!.split("#")[0]!.trim();
  if (!p.startsWith("/")) p = `/${p}`;
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p.toLowerCase();
}

/** Paths owned by the application; administrator-created pages may not use them. */
export const RESERVED_SLUGS = new Set([
  "admin", "api", "collections", "products", "search", "about", "craftsmanship", "custom-forging", "faq",
  "contact", "privacy-policy", "inquiry-list", "compare", "sitemap.xml", "robots.txt", "_next", "favicon.ico", "icon", "opengraph-image",
  "auth", "login", "logout", "static", "public", "images", "media", "preview", "placeholders", "fonts",
]);

/** System page keys and the fixed routes that render them. */
export const SYSTEM_PAGE_ROUTES: Record<string, string> = {
  about: "/about",
  craftsmanship: "/craftsmanship",
  custom_forging: "/custom-forging",
  contact: "/contact",
  faq: "/faq",
  privacy_policy: "/privacy-policy",
};

export function pagePath(page: { slug: string; system_key?: string | null; systemKey?: string | null }): string {
  const key = page.system_key ?? page.systemKey;
  if (key && SYSTEM_PAGE_ROUTES[key]) return SYSTEM_PAGE_ROUTES[key]!;
  return `/${page.slug}`;
}
