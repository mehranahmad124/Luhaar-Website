import type { CtaBannerContent, HighlightsContent, HomepageSection, HomepageSectionType, NewArrivalsContent, TestimonialsContent } from "@/lib/types";

/** Every homepage section type, in the order of the default (Classic) layout. */
export const HOMEPAGE_SECTION_TYPES = [
  "hero",
  "collections",
  "introduction",
  "featured_products",
  "craftsmanship",
  "custom_forging",
  "highlights",
  "new_arrivals",
  "testimonials",
  "cta_banner",
] as const satisfies readonly HomepageSectionType[];

/** Starting content for the sections added after launch (kept in step with the migration that adds them). */
export const NEW_SECTION_DEFAULTS: {
  highlights: HighlightsContent;
  new_arrivals: NewArrivalsContent;
  testimonials: TestimonialsContent;
  cta_banner: CtaBannerContent;
} = {
  highlights: {
    items: [
      { icon: "hammer", title: "Forged by hand", body: "Every piece shaped at the anvil in Sialkot." },
      { icon: "globe", title: "Worldwide shipping", body: "We pack and ship to buyers in every country." },
      { icon: "ruler", title: "Custom sizes", body: "Pieces made to your measurements." },
      { icon: "handshake", title: "Wholesale welcome", body: "Pricing for retailers and distributors." },
    ],
  },
  new_arrivals: { heading: "New Arrivals", intro: "The latest pieces from the forge.", limit: 4 },
  testimonials: {
    heading: "What Our Buyers Say",
    intro: "",
    items: [
      { quote: "Replace this with a real review from one of your customers.", name: "Customer name", detail: "City, Country", rating: 5, verified: false },
    ],
  },
  cta_banner: {
    eyebrow: "Made to order",
    heading: "Have a piece in mind?",
    body: "Share a sketch or an idea and we will forge it for you.",
    cta: { label: "Start a Custom Order", href: "/custom-forging" },
    media_id: null,
  },
};

/** What each section shows, for the admin layout details. */
export const SECTION_DESCRIPTIONS: Record<HomepageSectionType, string> = {
  hero: "Large banner image with your main heading and two buttons.",
  collections: "Picture cards for your product categories.",
  introduction: "Your brand story beside an image or video.",
  featured_products: "A grid of hand-picked or featured products.",
  craftsmanship: "Dark band showing the steps of your process.",
  custom_forging: "Invitation to send a custom or wholesale inquiry.",
  highlights: "A strip of up to four selling points with icons.",
  new_arrivals: "Your most recently added products, automatically.",
  testimonials: "Quotes from customers, as review cards.",
  cta_banner: "Dark full-width banner with one call-to-action button.",
};

export interface LayoutTemplate {
  id: string;
  name: string;
  description: string;
  /** Who the layout suits, shown in the admin details panel. */
  bestFor: string;
  /** Sections shown, top to bottom. Every other section is hidden (its content is kept). */
  sections: HomepageSectionType[];
}

export const LAYOUT_TEMPLATES: LayoutTemplate[] = [
  {
    id: "classic",
    name: "Classic (default)",
    description: "The original Craftvik homepage: collections first, then your story and process.",
    bestFor: "A balanced homepage for every visitor.",
    sections: ["hero", "collections", "introduction", "featured_products", "craftsmanship", "custom_forging"],
  },
  {
    id: "showroom",
    name: "Showroom",
    description: "Shop-first, like a store: highlights, products and new arrivals near the top, reviews and a promo banner.",
    bestFor: "Showing off lots of products and new pieces, like an online store.",
    sections: ["hero", "highlights", "featured_products", "collections", "new_arrivals", "cta_banner", "testimonials", "custom_forging"],
  },
  {
    id: "heritage",
    name: "Heritage Story",
    description: "Leads with your story and craft, then the pieces and what buyers say.",
    bestFor: "Building trust with buyers who care how pieces are made.",
    sections: ["hero", "introduction", "craftsmanship", "collections", "featured_products", "testimonials", "custom_forging"],
  },
  {
    id: "trade",
    name: "Wholesale & Trade",
    description: "For importers and retailers: highlights, collections and a clear route to an inquiry.",
    bestFor: "Wholesale buyers, importers and distributors.",
    sections: ["hero", "highlights", "collections", "featured_products", "cta_banner", "testimonials", "custom_forging"],
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Just the essentials: hero, collections, featured pieces and the inquiry invitation.",
    bestFor: "A short, fast page with less to scroll.",
    sections: ["hero", "collections", "featured_products", "custom_forging"],
  },
];

/**
 * Applies a template: its sections in its order and shown, then every other section hidden.
 * Content is never changed, so switching back restores the earlier look.
 */
export function applyLayoutTemplate(sections: HomepageSection[], template: LayoutTemplate): HomepageSection[] {
  const byType = new Map(sections.map((s) => [s.type, s]));
  const shown = template.sections.flatMap((t) => {
    const s = byType.get(t);
    return s ? [{ ...s, is_enabled: true }] : [];
  });
  const hidden = sections.filter((s) => !template.sections.includes(s.type)).map((s) => ({ ...s, is_enabled: false }));
  return [...shown, ...hidden].map((s, position) => ({ ...s, position }) as HomepageSection);
}

/** The template the current order and visibility match, if any. */
export function matchingLayoutTemplate(sections: HomepageSection[]): LayoutTemplate | undefined {
  const visible = sections.filter((s) => s.is_enabled).map((s) => s.type);
  return LAYOUT_TEMPLATES.find((t) => {
    const available = t.sections.filter((type) => sections.some((s) => s.type === type));
    return available.length === visible.length && available.every((type, i) => visible[i] === type);
  });
}

/** Section types this database has no row for yet (the migration adding them has not been run). */
export function missingSectionTypes(sections: HomepageSection[]): HomepageSectionType[] {
  return HOMEPAGE_SECTION_TYPES.filter((t) => !sections.some((s) => s.type === t));
}
