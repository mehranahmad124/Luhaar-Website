import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { absoluteUrl } from "@/lib/env";
import type { ProductCard, ProductDetail, PublicSettings } from "@/lib/types";
import { cn, normaliseWhatsApp } from "@/lib/utils";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { InquiryForm } from "@/components/public/inquiry-form";
import { ProductGallery } from "@/components/public/product-gallery";
import { inquiryItemFor, ProductGrid } from "@/components/public/product-card";
import { InquiryListButton } from "@/components/public/inquiry-list-button";
import { ShareButton } from "@/components/public/share-button";
import { MobileInquiryBar } from "@/components/public/mobile-inquiry-bar";
import { Prose } from "@/components/public/prose";
import { PrintButton } from "@/components/public/print-button";
import { RecentlyViewed } from "@/components/public/recently-viewed";
import { SpecList } from "@/components/public/spec-list";
import { ProductPager } from "@/components/public/product-pager";
import type { CollectionPager } from "@/lib/catalog";
import { CopyReference } from "@/components/public/copy-reference";
import { SalesSummary } from "@/components/public/sales-summary";
import { SizeGuide } from "@/components/public/size-guide";
import { sizeGuideFor } from "@/lib/size-guide";
import { parseVideo } from "@/lib/video";

/** Product detail layout shared by the public page and the staff preview (`isPreview`: drafts are never recorded as viewed). */
export function ProductDetailView({ product, settings, related, pager = null, isPreview = false }: { product: ProductDetail; settings: PublicSettings; related: ProductCard[]; pager?: CollectionPager<ProductCard> | null; isPreview?: boolean }) {
  const whatsapp = settings.preferences.whatsapp_inquiries ? normaliseWhatsApp(settings.business.whatsapp) : null;
  const whatsappText = encodeURIComponent(`Hello ${settings.business.name}, I would like to ask about ${product.name} (Ref. ${product.sku}): ${absoluteUrl(`/products/${product.slug}`)}`);

  const details: { title: string; body: string }[] = [
    { title: "Craftsmanship", body: product.craftsmanshipNotes },
    { title: "Care instructions", body: product.careInstructions },
    { title: "Customisation", body: product.customizationAvailable ? product.customizationNotes || "This piece can be adapted on request. Describe the changes you would like in your inquiry." : "" },
  ].filter((d) => d.body.trim());
  const sizeGuide = sizeGuideFor(product.categoryTrail.map((c) => c.slug), product.name);

  return (
    <>
      <div className="site-container pt-6 pb-[var(--spacing-section)] md:pt-8 print:p-0">
        <div className="mb-6 hidden border-b border-charcoal pb-3 print:flex print:items-end print:justify-between">
          <div>
            <p className="font-serif text-2xl text-charcoal">{settings.business.name}</p>
            <p className="text-xs tracking-[0.18em] text-stone uppercase">Product specification sheet</p>
          </div>
          <p className="text-right text-xs text-iron">
            {absoluteUrl(`/products/${product.slug}`)}
            {settings.business.email && <><br />{settings.business.email}</>}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 print:hidden">
          <Breadcrumbs
            items={[
              { name: "Collections", href: "/collections" },
              ...product.categoryTrail.map((c) => ({ name: c.name, href: `/collections/${c.slug}` })),
              { name: product.name, href: `/products/${product.slug}` },
            ]}
          />
          {pager && product.category && <ProductPager pager={pager} collection={product.category.name} />}
        </div>

        <div className="mt-8 grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16 print:mt-0 print:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] print:gap-8 print:text-[0.92rem]">
          <ProductGallery images={product.images} productName={product.name} video={parseVideo(product.videoUrl)} />

          <div>
            {product.category && (
              <Link href={`/collections/${product.category.slug}`} className="eyebrow inline-flex min-h-6 items-center hover:underline">
                {product.category.name}
              </Link>
            )}
            <h1 className="mt-3 font-serif text-[clamp(2rem,1.5rem+2vw,3rem)] leading-[1.1] font-medium text-charcoal print:text-[2rem]">{product.name}</h1>
            <p className="mt-3 text-sm tracking-wide text-stone">
              Reference <span className="font-medium text-charcoal">{product.sku}</span>
              <CopyReference reference={product.sku} />
            </p>
            {product.shortDescription && <p className="mt-6 text-[1.08rem] leading-[1.75] text-iron print:mt-4 print:text-base print:leading-relaxed">{product.shortDescription}</p>}
            <SalesSummary sales={product.sales} />

            <div id="product-actions" className="mt-8 flex flex-wrap items-center gap-3 print:hidden">
              <a href="#inquire" className="btn-primary">
                Inquire About This Product
              </a>
              {whatsapp && (
                <a href={`https://wa.me/${whatsapp}?text=${whatsappText}`} target="_blank" rel="noopener noreferrer" className="btn-outline">
                  <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
                </a>
              )}
              <InquiryListButton item={inquiryItemFor(product)} />
            </div>
            <div className="mt-1 flex flex-wrap gap-x-6 print:hidden">
              <ShareButton title={product.name} path={`/products/${product.slug}`} />
              <PrintButton />
            </div>

            {product.specs.length > 0 && <SpecList specs={product.specs} />}

            {product.description && (
              <section aria-labelledby="desc-heading" className="mt-10 print:mt-6">
                <h2 id="desc-heading" className="text-[0.72rem] font-semibold tracking-[0.2em] text-charcoal uppercase">
                  About this piece
                </h2>
                <Prose markdown={product.description} className="mt-4" />
              </section>
            )}

            {details.map((d) => (
              <details key={d.title} className="group mt-4 print:hidden border-b border-line first-of-type:mt-10 first-of-type:border-t">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-medium text-charcoal">
                  {d.title}
                  <span aria-hidden className="text-lg text-bronze transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <Prose markdown={d.body} className="pb-5 text-[0.95rem]" />
              </details>
            ))}
            {sizeGuide && <SizeGuide kind={sizeGuide} />}
            {/* Closed <details> print empty, so the spec sheet gets an always-open copy. */}
            {details.map((d) => (
              <section key={d.title} className="mt-6 hidden print:mt-5 print:block">
                <h2 className="text-[0.72rem] font-semibold tracking-[0.2em] text-charcoal uppercase">{d.title}</h2>
                <Prose markdown={d.body} className="mt-2 text-[0.95rem]" />
              </section>
            ))}

            <p className="mt-8 text-xs leading-relaxed text-stone print:mt-5">
              Each piece is forged by hand; small variations in size, texture and tone are part of its character.
            </p>
          </div>
        </div>
      </div>

      <section id="inquire" aria-labelledby="inquire-heading" className="scroll-mt-24 print:hidden border-y border-line bg-soft-white">
        <div className="site-container grid gap-10 py-[var(--spacing-section)] lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <div>
            <p className="eyebrow mb-3">Inquiry</p>
            <h2 id="inquire-heading" className="heading-title">
              Ask about {product.name}
            </h2>
            <p className="mt-4 leading-relaxed text-stone">
              Tell us what you need — a single piece, a wholesale quantity or a variation. We reply to every inquiry by email.
            </p>
          </div>
          <InquiryForm defaultType="product" productName={product.name} productReference={product.sku} />
        </div>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="site-container py-[var(--spacing-section)] print:hidden">
          <h2 id="related-heading" className="heading-title mb-10">
            Related pieces
          </h2>
          <ProductGrid products={related} />
        </section>
      )}
      {!isPreview && <RecentlyViewed current={inquiryItemFor(product)} className={cn("site-container pb-[var(--spacing-section)]", related.length === 0 && "pt-[var(--spacing-section)]")} />}
      <MobileInquiryBar item={inquiryItemFor(product)} actionsId="product-actions" formId="inquire" />
    </>
  );
}
