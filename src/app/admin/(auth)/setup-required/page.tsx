import { redirect } from "next/navigation";
import { AuthCard } from "@/components/admin/auth-card";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = { title: "Setup required" };
export const dynamic = "force-dynamic";

export default function SetupRequiredPage() {
  const publicKeysSet = isSupabaseConfigured();
  const serviceKeySet = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

  // Fully configured: nothing to set up, so send staff to sign in.
  if (publicKeysSet && serviceKeySet) redirect("/admin/login");

  if (publicKeysSet && !serviceKeySet) {
    return (
      <AuthCard title="One server setting is missing" description="The database is connected, but the server key is not set.">
        <p className="text-sm text-admin-muted">
          Set <code>SUPABASE_SERVICE_ROLE_KEY</code> in the hosting environment and redeploy. Until it is set, the contact form cannot save
          inquiries, rate limiting and analytics are off, and some admin actions will fail.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Connect the database to use the admin portal" description="The admin portal needs a Supabase project.">
      <ol className="list-decimal space-y-2 pl-5 text-sm text-admin-muted">
        <li>Create a Supabase project and apply the migrations in <code>supabase/migrations</code>.</li>
        <li>
          Set <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> and <code>SUPABASE_SERVICE_ROLE_KEY</code>.
        </li>
        <li>
          Create the first administrator with <code>npm run admin:create</code>.
        </li>
      </ol>
      <p className="mt-4 text-sm text-admin-muted">Full instructions are in README.md → “Setting up Supabase”.</p>
    </AuthCard>
  );
}
