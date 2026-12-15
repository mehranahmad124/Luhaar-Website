import type { SalesDetails } from "@/lib/sales";
/** Shared domain types used by both the public site and the admin portal. */

export type ContentStatus = "draft" | "published" | "archived";
export type InquiryType = "general" | "product" | "wholesale" | "distribution" | "custom_forging";
export type InquiryStatus = "new" | "read" | "in_progress" | "replied" | "completed" | "archived" | "spam";
export type DeliveryStatus = "pending" | "sent" | "failed" | "not_configured" | "skipped";
export type MeasureUnit = "mm" | "cm" | "in" | "g" | "kg";

export const INQUIRY_TYPES: { value: InquiryType; label: string }[] = [
  { value: "general", label: "General Inquiry" },
  { value: "product", label: "Product Inquiry" },
  { value: "wholesale", label: "Wholesale Inquiry" },
  { value: "distribution", label: "Distribution Inquiry" },
  { value: "custom_forging", label: "Custom Forging Inquiry" },
];

export const INQUIRY_STATUSES: { value: InquiryStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "read", label: "Read" },
  { value: "in_progress", label: "In Progress" },
  { value: "replied", label: "Replied" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
  { value: "spam", label: "Spam" },
];

export interface MediaImage {
  id: string;
  path: string;
  alt: string;
  width: number | null;
  height: number | null;
  focalX: number;
  focalY: number;
  isPlaceholder: boolean;
}

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  description: string;
  parentId: string | null;
  displayOrder: number;
  isFeatured: boolean;
  cover: MediaImage | null;
  seoTitle: string | null;
  seoDescription: string | null;
  seoImage: MediaImage | null;
  noindex: boolean;
  updatedAt: string;
}

export interface ProductSpec {
  key: string;
  label: string;
  value: string;
}

export interface ProductCard {
  id: string;
  name: string;
  sku: string;
  slug: string;
  category: { name: string; slug: string } | null;
  image: MediaImage | null;
  isNewArrival: boolean;
}

export interface ProductDetail extends ProductCard {
  shortDescription: string;
  description: string;
  craftsmanshipNotes: string;
  careInstructions: string;
  customizationAvailable: boolean;
  customizationNotes: string;
  images: MediaImage[];
  specs: ProductSpec[];
  tags: string[];
  categoryTrail: { name: string; slug: string }[];
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  /** YouTube or Cloudinary video link (see lib/video.ts), or null. */
  videoUrl: string | null;
  /** Availability, minimum order, lead time and the price (only when shown on the website). */
  sales: SalesDetails;
  seoImage: MediaImage | null;
  noindex: boolean;
  primaryCategoryId: string | null;
  updatedAt: string;
}

export interface PageSection {
  heading: string;
  body: string;
  media_id: string | null;
  /** YouTube or Cloudinary video shown in place of the image (which becomes its cover). */
  video_url?: string;
}

export interface PublicPage {
  id: string;
  systemKey: string | null;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  sections: (PageSection & { media: MediaImage | null })[];
  featured: MediaImage | null;
  gallery: MediaImage[];
  seoTitle: string | null;
  seoDescription: string | null;
  seoImage: MediaImage | null;
  noindex: boolean;
  updatedAt: string;
}

export interface NavItem {
  id: string;
  label: string;
  url: string;
  openInNewTab: boolean;
  children: NavItem[];
}

export interface SocialLink {
  platform: string;
  url: string;
}

export interface BusinessSettings {
  name: string;
  tagline: string;
  description: string;
  email: string;
  phone: string;
  whatsapp: string;
  location: string;
  hours: string;
}

export interface BrandColors {
  parchment: string;
  sandstone: string;
  bronze: string;
  iron: string;
  charcoal: string;
  white: string;
}

export interface BrandingSettings {
  logo_media_id: string | null;
  alt_logo_media_id: string | null;
  favicon_media_id: string | null;
  colors: BrandColors;
  heading_font: "cormorant" | "cinzel";
}

export interface PreferenceSettings {
  language: string;
  timezone: string;
  products_per_page: number;
  default_sort: ProductSort;
  maintenance_mode: boolean;
  maintenance_message: string;
  copyright_text: string;
  default_share_image_id: string | null;
  whatsapp_inquiries: boolean;
  /** Floating "Chat with us" WhatsApp button on every page. */
  whatsapp_float?: boolean;
  /** Site-wide message strip above the header; empty text hides it. */
  announcement_text?: string;
  announcement_link_label?: string;
  announcement_link_href?: string;
  /** Homepage section designs chosen in Admin → Layout (missing = the original look). */
  homepage_designs?: Partial<Record<string, string>>;
}

export interface SeoSettings {
  title_template: string;
  default_title: string;
  default_description: string;
  google_site_verification: string;
  auto_redirect_on_slug_change: boolean;
}

