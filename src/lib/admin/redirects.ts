import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * When a published URL changes, add a permanent redirect old → new (if enabled in SEO settings).
 * Existing redirects pointing at the old URL are re-pointed to avoid chains, and any redirect
 * whose source is the new URL is removed so it cannot shadow the live page or form a loop.
 */
export async function createSlugRedirect(db: SupabaseClient, oldPath: string, newPath: string, userId: string): Promise<boolean> {
  if (oldPath === newPath) return false;
  const { data: seo } = await db.from("site_settings").select("value").eq("key", "seo").maybeSingle();
  if ((seo?.value as { auto_redirect_on_slug_change?: boolean })?.auto_redirect_on_slug_change === false) return false;

  await db.from("seo_redirects").delete().eq("source_path", newPath);
  await db.from("seo_redirects").update({ destination_path: newPath }).eq("destination_path", oldPath);
  const { error } = await db
    .from("seo_redirects")
    .upsert({ source_path: oldPath, destination_path: newPath, status_code: 301, is_active: true, created_by: userId }, { onConflict: "source_path" });
  if (error) console.error("[redirect]", error.message);
  return !error;
}
