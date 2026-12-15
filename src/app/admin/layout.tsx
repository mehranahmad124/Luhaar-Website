import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Toaster } from "@/components/admin/toast";
import { getSettings } from "@/lib/data/public";
import { adminThemeVars } from "@/lib/theme";

export const metadata: Metadata = {
  title: { default: "Admin | Craftvik", template: "%s | Craftvik Admin" },
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const [theme, settings] = await Promise.all([(async () => ((await cookies()).get("admin-theme")?.value === "dark" ? "dark" : "light"))(), getSettings().catch(() => null)]);
  // Light mode follows the website's colour theme (values are validated hex colours).
  const vars = settings ? Object.entries(adminThemeVars(settings.branding.colors)).map(([k, v]) => `${k}:${v};`).join("") : "";
  const headingFont = settings?.branding.heading_font === "cinzel" ? "--font-heading:var(--font-cinzel);" : "";
  return (
    <div id="admin-root" className={`admin-root min-h-dvh bg-admin-bg font-sans text-admin-text antialiased ${theme === "dark" ? "dark" : ""}`}>
      {(vars || headingFont) && <style>{`.admin-root{${headingFont}}.admin-root:not(.dark){${vars}}`}</style>}
      {children}
      <Toaster />
    </div>
  );
}
