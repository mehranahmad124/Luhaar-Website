import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { requireStaff } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

/** Staff-only previews of unpublished content. Never cached, never indexed. */
export default async function PreviewLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) notFound();
  await requireStaff();
  return (
    <>
      <div role="status" className="sticky top-0 z-50 bg-[#7c2d12] px-4 py-2 text-center text-sm font-medium text-white">
        Preview — this view may include unpublished changes and is visible only to signed-in staff.
      </div>
      {children}
    </>
  );
}
