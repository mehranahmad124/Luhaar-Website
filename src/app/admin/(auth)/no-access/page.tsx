import Link from "next/link";
import { signOut } from "@/lib/admin/actions/auth";
import { AuthCard } from "@/components/admin/auth-card";
import { firstParam } from "@/lib/utils";

export const metadata = { title: "No access" };

export default async function NoAccessPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const needed = firstParam((await searchParams).needed);
  return (
    <AuthCard
      title="You don't have access to this area"
      description={
        needed
          ? `Your role does not include the “${needed}” permission. Ask a Super Administrator if you need it.`
          : "Your account has no active staff role. Ask a Super Administrator to invite you or re-enable your account."
      }
    >
      <div className="flex gap-2">
        {needed && (
          <Link href="/admin" className="admin-btn-secondary flex-1">
            Dashboard
          </Link>
        )}
        <form action={signOut} className="flex-1">
          <button type="submit" className="admin-btn-primary w-full">
            Sign out
          </button>
        </form>
      </div>
    </AuthCard>
  );
}
