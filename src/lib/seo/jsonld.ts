import { absoluteUrl } from "@/lib/env";
import { schemaAvailability } from "@/lib/sales";
import { mediaUrl } from "@/lib/media";
import type { ProductDetail, PublicSettings } from "@/lib/types";
import type { VideoSource } from "@/lib/video";
import { stripMarkdown, truncate } from "@/lib/utils";

export function organizationJsonLd(settings: PublicSettings) {
  const { business, social, logo } = settings;
  const sameAs = social.map((s) => s.url).filter((u) => u.startsWith("https://"));
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: business.name,
    url: absoluteUrl("/"),
    ...(business.description && { description: business.description }),
    ...(business.email && { email: business.email }),
    ...(business.phone && { telephone: business.phone }),
    ...(logo && !logo.isPlaceholder && { logo: absoluteUrl(mediaUrl(logo.path)) }),
    ...(business.location && { address: { "@type": "PostalAddress", addressLocality: business.location.split(",")[0]?.trim(), addressCountry: "PK" } }),
    ...(sameAs.length > 0 && { sameAs }),
  };
}

export function breadcrumbJsonLd(items: { name: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.href),
    })),
  };
}

/**
 * Product structured data. An offer (price, currency, availability) is included only when the
 * price is shown on the website; no reviews or ratings are ever invented. Only filled-in fields appear.
 */
export function productJsonLd(product: ProductDetail, brandName: string, countryCode = "PK") {
  const material = product.specs.find((s) => s.key === "material")?.value;
  const weight = product.specs.find((s) => s.key === "weight")?.value;
  const color = product.specs.find((s) => s.key === "colour")?.value;
  const images = product.images.filter((i) => !i.isPlaceholder).map((i) => absoluteUrl(mediaUrl(i.path)));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    mpn: product.sku,
    url: absoluteUrl(`/products/${product.slug}`),
    description: truncate(stripMarkdown(product.shortDescription || product.description), 500),
    brand: { "@type": "Brand", name: brandName },
    ...(product.category && { category: product.category.name }),
    ...(images.length > 0 && { image: images }),
    ...(material && { material }),
    ...(color && { color }),
    ...(weight && { weight }),
    manufacturer: { "@type": "Organization", name: brandName, url: absoluteUrl("/") },
    countryOfOrigin: { "@type": "Country", name: countryCode },
    ...(product.sales?.price && {
      offers: {
        "@type": "Offer",
        price: product.sales.price.amount.toFixed(2),
        priceCurrency: product.sales.price.currency,
        availability: schemaAvailability(product.sales.availability),
        url: absoluteUrl(`/products/${product.slug}`),
        ...(product.sales.minOrderQty && { eligibleQuantity: { "@type": "QuantitativeValue", minValue: product.sales.minOrderQty, unitText: "pieces" } }),
      },
    }),
    ...(product.specs.length > 0 && {
      additionalProperty: product.specs.map((s) => ({ "@type": "PropertyValue", name: s.label, value: s.value })),
    }),
  };
}

/** Home page only: tells search engines the site's name, shown above results. */
export function websiteJsonLd(settings: PublicSettings) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: settings.business.name,
    url: absoluteUrl("/"),
    ...(settings.business.description && { description: settings.business.description }),
    inLanguage: settings.preferences.language || "en",
    publisher: { "@type": "Organization", name: settings.business.name, url: absoluteUrl("/") },
  };
}

/** The pieces listed on a catalogue page, in the order shown (summary-page carousel markup). */
export function itemListJsonLd(products: { name: string; slug: string }[], offset = 0) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: offset + i + 1,
      url: absoluteUrl(`/products/${p.slug}`),
      name: p.name,
    })),
  };
}

/**
 * VideoObject for a product video, so it can appear in Google's video results. Google needs a
 * thumbnail: the video's own still, or the product's main photograph.
 */
export function productVideoJsonLd(product: ProductDetail, video: VideoSource) {
  const thumbnail = video.poster ?? (product.image && !product.image.isPlaceholder ? absoluteUrl(mediaUrl(product.image.path)) : null);
  if (!thumbnail) return null;
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: `${product.name} — video`,
    description: truncate(stripMarkdown(product.shortDescription || product.description || product.name), 300),
    thumbnailUrl: [thumbnail],
    uploadDate: product.updatedAt,
    ...(video.kind === "file" ? { contentUrl: video.src } : { embedUrl: video.embedUrl }),
    url: absoluteUrl(`/products/${product.slug}`),
  };
}