export interface AnalyticsSettings {
  first_party_enabled: boolean;
  ga_measurement_id: string;
}

export interface InquirySettings {
  recipient_email: string;
  notify_on_new: boolean;
  send_acknowledgment: boolean;
  acknowledgment_subject: string;
  acknowledgment_body: string;
}

export interface PublicSettings {
  business: BusinessSettings;
  social: SocialLink[];
  branding: BrandingSettings;
  preferences: PreferenceSettings;
  seo: SeoSettings;
  analytics: AnalyticsSettings;
  logo: MediaImage | null;
  /** Light version of the logo for dark backgrounds (the footer). */
  lightLogo: MediaImage | null;
  shareImage: MediaImage | null;
}

export type ProductSort = "featured" | "newest" | "name_asc" | "name_desc" | "relevance";

export const PRODUCT_SORTS: { value: ProductSort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "name_asc", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
];

/* ─── Homepage ─────────────────────────────────────────────────────────── */
export type HomepageSectionType =
  | "hero"
  | "collections"
  | "introduction"
  | "featured_products"
  | "craftsmanship"
  | "custom_forging"
  | "highlights"
  | "new_arrivals"
  | "testimonials"
  | "cta_banner";

export interface CtaLink {
  label: string;
  href: string;
}

export interface HeroContent {
  heading: string;
  description: string;
  primary_cta: CtaLink;
  secondary_cta: CtaLink;
  desktop_media_id: string | null;
  mobile_media_id: string | null;
  /** For images that already contain text or a logo: show them uncropped, with the heading below. */
  text_below_image?: boolean;
  /** Cloudinary video played muted and looping behind the heading (the image shows until it plays). */
  background_video_url?: string;
}
export interface CollectionsContent {
  heading: string;
  intro: string;
  category_ids: string[];
}
export interface IntroductionContent {
  eyebrow: string;
  heading: string;
  body: string;
  media_id: string | null;
  /** YouTube or Cloudinary video shown in place of the image (which becomes its cover). */
  video_url?: string;
  link_label: string;
  link_href: string;
}
export interface FeaturedProductsContent {
  heading: string;
  intro: string;
  product_ids: string[];
  limit: number;
}
export interface CraftsmanshipContent {
  heading: string;
  intro: string;
  steps: { title: string; body: string; media_id: string | null }[];
  link_label: string;
  link_href: string;
}
export interface CustomForgingContent {
  heading: string;
  body: string;
  cta: CtaLink;
  media_id: string | null;
}

export const HIGHLIGHT_ICONS = ["hammer", "globe", "truck", "package", "shield", "ruler", "handshake", "star"] as const;
export type HighlightIcon = (typeof HIGHLIGHT_ICONS)[number];
export interface HighlightsContent {
  items: { icon: HighlightIcon; title: string; body: string }[];
}
export interface NewArrivalsContent {
  heading: string;
  intro: string;
  limit: number;
}
export interface TestimonialsContent {
  heading: string;
  intro: string;
  /** rating: 1–5 stars (older content without it shows 5). verified: shows a "Verified buyer" tag. */
  items: { quote: string; name: string; detail: string; rating?: number; verified?: boolean }[];
}
export interface CtaBannerContent {
  eyebrow: string;
  heading: string;
  body: string;
  cta: CtaLink;
  media_id: string | null;
}

export type HomepageSection =
  | { id: string; type: "hero"; position: number; is_enabled: boolean; content: HeroContent }
  | { id: string; type: "collections"; position: number; is_enabled: boolean; content: CollectionsContent }
  | { id: string; type: "introduction"; position: number; is_enabled: boolean; content: IntroductionContent }
  | { id: string; type: "featured_products"; position: number; is_enabled: boolean; content: FeaturedProductsContent }
  | { id: string; type: "craftsmanship"; position: number; is_enabled: boolean; content: CraftsmanshipContent }
  | { id: string; type: "custom_forging"; position: number; is_enabled: boolean; content: CustomForgingContent }
  | { id: string; type: "highlights"; position: number; is_enabled: boolean; content: HighlightsContent }
  | { id: string; type: "new_arrivals"; position: number; is_enabled: boolean; content: NewArrivalsContent }
  | { id: string; type: "testimonials"; position: number; is_enabled: boolean; content: TestimonialsContent }
  | { id: string; type: "cta_banner"; position: number; is_enabled: boolean; content: CtaBannerContent };

export const HOMEPAGE_SECTION_LABELS: Record<HomepageSectionType, string> = {
  hero: "Hero banner",
  collections: "Product collections",
  introduction: "Brand introduction",
  featured_products: "Featured products",
  craftsmanship: "Our craftsmanship",
  custom_forging: "Custom forging & inquiries",
  highlights: "Highlights strip",
  new_arrivals: "New arrivals",
  testimonials: "Customer testimonials",
  cta_banner: "Promo banner",
};
