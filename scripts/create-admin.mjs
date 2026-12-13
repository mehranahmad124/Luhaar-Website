#!/usr/bin/env node
/**
 * Bootstrap the FIRST Super Administrator.
 *
 *   npm run admin:create -- --email owner@example.com --name "Owner Name"
 *
 * - Reads NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SITE_URL from the
 *   environment (the npm script loads .env.local). Nothing is hard-coded.
 * - Sends a Supabase invitation email; the person chooses their own password from the link.
 *   No password is ever generated, printed or stored by this script.
 * - Refuses to run when a Super Administrator already exists: add further staff from
 *   Admin → Users & Permissions instead.
 */
import { createClient } from "@supabase/supabase-js";

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

const email = arg("email")?.trim().toLowerCase();
const name = arg("name")?.trim() ?? "";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error('Usage: npm run admin:create -- --email you@example.com --name "Your Name"');
  process.exit(1);
}
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (e.g. in .env.local).");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const { count, error: countError } = await db.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role_key", "super_admin");
if (countError) {
  console.error("Could not read user roles. Have the migrations been applied?", countError.message);
  process.exit(1);
}
if (count && count > 0) {
  console.error("A Super Administrator already exists. Invite more staff from Admin → Users & Permissions.");
  process.exit(1);
}

const { data, error } = await db.auth.admin.inviteUserByEmail(email, {
  data: { full_name: name },
  redirectTo: `${site}/admin/auth/callback?next=/admin/reset-password?welcome=1`,
});
if (error || !data.user) {
  console.error("Invitation failed:", error?.message ?? "unknown error");
  process.exit(1);
}

await db.from("profiles").upsert({ id: data.user.id, email, full_name: name }, { onConflict: "id" });
const { error: roleError } = await db.from("user_roles").upsert({ user_id: data.user.id, role_key: "super_admin" });
if (roleError) {
  console.error("User invited, but assigning the role failed:", roleError.message);
  process.exit(1);
}
await db.from("audit_logs").insert({ action: "user.bootstrap_super_admin", resource_type: "user", resource_id: data.user.id, details: { via: "scripts/create-admin.mjs" } });

console.log(`Invitation sent. ${email} is the Super Administrator once they open the email link and set a password.`);
console.log("Tip: check the Supabase Auth email settings (custom SMTP) if the email does not arrive.");
