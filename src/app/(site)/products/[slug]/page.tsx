import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { findRedirect, getProductBySlug, getRelatedProducts, getSettings, searchProducts } from "@/lib/data/public";
import { collectionPager } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo/metadata";
import { productDescription } from "@/lib/seo/descriptions";
import { productJsonLd, productVideoJsonLd } from "@/lib/seo/jsonld";
import { parseVideo } from "@/lib/video";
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
  if (!product) return {};
  return buildMetadata({
    settings,
    title: product.seoTitle || `${product.name}${product.category ? ` — ${product.category.name}` : ""}`,
    description: product.seoDescription || productDescription(product, settings.business.location),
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
  const [related, collection] = await Promise.all([
    getRelatedProducts(product.id, product.primaryCategoryId, 4),
    // The collection in its catalogue order, for Previous / Next (the search returns at most 100).
    product.category ? searchProducts({ categorySlug: product.category.slug, sort: settings.preferences.default_sort, page: 1, perPage: 100 }) : null,
  ]);
  const pager = collection ? collectionPager(collection.items, product.id) : null;
  const video = parseVideo(product.videoUrl);
  const videoLd = video ? productVideoJsonLd(product, video) : null;
  return (
    <>
      <ProductDetailView product={product} settings={settings} related={related} pager={pager} />
      <JsonLd data={productJsonLd(product, settings.business.name)} />
      {videoLd && <JsonLd data={videoLd} />}
    </>
  );
}
