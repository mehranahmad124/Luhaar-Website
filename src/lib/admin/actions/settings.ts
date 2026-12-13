"use server";

import { z } from "zod";
import { audit, dbError, refreshPublic, runAction, UserError, type ActionResult } from "@/lib/admin/core";
import { TAGS } from "@/lib/cache-tags";
import { absoluteUrl } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";
import {
  analyticsSettingsSchema,
  brandingSettingsSchema,
  businessSettingsSchema,
  inquirySettingsSchema,
  inviteSchema,
  preferenceSettingsSchema,
  redirectSchema,
  ROLE_KEYS,
  seoSettingsSchema,
} from "@/lib/validation/admin";

const id = z.string().uuid();

const SETTINGS = {
  business: { schema: businessSettingsSchema, isPublic: true, permission: "settings.write" },
  branding: { schema: brandingSettingsSchema, isPublic: true, permission: "settings.write" },
  preferences: { schema: preferenceSettingsSchema, isPublic: true, permission: "settings.write" },
  analytics: { schema: analyticsSettingsSchema, isPublic: true, permission: "settings.write" },
  inquiry: { schema: inquirySettingsSchema, isPublic: false, permission: "settings.write" },
  seo: { schema: seoSettingsSchema, isPublic: true, permission: "seo.write" },
} as const;
export type SettingKey = keyof typeof SETTINGS;

/* WCAG relative-luminance contrast, used to stop unreadable brand colour choices. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1! + 0.05) / (l2! + 0.05);
}

export async function saveSettings(key: string, input: unknown): Promise<ActionResult> {
  const def = SETTINGS[key as SettingKey];
  if (!def) return { ok: false, error: "Unknown settings group" };
  return runAction(def.permission, async (session) => {
    const value = def.schema.parse(input);
    if (key === "branding") {
      const c = (value as z.infer<typeof brandingSettingsSchema>).colors;
      const checks: [string, string, string][] = [
        ["Charcoal text on parchment", c.charcoal, c.parchment],
        ["Iron text on parchment", c.iron, c.parchment],
        ["Parchment text on charcoal", c.parchment, c.charcoal],
      ];
      const failing = checks.filter(([, fg, bg]) => contrast(fg, bg) < 4.5);
      if (failing.length) throw new UserError(`These colours would make text hard to read (needs contrast 4.5:1): ${failing.map(([n, fg, bg]) => `${n} ${contrast(fg, bg).toFixed(1)}:1`).join("; ")}.`);
    }
    const { error } = await session.db.from("site_settings").upsert({ key, value, is_public: def.isPublic, updated_by: session.user.id });
    if (error) dbError(error, "Saving settings");
    await audit(session, `settings.${key}`, "settings", key, { fields: Object.keys(value as object) });
    refreshPublic([TAGS.settings], ["/"]);
    return { ok: true, message: "Settings saved" };
  });
}

/* ─── Redirects ─────────────────────────────────────────────────────── */
export async function saveRedirect(redirectId: string | null, input: unknown): Promise<ActionResult> {
  return runAction("seo.write", async (session) => {
    const data = redirectSchema.parse(input);
    const row = { ...data, source_path: data.source_path.replace(/\/+$/, "") || "/" };
    const res = redirectId
      ? await session.db.from("seo_redirects").update(row).eq("id", id.parse(redirectId))
      : await session.db.from("seo_redirects").insert({ ...row, created_by: session.user.id });
    if (res.error) dbError(res.error, "Saving redirect");
    await audit(session, redirectId ? "redirect.update" : "redirect.create", "redirect", redirectId, { from: row.source_path, to: row.destination_path });
    refreshPublic([TAGS.redirects]);
    return { ok: true, message: "Redirect saved" };
  });
}

export async function deleteRedirect(redirectId: string): Promise<ActionResult> {
  return runAction("seo.write", async (session) => {
    const { data, error } = await session.db.from("seo_redirects").delete().eq("id", id.parse(redirectId)).select("source_path").single();
    if (error) dbError(error, "Deleting redirect");
    await audit(session, "redirect.delete", "redirect", redirectId, { from: data?.source_path });
    refreshPublic([TAGS.redirects]);
    return { ok: true, message: "Redirect deleted" };
  });
}

