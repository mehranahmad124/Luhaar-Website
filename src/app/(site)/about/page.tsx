import { notFound } from "next/navigation";
import { getSystemPage } from "@/lib/data/public";
import { systemPageMetadata } from "@/lib/seo/page-metadata";
import { ContactCta, EditorialSections } from "@/components/public/page-content";
import { PageIntro } from "@/components/public/page-intro";

export const revalidate = 900;
export const generateMetadata = () => systemPageMetadata("about", "About Us");

export default async function AboutPage() {
  const page = await getSystemPage("about");
  if (!page) notFound();
  return (
    <>
      <PageIntro title={page.title} intro={page.excerpt} eyebrow="Our story" crumbs={[{ name: page.title, href: "/about" }]} />
      <EditorialSections page={page} />
      <ContactCta />
    </>
  );
}
