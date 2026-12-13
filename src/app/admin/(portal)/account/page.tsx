import { requireStaff } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { Card, PageHeader } from "@/components/admin/ui";
import { ResetPasswordForm } from "@/components/admin/auth-forms";
import { MfaManager, NameForm } from "@/components/admin/account";

export const metadata = { title: "My account" };

export default async function AccountPage() {
  const session = await requireStaff();
  return (
    <>
      <PageHeader title="My account" crumbs={[{ label: "My account" }]} />
      <div className="grid max-w-4xl gap-6 lg:grid-cols-2">
        <Card title="Profile">
          <p className="mb-4 text-sm">
            {session.profile.email} · <span className="text-admin-muted">{ROLE_LABELS[session.role]}</span>
          </p>
          <NameForm initial={session.profile.full_name} />
        </Card>
        <Card title="Change password">
          <ResetPasswordForm />
        </Card>
        <Card title="Two-step verification" className="lg:col-span-2">
          <MfaManager />
        </Card>
      </div>
    </>
  );
}
