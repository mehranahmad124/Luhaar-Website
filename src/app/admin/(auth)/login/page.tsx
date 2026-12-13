import { AuthCard } from "@/components/admin/auth-card";
import { LoginForm } from "@/components/admin/auth-forms";
import { firstParam } from "@/lib/utils";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const notice = sp.signed_out ? "You have been signed out." : sp.link_expired ? "That link is invalid or has expired. Please request a new one." : undefined;
  return (
    <AuthCard title="Sign in to the admin portal" description="Staff access only. Accounts are created by invitation.">
      <LoginForm next={firstParam(sp.next)} notice={notice} />
    </AuthCard>
  );
}
