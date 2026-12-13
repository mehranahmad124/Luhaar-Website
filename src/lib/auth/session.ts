import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createSessionClient } from "@/lib/supabase/server";
import type { Permission, RoleKey } from "@/lib/auth/permissions";

export interface StaffSession {
  user: User;
  db: SupabaseClient;
  profile: { id: string; email: string; full_name: string; is_active: boolean };
  role: RoleKey;
  permissions: Set<Permission>;
  can: (permission: Permission) => boolean;
  /** Assurance level: aal2 when the session passed multi-factor verification. */
  aal: "aal1" | "aal2";
  mfaRequired: boolean;
}

/**
 * Resolves the signed-in staff member for this request (cached per request).
 * Returns null when signed out; `role` is null-checked by requireStaff().
 */
export const getStaffSession = cache(async (): Promise<StaffSession | { user: User; db: SupabaseClient; noAccess: true } | null> => {
  const db = await createSessionClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return null;

  const [{ data: profile }, { data: roleRow }, { data: perms }, aalResult] = await Promise.all([
    db.from("profiles").select("id, email, full_name, is_active").eq("id", auth.user.id).maybeSingle(),
    db.from("user_roles").select("role_key").eq("user_id", auth.user.id).maybeSingle(),
    db.rpc("my_permissions"),
    db.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);

  if (!profile || !profile.is_active || !roleRow) return { user: auth.user, db, noAccess: true };

  const permissions = new Set(((perms ?? []) as string[]) as Permission[]);
  const aal = (aalResult.data?.currentLevel ?? "aal1") as "aal1" | "aal2";
  const nextLevel = aalResult.data?.nextLevel ?? "aal1";
  return {
    user: auth.user,
    db,
    profile: profile as StaffSession["profile"],
    role: roleRow.role_key as RoleKey,
    permissions,
    can: (p) => permissions.has(p),
    aal,
    mfaRequired: nextLevel === "aal2" && aal !== "aal2",
  };
});

/** For pages: redirect away unless signed in with an active staff role (and MFA completed if enrolled). */
export async function requireStaff(): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login");
  if ("noAccess" in session) redirect("/admin/no-access");
  if (session.mfaRequired) redirect("/admin/login/mfa");
  return session;
}

/** For pages: require a specific permission. */
export async function requirePermission(permission: Permission): Promise<StaffSession> {
  const session = await requireStaff();
  if (!session.can(permission)) redirect(`/admin/no-access?needed=${encodeURIComponent(permission)}`);
  return session;
}

export class AuthorizationError extends Error {}

/** For server actions / route handlers: throws instead of redirecting. */
export async function authorize(permission: Permission): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session || "noAccess" in session) throw new AuthorizationError("You are not signed in.");
  if (session.mfaRequired) throw new AuthorizationError("Multi-factor verification is required.");
  if (!session.can(permission)) throw new AuthorizationError("You do not have permission to do that.");
  return session;
}
