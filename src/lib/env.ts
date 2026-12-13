/**
 * Centralised, typed access to environment configuration.
 * Public values (NEXT_PUBLIC_*) are inlined at build time; everything else is server-only.
 */
export const publicEnv = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
};

export function isSupabaseConfigured(): boolean {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabaseAnonKey && !publicEnv.supabaseUrl.includes("your-project-ref"));
}

/** Placeholder content is only allowed when Supabase is absent AND explicitly enabled. */
export function isPreviewContent(): boolean {
  return !isSupabaseConfigured() && process.env.FORGED_LORE_PREVIEW_CONTENT === "true";
}

export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${publicEnv.siteUrl}${path.startsWith("/") ? "" : "/"}${path}`;
}
