import { requirePermission } from "@/lib/auth/session";
import type { HomepageSection } from "@/lib/types";
import { HomepageView } from "@/components/public/homepage-view";

/** Shows the current DRAFT homepage (homepage_sections), before it is published. */
export default async function HomepagePreview() {
  const session = await requirePermission("homepage.read");
  const { data } = await session.db.from("homepage_sections").select("id, type, position, is_enabled, content").order("position");
  const sections = ((data ?? []) as HomepageSection[]).filter((s) => s.is_enabled);
  return <HomepageView sections={sections} />;
}
