import { notFound } from "next/navigation";
import { getSystemPage } from "@/lib/data/public";
import { systemPageMetadata } from "@/lib/seo/page-metadata";
import { ContactCta, ProcessSections } from "@/components/public/page-content";
import { PageIntro } from "@/components/public/page-intro";

export const revalidate = 900;
export const generateMetadata = () => systemPageMetadata("craftsmanship", "Our Craftsmanship");

export default async function CraftsmanshipPage() {
  const page = await getSystemPage("craftsmanship");
  if (!page) notFound();
  return (
    <>
      <PageIntro title={page.title} intro={page.excerpt} eyebrow="Traditional blacksmithing" crumbs={[{ name: page.title, href: "/craftsmanship" }]} />
      <ProcessSections page={page} />
      <ContactCta title="Interested in a custom piece?" text="Share your idea and we will tell you what is possible." />
    </>
  );
}
