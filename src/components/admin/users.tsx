"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeUserRole, inviteUser, resendInvite, setUserActive } from "@/lib/admin/actions/settings";
import { ROLE_LABELS, type RoleKey } from "@/lib/auth/permissions";
import { Card, Field } from "@/components/admin/ui";
import { ActionButton, ConfirmButton } from "@/components/admin/client-ui";
import { toast } from "@/components/admin/toast";

export function InviteUserForm() {
  const [v, setV] = useState({ email: "", full_name: "", role_key: "content_manager" as RoleKey });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Card title="Invite a staff member">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await inviteUser(v);
            toast.result(r);
            if (!r.ok) return setErrors(r.fieldErrors ?? {});
            setErrors({});
            setV({ email: "", full_name: "", role_key: "content_manager" });
            router.refresh();
          });
        }}
      >
        <Field label="Email" htmlFor="inv-email" error={errors.email}>
          <input id="inv-email" type="email" required className="admin-input" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
        </Field>
        <Field label="Name" htmlFor="inv-name">
          <input id="inv-name" className="admin-input" value={v.full_name} onChange={(e) => setV({ ...v, full_name: e.target.value })} />
        </Field>
        <Field label="Role" htmlFor="inv-role">
          <select id="inv-role" className="admin-input" value={v.role_key} onChange={(e) => setV({ ...v, role_key: e.target.value as RoleKey })}>
            {(Object.keys(ROLE_LABELS) as RoleKey[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </Field>
        <button type="submit" className="admin-btn-primary w-full" disabled={pending}>
          Send invitation
        </button>
        <p className="text-xs text-admin-muted">The invitation email is sent by Supabase Auth. Configure custom SMTP in Supabase for reliable delivery.</p>
      </form>
    </Card>
  );
}

export function UserRoleSelect({ id, role, isSelf }: { id: string; role: string | null; isSelf: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  if (isSelf) return <span className="text-sm">{role ? ROLE_LABELS[role as RoleKey] : "No role"}</span>;
  return (
    <select
      aria-label="Role"
      className="admin-input h-8 w-48"
      value={role ?? ""}
      disabled={pending}
      onChange={(e) =>
        start(async () => {
          toast.result(await changeUserRole(id, e.target.value));
          router.refresh();
        })
      }
    >
      {!role && <option value="">No role (no access)</option>}
      {(Object.keys(ROLE_LABELS) as RoleKey[]).map((r) => (
        <option key={r} value={r}>
          {ROLE_LABELS[r]}
        </option>
      ))}
    </select>
  );
}

export function UserStatusActions({ id, active, email }: { id: string; active: boolean; email: string }) {
  return (
    <div className="flex justify-end gap-1">
      <ActionButton className="admin-btn-ghost h-8" action={() => resendInvite(id)}>
        Send password link
      </ActionButton>
      {active ? (
        <ConfirmButton className="admin-btn-ghost h-8 text-red-600" title={`Disable ${email}?`} description="They are signed out and cannot sign in until re-enabled. Their activity history is kept." confirmLabel="Disable account" action={() => setUserActive(id, false)}>
          Disable
        </ConfirmButton>
      ) : (
        <ActionButton className="admin-btn-ghost h-8" action={() => setUserActive(id, true)}>
          Enable
        </ActionButton>
      )}
    </div>
  );
}

