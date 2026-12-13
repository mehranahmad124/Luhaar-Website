import { notFound } from "next/navigation";
import { getSystemPage } from "@/lib/data/public";
import { systemPageMetadata } from "@/lib/seo/page-metadata";
import { formatDate } from "@/lib/utils";
import { PageIntro } from "@/components/public/page-intro";
import { Prose } from "@/components/public/prose";

export const revalidate = 900;
export const generateMetadata = () => systemPageMetadata("privacy_policy", "Privacy Policy");

export default async function PrivacyPolicyPage() {
  const page = await getSystemPage("privacy_policy");
  if (!page) notFound();
  return (
    <>
      <PageIntro title={page.title} intro={page.excerpt} crumbs={[{ name: page.title, href: "/privacy-policy" }]} />
      <div className="site-container pb-[var(--spacing-section)]">
        <p className="mb-8 text-sm text-stone">Last updated {formatDate(page.updatedAt, { dateStyle: "long" })}</p>
        <Prose markdown={page.body} />
        {page.sections.map((s, i) => (
          <section key={i} className="mt-10 max-w-[68ch]">
            <h2 className="font-serif text-[1.75rem] text-charcoal">{s.heading}</h2>
            <Prose markdown={s.body} className="mt-4" />
          </section>
        ))}
      </div>
    </>
  );
}
