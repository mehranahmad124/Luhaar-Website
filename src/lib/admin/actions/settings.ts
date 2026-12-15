"use server";

import { z } from "zod";
import { audit, dbError, refreshPublic, runAction, UserError, type ActionResult } from "@/lib/admin/core";
import { TAGS } from "@/lib/cache-tags";
import { absoluteUrl } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";
import { contrast, THEME_PRESETS } from "@/lib/theme";
import { cleanDesigns } from "@/lib/homepage-designs";
import { DEFAULT_BRANDING, DEFAULT_PREFERENCES } from "@/lib/data/defaults";
import {
  analyticsSettingsSchema,
  brandingSettingsSchema,
  businessSettingsSchema,
  chatgptHelperSettingsSchema,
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
  chatgpt_helper: { schema: chatgptHelperSettingsSchema, isPublic: false, permission: "settings.write" },
} as const;
export type SettingKey = keyof typeof SETTINGS;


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

/** Admin → Layout: saves the homepage section designs. Goes live straight away. */
export async function saveHomepageDesigns(input: unknown): Promise<ActionResult> {
  return runAction("settings.write", async (session) => {
    const designs = cleanDesigns(input);
    const { data } = await session.db.from("site_settings").select("value").eq("key", "preferences").maybeSingle();
    const value = { ...DEFAULT_PREFERENCES, ...((data?.value as object) ?? {}), homepage_designs: designs };
    const { error } = await session.db.from("site_settings").upsert({ key: "preferences", value, is_public: SETTINGS.preferences.isPublic, updated_by: session.user.id });
    if (error) dbError(error, "Saving layout");
    await audit(session, "settings.homepage_designs", "settings", "preferences", { designs });
    refreshPublic([TAGS.settings, TAGS.homepage], ["/"]);
    return { ok: true, message: "Layout saved — live on the website now" };
  });
}

/** Admin → Color theme: applies a ready-made theme (colours and heading font). Goes live straight away. */
export async function saveColorTheme(themeId: string): Promise<ActionResult> {
  return runAction("settings.write", async (session) => {
    const preset = THEME_PRESETS.find((t) => t.id === themeId);
    if (!preset) throw new UserError("Unknown colour theme.");
    const { data } = await session.db.from("site_settings").select("value").eq("key", "branding").maybeSingle();
    const current = { ...DEFAULT_BRANDING, ...((data?.value as object) ?? {}) };
    const value = brandingSettingsSchema.parse({ ...current, colors: { ...preset.colors }, heading_font: preset.heading_font });
    const { error } = await session.db.from("site_settings").upsert({ key: "branding", value, is_public: SETTINGS.branding.isPublic, updated_by: session.user.id });
    if (error) dbError(error, "Saving colour theme");
    await audit(session, "settings.color_theme", "settings", "branding", { theme: preset.id });
    refreshPublic([TAGS.settings], ["/"]);
    return { ok: true, message: `"${preset.name}" theme is now live` };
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
