import { requirePermission } from "@/lib/auth/session";
import { DEFAULT_PREFERENCES } from "@/lib/data/defaults";
import type { PreferenceSettings } from "@/lib/types";
import { cleanDesigns } from "@/lib/homepage-designs";
import { PageHeader } from "@/components/admin/ui";
import { LayoutDesigner } from "@/components/admin/layout-designer";

export const metadata = { title: "Layout" };

export default async function LayoutPage() {
  const session = await requirePermission("settings.read");
  const { data } = await session.db.from("site_settings").select("value").eq("key", "preferences").maybeSingle();
  const preferences = { ...DEFAULT_PREFERENCES, ...((data?.value as Partial<PreferenceSettings>) ?? {}) };
  return (
    <>
      <PageHeader
        title="Layout"
        description="Pick how each homepage section is arranged. Changes apply to the whole website the moment you save. Section text and photos are edited under Homepage."
        crumbs={[{ label: "Layout" }]}
      />
      <LayoutDesigner initial={cleanDesigns(preferences.homepage_designs)} canWrite={session.can("settings.write")} />
    </>
  );
}
