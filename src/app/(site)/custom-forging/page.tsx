import { notFound } from "next/navigation";
import { getSystemPage } from "@/lib/data/public";
import { systemPageMetadata } from "@/lib/seo/page-metadata";
import { firstParam } from "@/lib/utils";
import { InquiryForm } from "@/components/public/inquiry-form";
import { PageIntro } from "@/components/public/page-intro";
import { Prose } from "@/components/public/prose";
import { ForgedImage } from "@/components/public/forged-image";

export const generateMetadata = () => systemPageMetadata("custom_forging", "Custom Forging");

export default async function CustomForgingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [page, sp] = await Promise.all([getSystemPage("custom_forging"), searchParams]);
  if (!page) notFound();
  const ref = firstParam(sp.ref)?.slice(0, 60);

  return (
    <>
      <PageIntro title={page.title} intro={page.excerpt} eyebrow="Made to your brief" crumbs={[{ name: page.title, href: "/custom-forging" }]} />
      <div className="site-container grid gap-12 pb-[var(--spacing-section)] lg:grid-cols-[1fr_1.25fr] lg:gap-16">
        <div>
          {page.featured && <ForgedImage image={page.featured} ratio="4/3" sizes="(min-width: 1024px) 40vw, 100vw" priority className="mb-10" />}
          {page.body && <Prose markdown={page.body} />}
          {page.sections.length > 0 && (
            <ul className="mt-10 space-y-8">
              {page.sections.map((s, i) => (
                <li key={i} className="border-t border-line pt-6">
                  <h2 className="font-serif text-2xl text-charcoal">{s.heading}</h2>
                  <Prose markdown={s.body} className="mt-3 text-[0.98rem]" />
                </li>
              ))}
            </ul>
          )}
        </div>
        <section aria-labelledby="custom-form-heading" className="border border-line bg-soft-white p-6 sm:p-10">
          <h2 id="custom-form-heading" className="heading-title">
            Describe your piece
          </h2>
          <p className="mt-3 mb-8 text-sm leading-relaxed text-stone">
            Include sizes, materials, intended use and quantity if you know them. You can attach a sketch, photograph or PDF.
          </p>
          <InquiryForm defaultType="custom_forging" productReference={ref} submitLabel="Send Custom Request" />
        </section>
      </div>
    </>
  );
}
