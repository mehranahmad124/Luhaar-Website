import { requireStaff } from "@/lib/auth/session";
import { ADMIN_NAV, ROLE_LABELS } from "@/lib/auth/permissions";
import { AdminShell } from "@/components/admin/shell";

export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await requireStaff();
  let unread = 0;
  if (session.can("inquiries.read")) {
    const { count } = await session.db.from("inquiries").select("id", { count: "exact", head: true }).eq("is_read", false).is("deleted_at", null).neq("status", "spam");
    unread = count ?? 0;
  }
  const nav = ADMIN_NAV.filter((n) => session.can(n.permission)).map((n) => ({
    href: n.href,
    label: n.label,
    icon: n.icon,
    badge: n.href === "/admin/inquiries" && unread > 0 ? unread : undefined,
  }));
  return (
    <AdminShell nav={nav} user={{ name: session.profile.full_name, email: session.profile.email, role: ROLE_LABELS[session.role] }}>
      {children}
    </AdminShell>
  );
}
