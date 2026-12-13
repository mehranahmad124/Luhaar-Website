"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { absoluteUrl } from "@/lib/env";
import { createServiceClient, createSessionClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/server/request";
import { safeRedirectPath } from "@/lib/urls";

export type AuthState = { error?: string; message?: string } | undefined;

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password").max(200),
  next: z.string().optional(),
});

async function recordLogin(userId: string, email: string, success: boolean) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  const db = createServiceClient();
  await db.from("audit_logs").insert({ actor_id: success ? userId : null, actor_email: email, action: success ? "auth.login" : "auth.login_failed", resource_type: "session", resource_id: null, details: {} });
  if (success) await db.from("profiles").update({ last_sign_in_at: new Date().toISOString() }).eq("id", userId);
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid details" };
  const { email, password, next } = parsed.data;

  const ip = await clientIp();
  const allowedIp = await rateLimit("login-ip", ip, 20, 900);
  const allowedAccount = await rateLimit("login-account", email, 8, 900);
  if (!allowedIp || !allowedAccount) return { error: "Too many sign-in attempts. Please wait 15 minutes and try again." };

  const db = await createSessionClient();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    await recordLogin("", email, false);
    // Deliberately generic: do not reveal whether the account exists.
    return { error: "The email or password is incorrect." };
  }
  await recordLogin(data.user.id, email, true);

  const { data: aal } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  const target = safeRedirectPath(next, "/admin");
  if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") redirect(`/admin/login/mfa?next=${encodeURIComponent(target)}`);
  redirect(target);
}

export async function signOut() {
  const db = await createSessionClient();
  const { data } = await db.auth.getUser();
  if (data.user && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    await createServiceClient().from("audit_logs").insert({ actor_id: data.user.id, actor_email: data.user.email, action: "auth.logout", resource_type: "session", details: {} });
  }
  await db.auth.signOut();
  redirect("/admin/login?signed_out=1");
}

export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = z.string().trim().toLowerCase().email().safeParse(formData.get("email"));
  if (!email.success) return { error: "Enter a valid email address." };
  const ip = await clientIp();
  if (!(await rateLimit("reset", ip, 5, 900))) return { error: "Too many requests. Please try again later." };
  const db = await createSessionClient();
  await db.auth.resetPasswordForEmail(email.data, { redirectTo: absoluteUrl("/admin/auth/callback?next=/admin/reset-password") });
  // Same response whether or not the address exists.
  return { message: "If an account exists for that address, a password reset link has been sent. The link expires after one hour." };
}

const passwordSchema = z
  .object({
    password: z
      .string()
      .min(12, "Use at least 12 characters")
      .max(200)
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/\d/, "Include at least one number"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] });

export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const db = await createSessionClient();
  const { data: user } = await db.auth.getUser();
  if (!user.user) return { error: "Your reset link has expired. Please request a new one." };
  const { error } = await db.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: error.message.includes("different") ? "Choose a password you have not used before." : "Could not update the password. Please request a new link." };
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    await createServiceClient().from("audit_logs").insert({ actor_id: user.user.id, actor_email: user.user.email, action: "auth.password_changed", resource_type: "session", details: {} });
  }
  redirect("/admin?password_updated=1");
}
