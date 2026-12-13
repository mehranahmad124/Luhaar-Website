import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { mapPageRow } from "@/lib/data/source-supabase";
import { ContactCta, EditorialSections } from "@/components/public/page-content";
import { PageIntro } from "@/components/public/page-intro";

export default async function PagePreview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const session = await requirePermission("pages.read");
  const { data } = await session.db.from("pages").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const page = await mapPageRow(data);
  return (
    <>
      <PageIntro title={page.title} intro={page.excerpt} crumbs={[{ name: page.title, href: `/${page.slug}` }]} />
      <EditorialSections page={page} />
      <ContactCta />
    </>
  );
}