/* ─── Users (Super Administrator only) ──────────────────────────────── */
/**
 * Invites a staff member by email. Supabase sends the invitation; the person chooses their own
 * password via the link. No passwords are created or seen by anyone else.
 */
export async function inviteUser(input: unknown): Promise<ActionResult> {
  return runAction("users.manage", async (session) => {
    const data = inviteSchema.parse(input);
    const service = createServiceClient();
    const { data: invited, error } = await service.auth.admin.inviteUserByEmail(data.email, {
      data: { full_name: data.full_name },
      redirectTo: absoluteUrl("/admin/auth/callback?next=/admin/reset-password?welcome=1"),
    });
    if (error || !invited.user) {
      if (/already/i.test(error?.message ?? "")) throw new UserError("A user with this email already exists.", { email: "Already registered" });
      console.error("[users] invite failed", error?.message);
      throw new UserError("The invitation could not be sent. Check the Supabase email (SMTP) configuration.");
    }
    // The profile row is created by the auth trigger; ensure it exists before assigning the role.
    await service.from("profiles").upsert({ id: invited.user.id, email: data.email, full_name: data.full_name }, { onConflict: "id" });
    const { error: roleError } = await service.from("user_roles").upsert({ user_id: invited.user.id, role_key: data.role_key, assigned_by: session.user.id });
    if (roleError) dbError(roleError, "Assigning role");
    await audit(session, "user.invite", "user", invited.user.id, { email: data.email, role: data.role_key });
    return { ok: true, message: `Invitation sent to ${data.email}` };
  });
}

export async function changeUserRole(userId: string, roleKey: string): Promise<ActionResult> {
  return runAction("users.manage", async (session) => {
    const uid = id.parse(userId);
    const role = z.enum(ROLE_KEYS).parse(roleKey);
    if (uid === session.user.id && role !== "super_admin") throw new UserError("You cannot remove your own Super Administrator role. Ask another Super Administrator.");
    const { error } = await session.db.from("user_roles").upsert({ user_id: uid, role_key: role, assigned_by: session.user.id });
    if (error) dbError(error, "Changing role");
    await audit(session, "user.role", "user", uid, { role });
    return { ok: true, message: "Role updated" };
  });
}

/** Disabling keeps history but blocks access immediately (profile check + session revocation). */
export async function setUserActive(userId: string, active: boolean): Promise<ActionResult> {
  return runAction("users.manage", async (session) => {
    const uid = id.parse(userId);
    if (uid === session.user.id && !active) throw new UserError("You cannot disable your own account.");
    // is_active is not writable by the authenticated role (column grant); the permission was
    // checked above, and the database trigger still protects the last Super Administrator.
    const service = createServiceClient();
    const { error } = await service.from("profiles").update({ is_active: active }).eq("id", uid);
    if (error) dbError(error, "Updating user");
    const ban = await service.auth.admin.updateUserById(uid, { ban_duration: active ? "none" : "876000h" });
    if (ban.error) console.error("[users] ban update failed", ban.error.message);
    await audit(session, active ? "user.enable" : "user.disable", "user", uid);
    return { ok: true, message: active ? "Account enabled" : "Account disabled and signed out" };
  });
}

export async function resendInvite(userId: string): Promise<ActionResult> {
  return runAction("users.manage", async (session) => {
    const { data: profile } = await session.db.from("profiles").select("email").eq("id", id.parse(userId)).single();
    if (!profile) throw new UserError("User not found.");
    const { error } = await createServiceClient().auth.resetPasswordForEmail(profile.email as string, { redirectTo: absoluteUrl("/admin/auth/callback?next=/admin/reset-password") });
    if (error) throw new UserError("Could not send the email. Check the Supabase email configuration.");
    await audit(session, "user.password_link", "user", userId);
    return { ok: true, message: "A password set-up link was emailed" };
  });
}

/* ─── Own account ───────────────────────────────────────────────────── */
export async function updateMyName(fullName: string): Promise<ActionResult> {
  return runAction("dashboard.read", async (session) => {
    const name = z.string().trim().max(120).parse(fullName);
    const { error } = await session.db.from("profiles").update({ full_name: name }).eq("id", session.user.id);
    if (error) dbError(error, "Saving name");
    return { ok: true, message: "Name saved" };
  });
}
