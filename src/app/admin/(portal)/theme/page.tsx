import { requirePermission } from "@/lib/auth/session";
import { DEFAULT_BRANDING } from "@/lib/data/defaults";
import type { BrandingSettings } from "@/lib/types";
import { PageHeader } from "@/components/admin/ui";
import { ThemeGallery } from "@/components/admin/theme-gallery";

export const metadata = { title: "Color theme" };

export default async function ThemePage() {
  const session = await requirePermission("settings.read");
  const { data } = await session.db.from("site_settings").select("value").eq("key", "branding").maybeSingle();
  const saved = (data?.value as Partial<BrandingSettings>) ?? {};
  const branding: BrandingSettings = { ...DEFAULT_BRANDING, ...saved, colors: { ...DEFAULT_BRANDING.colors, ...(saved.colors ?? {}) } };
  return (
    <>
      <PageHeader
        title="Color theme"
        description="Pick your website's colours. Applies to the whole website the moment you apply it; every theme is checked for readable text. Forge is the Craftvik default."
        crumbs={[{ label: "Color theme" }]}
      />
      <ThemeGallery branding={branding} canWrite={session.can("settings.write")} />
    </>
  );
}
