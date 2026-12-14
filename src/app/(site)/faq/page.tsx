import { notFound } from "next/navigation";
import { getSystemPage } from "@/lib/data/public";
import { systemPageMetadata } from "@/lib/seo/page-metadata";
import { stripMarkdown } from "@/lib/utils";
import { ContactCta } from "@/components/public/page-content";
import { JsonLd } from "@/components/public/json-ld";
import { PageIntro } from "@/components/public/page-intro";
import { Prose } from "@/components/public/prose";
import { ForgedImage } from "@/components/public/forged-image";
import { FaqSearch } from "@/components/public/faq-search";
import { cn } from "@/lib/utils";

export const revalidate = 900;
export const generateMetadata = () => systemPageMetadata("faq", "Frequently Asked Questions");

export default async function FaqPage() {
  const page = await getSystemPage("faq");
  if (!page) notFound();
  const items = page.sections.filter((s) => s.heading && s.body);

  return (
    <>
      <PageIntro title={page.title} intro={page.excerpt} eyebrow="Help" crumbs={[{ name: "FAQ", href: "/faq" }]} />
      <div className={cn("site-container pb-[var(--spacing-section)]", page.featured && "grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16")}>
        {page.featured && (
          <div className="lg:sticky lg:top-32 lg:order-2 lg:self-start">
            <ForgedImage image={page.featured} ratio="16/9" sizes="100vw" priority className="lg:hidden" />
            <ForgedImage image={page.featured} ratio="4/5" sizes="35vw" className="hidden lg:block" />
          </div>
        )}
        <div>
          {page.body && <Prose markdown={page.body} className="mb-10" />}
          {items.length > 3 && <FaqSearch listId="faq-list" total={items.length} />}
          <div id="faq-list" className="max-w-3xl divide-y divide-line border-y border-line">
            {items.map((item, i) => (
              <details key={i} className="group" open={i === 0}>
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 font-serif text-xl text-charcoal sm:text-[1.4rem]">
                  {item.heading}
                  <span aria-hidden className="text-2xl text-bronze transition-transform duration-200 group-open:rotate-45">
                    +
                  </span>
                </summary>
                <Prose markdown={item.body} className="pb-6" />
              </details>
            ))}
          </div>
        </div>
      </div>
      <ContactCta title="Still have a question?" />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((q) => ({ "@type": "Question", name: q.heading, acceptedAnswer: { "@type": "Answer", text: stripMarkdown(q.body) } })),
        }}
      />
    </>
  );
}
