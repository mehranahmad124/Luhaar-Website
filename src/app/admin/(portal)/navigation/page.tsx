import { requirePermission } from "@/lib/auth/session";
import type { SocialLink } from "@/lib/types";
import { PageHeader } from "@/components/admin/ui";
import { MenuEditor, SocialLinksEditor, type MenuItem } from "@/components/admin/navigation-editor";

export const metadata = { title: "Navigation menus" };

export default async function NavigationPage() {
  const session = await requirePermission("navigation.read");
  const [{ data: items }, { data: social }] = await Promise.all([
    session.db.from("navigation_items").select("id, parent_id, label, url, auto_categories, open_in_new_tab, is_visible, position, menu:navigation_menus(key)").order("position"),
    session.db.from("site_settings").select("value").eq("key", "social").maybeSingle(),
  ]);
  const rows = (items ?? []) as unknown as (MenuItem & { id: string; parent_id: string | null; position: number; menu: { key: string } | null })[];
  const toItems = (key: string): MenuItem[] => {
    const menu = rows.filter((r) => r.menu?.key === key);
    const top = menu.filter((r) => !r.parent_id);
    return top.flatMap((t) => [
      { key: t.id, parent_key: null, label: t.label, url: t.url, auto_categories: t.auto_categories, open_in_new_tab: t.open_in_new_tab, is_visible: t.is_visible },
      ...menu.filter((c) => c.parent_id === t.id).map((c) => ({ key: c.id, parent_key: t.id, label: c.label, url: c.url, auto_categories: false, open_in_new_tab: c.open_in_new_tab, is_visible: c.is_visible })),
    ]);
  };
  const canWrite = session.can("navigation.write");

  return (
    <>
      <PageHeader title="Navigation menus" description="Links in the header and footer. Internal links start with / (e.g. /collections/rings)." crumbs={[{ label: "Navigation menus" }]} />
      <div className="space-y-6">
        <MenuEditor menuKey="main" title="Header menu" initial={toItems("main")} canWrite={canWrite} />
        <MenuEditor menuKey="footer" title="Footer menu" initial={toItems("footer")} canWrite={canWrite} />
        <SocialLinksEditor initial={(social?.value as SocialLink[]) ?? []} canWrite={canWrite} />
      </div>
    </>
  );
}
