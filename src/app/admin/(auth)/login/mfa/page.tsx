import { AuthCard } from "@/components/admin/auth-card";
import { MfaChallengeForm } from "@/components/admin/auth-forms";
import { firstParam } from "@/lib/utils";

export const metadata = { title: "Verify sign-in" };

export default async function MfaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return (
    <AuthCard title="Two-step verification" description="Enter the 6-digit code from your authenticator app.">
      <MfaChallengeForm next={firstParam(sp.next)} />
    </AuthCard>
  );
}
