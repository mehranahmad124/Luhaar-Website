import { AuthCard } from "@/components/admin/auth-card";

export const metadata = { title: "Setup required" };

export default function SetupRequiredPage() {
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
