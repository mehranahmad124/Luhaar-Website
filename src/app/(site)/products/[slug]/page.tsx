import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { findRedirect, getProductBySlug, getRelatedProducts, getSettings } from "@/lib/data/public";
import { buildMetadata, notFoundMetadata } from "@/lib/seo/metadata";
import { productJsonLd } from "@/lib/seo/jsonld";
import { JsonLd } from "@/components/public/json-ld";
import { ProductDetailView } from "@/components/public/product-detail-view";

type Params = Promise<{ slug: string }>;
export const revalidate = 900;

/** Rendered on first request, then cached and revalidated (ISR); nothing is prebuilt. */
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const [settings, product] = await Promise.all([getSettings(), getProductBySlug(slug)]);
  if (!product) return notFoundMetadata(settings);
  return buildMetadata({
    settings,
    title: product.seoTitle || `${product.name}${product.category ? ` — ${product.category.name}` : ""}`,
    description: product.seoDescription || product.shortDescription || product.description,
    path: `/products/${product.slug}`,
    canonical: product.canonicalUrl,
    image: product.seoImage ?? product.image,
    noindex: product.noindex,
  });
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [settings, product] = await Promise.all([getSettings(), getProductBySlug(slug)]);
  if (!product) {
    const redirect = await findRedirect(`/products/${slug}`);
    if (redirect) permanentRedirect(redirect.destination);
    notFound();
  }
  const related = await getRelatedProducts(product.id, product.primaryCategoryId, 4);
  return (
    <>
      <ProductDetailView product={product} settings={settings} related={related} />
      <JsonLd data={productJsonLd(product, settings.business.name)} />
    </>
  );
}
