import { requirePermission } from "@/lib/auth/session";
import { ROLE_LABELS, type RoleKey } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/utils";
import { Card, PageHeader } from "@/components/admin/ui";
import { InviteUserForm, UserRoleSelect, UserStatusActions } from "@/components/admin/users";

export const metadata = { title: "Users & permissions" };

const ROLE_HELP: Record<RoleKey, string> = {
  super_admin: "Full access, including users, settings and backups.",
  content_manager: "Products, categories, media, homepage, pages, navigation and SEO. No customer inquiries or users.",
  inquiry_manager: "Customer inquiries (read, reply, export). Read-only product list.",
  viewer: "Read-only access to content and statistics. No customer data.",
};

export default async function UsersPage() {
  const session = await requirePermission("users.manage");
  const { data } = await session.db.from("profiles").select("id, email, full_name, is_active, last_sign_in_at, created_at, user_roles!user_roles_user_id_fkey(role_key)").order("created_at");
  const users = (data ?? []).map((u) => ({
    id: u.id as string,
    email: u.email as string,
    name: (u.full_name as string) || "",
    active: u.is_active as boolean,
    lastSignIn: u.last_sign_in_at as string | null,
    role: ((u.user_roles as unknown as { role_key: string } | { role_key: string }[] | null) instanceof Array ? (u.user_roles as unknown as { role_key: string }[])[0]?.role_key : (u.user_roles as unknown as { role_key: string } | null)?.role_key) ?? null,
  }));

  return (
    <>
      <PageHeader title="Users & permissions" description="Staff accounts are created by invitation only — public registration is disabled. Each person sets their own password." crumbs={[{ label: "Users & permissions" }]} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card title={`${users.length} ${users.length === 1 ? "account" : "accounts"}`}>
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Person</th>
                  <th scope="col">Role</th>
                  <th scope="col">Last sign-in</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className={u.active ? "" : "opacity-60"}>
                    <td>
                      <p className="font-medium">
                        {u.name || u.email} {u.id === session.user.id && <span className="text-xs font-normal text-admin-muted">(you)</span>}
                      </p>
                      <p className="text-xs text-admin-muted">
                        {u.email}
                        {!u.active && " · disabled"}
                      </p>
                    </td>
                    <td colSpan={1}>
                      <UserRoleSelect id={u.id} role={u.role} isSelf={u.id === session.user.id} />
                    </td>
                    <td className="text-xs text-admin-muted">{u.lastSignIn ? formatDateTime(u.lastSignIn) : "Never"}</td>
                    <td className="text-right">{u.id !== session.user.id && <UserStatusActions id={u.id} active={u.active} email={u.email} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <div className="space-y-6">
          <InviteUserForm />
          <Card title="Roles">
            <dl className="space-y-3 text-sm">
              {(Object.keys(ROLE_LABELS) as RoleKey[]).map((r) => (
                <div key={r}>
                  <dt className="font-medium">{ROLE_LABELS[r]}</dt>
                  <dd className="text-admin-muted">{ROLE_HELP[r]}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-admin-muted">Permissions are enforced on the server and in the database, not only in this interface.</p>
          </Card>
        </div>
      </div>
    </>
  );
}
