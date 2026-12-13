import { redirect } from "next/navigation";
import { AuthCard } from "@/components/admin/auth-card";
import { ResetPasswordForm } from "@/components/admin/auth-forms";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata = { title: "Choose a password" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const db = await createSessionClient();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect("/admin/login?link_expired=1");
  return (
    <AuthCard
      title={sp.welcome ? "Welcome — choose your password" : "Choose a new password"}
      description={`Signed in as ${data.user.email}.`}
    >
      <ResetPasswordForm />
    </AuthCard>
  );
}
