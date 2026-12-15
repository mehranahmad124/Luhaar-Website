import { DEFAULT_SALES } from "@/lib/sales";
import "server-only";
import type { CategorySummary, HomepageSection, MediaImage, ProductCard, ProductDetail, PublicPage } from "@/lib/types";
import { NEW_SECTION_DEFAULTS } from "@/lib/homepage-layouts";
import { DEFAULT_ANALYTICS, DEFAULT_BRANDING, DEFAULT_BUSINESS, DEFAULT_PREFERENCES, DEFAULT_SEO } from "@/lib/data/defaults";
import type { PublicSource } from "@/lib/data/source";

/**
 * PREVIEW CONTENT — used only when Supabase is not configured and
 * FORGED_LORE_PREVIEW_CONTENT=true. Every product and image here is a clearly
 * labelled placeholder so the design can be reviewed and tested end-to-end.
 * Nothing in this file is presented as a real Craftvik product.
 */

const img = (id: string, file: string, alt: string, w = 1200, h = 1500): MediaImage => ({
  id,
  path: `/placeholders/${file}`,
  alt,
  width: w,
  height: h,
  focalX: 0.5,
  focalY: 0.5,
  isPlaceholder: true,
});

const now = "2026-12-13T00:00:00.000Z";

const CATS: [string, string, string, string][] = [
  ["hand-forged-knives", "Hand-Forged Knives", "Blades shaped at the anvil, each carrying the marks of its making.", "knife"],
  ["bracelets", "Bracelets", "Hand-forged iron bracelets with a quiet, weighty presence.", "bracelet"],
  ["rings", "Rings", "Iron rings formed and finished by hand.", "ring"],
  ["brooches-and-fibulae", "Brooches & Fibulae", "Cloak pins and fibulae inspired by medieval forms.", "brooch"],
  ["pendants-and-amulets", "Pendants & Amulets", "Forged pendants and amulets drawing on historical motifs.", "pendant"],
  ["viking-inspired-accessories", "Viking-Inspired Accessories", "Accessories inspired by Norse design traditions.", "bracelet"],
  ["medieval-accessories", "Medieval Accessories", "Everyday medieval-style accessories in forged iron.", "brooch"],
  ["custom-forged-pieces", "Custom-Forged Pieces", "Pieces made to a customer's brief.", "knife"],
];

const categories: CategorySummary[] = CATS.map(([slug, name, description, art], i) => ({
  id: `cat-${slug}`,
  name,
  slug,
  description,
  parentId: null,
  displayOrder: i * 10,
  isFeatured: i < 6,
  cover: img(`cat-img-${slug}`, `${art}.svg`, `Placeholder image for ${name}`, 1200, 1500),
  seoTitle: null,
  seoDescription: null,
  seoImage: null,
  noindex: false,
  updatedAt: now,
}));

const PRODUCTS: [string, string, number][] = [
  ["Placeholder Twisted Bracelet", "bracelets", 1],
  ["Placeholder Torc Bracelet", "viking-inspired-accessories", 2],
  ["Placeholder Iron Ring", "rings", 3],
  ["Placeholder Penannular Brooch", "brooches-and-fibulae", 4],
  ["Placeholder Hammer Pendant", "pendants-and-amulets", 5],
  ["Placeholder Utility Knife", "hand-forged-knives", 6],
  ["Placeholder Cloak Pin", "medieval-accessories", 7],
  ["Placeholder Seax-Style Knife", "hand-forged-knives", 8],
  ["Placeholder Spiral Ring", "rings", 9],
  ["Placeholder Knot Pendant", "pendants-and-amulets", 10],
  ["Placeholder Belt Hook", "medieval-accessories", 11],
  ["Placeholder Ring Brooch", "brooches-and-fibulae", 12],
  ["Placeholder Wrapped Bracelet", "bracelets", 13],
];

const artFor = (slug: string) => CATS.find((c) => c[0] === slug)?.[3] ?? "bracelet";

const products: ProductDetail[] = PRODUCTS.map(([name, catSlug, n]) => {
  const cat = categories.find((c) => c.slug === catSlug)!;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const images = [
    img(`p${n}-a`, `${artFor(catSlug)}.svg`, `Placeholder photograph for ${name}`),
    img(`p${n}-b`, "detail.svg", `Placeholder detail photograph for ${name}`),
    img(`p${n}-c`, "workshop.svg", "Placeholder workshop photograph", 1600, 1200),
  ];
  return {
    id: `prod-${n}`,
    name,
    sku: `FL-DEMO-${String(n).padStart(3, "0")}`,
    slug,
    isNewArrival: n % 4 === 0,
    category: { name: cat.name, slug: cat.slug },
    image: images[0]!,
    images,
    shortDescription: "Placeholder entry used to preview the catalogue layout. Replace it with a real product in the admin portal.",
    description:
      "This is **placeholder content** shown because the website is running in preview mode without a database.\n\nWhen the site is connected to Supabase, products added in the admin portal appear here with their original photographs, verified specifications and descriptions.",
    craftsmanshipNotes: "",
    careInstructions: n % 2 === 0 ? "Placeholder care text. Real care instructions are entered per product in the admin portal." : "",
    customizationAvailable: n % 3 === 0,
    customizationNotes: n % 3 === 0 ? "Placeholder customisation note." : "",
    specs: n === 1 ? [{ key: "material", label: "Material", value: "Example value — replace in admin" }] : [],
    tags: [],
    categoryTrail: [{ name: cat.name, slug: cat.slug }],
    seoTitle: null,
    seoDescription: null,
    canonicalUrl: null,
    // Local preview only: set PREVIEW_DEMO_VIDEO to a YouTube or Cloudinary link to see a product video.
    videoUrl: n === 1 ? (process.env.PREVIEW_DEMO_VIDEO ?? null) : null,
    sales: n === 1 ? { availability: "in_stock" as const, minOrderQty: 10, leadTime: "2–3 weeks", price: { amount: 45, currency: "USD" } } : DEFAULT_SALES,
    seoImage: null,
    noindex: true,
    primaryCategoryId: cat.id,
    updatedAt: now,
  };
});

const toCard = (p: ProductDetail): ProductCard => ({
  id: p.id,
  name: p.name,
  sku: p.sku,
  slug: p.slug,
  category: p.category,
  image: p.image,
  isNewArrival: p.isNewArrival,
});

const section = (heading: string, body: string) => ({ heading, body, media_id: null, media: null });

const page = (systemKey: string, title: string, slug: string, excerpt: string, sections: ReturnType<typeof section>[], body = ""): PublicPage => ({
  id: `page-${systemKey}`,
  systemKey,
  title,
  slug,
  excerpt,
  body,
  sections,
  featured: img(`page-img-${systemKey}`, "workshop.svg", "Placeholder workshop photograph", 1600, 1200),
  gallery: [],
  seoTitle: null,
  seoDescription: null,
  seoImage: null,
  noindex: true,
  updatedAt: now,
});

const pages: PublicPage[] = [
  page("about", "About Us", "about", "Hand-forged iron from Sialkot, Pakistan, made for customers around the world.", [
    section("Who we are", "Craftvik is a maker of hand-forged iron products based in Sialkot, Pakistan. We produce knives, bracelets, rings, brooches, pendants and other medieval-inspired accessories."),
    section("Our philosophy", "We believe an object made by hand should show it. The small variations left by the hammer are part of each piece's character, and we keep them."),
    section("Traditional craftsmanship", "Our work follows the traditional sequence of the forge: heating, shaping at the anvil, finishing and inspection."),
    section("What we make", "Our range covers hand-forged knives, iron jewellery, brooches and fibulae, pendants and amulets, and Viking- and medieval-inspired accessories, as well as custom pieces made to a brief."),
    section("Working with international customers", "We work with importers, wholesalers, retailers, distributors, reenactment groups, collectors and individual customers. Every inquiry is answered personally by email."),
  ]),
  page("craftsmanship", "Our Craftsmanship", "craftsmanship", "How a Craftvik piece is made, from raw material to final inspection.", [
    section("Material selection", "Each piece starts with choosing iron or steel suited to what it will become."),
    section("Traditional forging", "The metal is heated in the forge until it can be worked, then drawn out and formed with hammer and anvil."),
    section("Shaping", "Twists, curves, terminals and details are shaped by hand, one heat at a time."),
    section("Finishing", "Surfaces are cleaned, refined and given their final finish."),
    section("Inspection", "Every piece is checked by hand before it is packed."),
    section("Handmade characteristics", "Because each piece is forged individually, small differences in size, texture and tone are normal. They are a sign of handwork, not a defect."),
    section("Caring for forged iron", "Keep iron dry and store it away from damp. Wipe it after handling and apply a light coat of oil or wax from time to time to protect the surface."),
  ]),
  page("custom_forging", "Custom Forging", "custom-forging", "Have a piece in mind? Share your idea and we will tell you what is possible.", [
    section("Adapting an existing design", "Ask for a different size, finish or detail on a piece from our collections. Include the product reference if you have it."),
    section("A new piece from your brief", "Describe the object, its intended use and any historical references you are working from."),
    section("Orders for retailers and groups", "Retailers, distributors and reenactment groups can request pieces in quantity. Tell us the quantity you have in mind."),
  ], "Send us a description, a sketch or a reference image, along with any sizes and the quantity you need. We review every request individually and reply by email to discuss feasibility, materials and next steps."),
  page("contact", "Contact Us", "contact", "Questions, product inquiries, wholesale and custom requests: we reply to every message by email.", []),
  page("faq", "Frequently Asked Questions", "faq", "Answers to common questions about our products and how to work with us.", [
    section("Can I buy directly on this website?", "No. This website is a catalogue. To ask about a piece, use the inquiry button on its page or our contact form, and we will reply by email."),
    section("Do you work with wholesalers and retailers?", "Yes. Choose \"Wholesale Inquiry\" or \"Distribution Inquiry\" on the contact form and tell us about your business and the products you are interested in."),
    section("Can you make a custom piece?", "Send us your idea through the Custom Forging page. We review each request and reply to confirm what is possible."),
    section("Why does my piece look slightly different from the photograph?", "Every piece is forged by hand, so small variations in shape, texture and tone are expected."),
    section("How should I care for forged iron?", "Keep it dry, wipe it after use and apply a thin layer of oil or wax occasionally to protect the surface from rust."),
  ]),
  page("privacy_policy", "Privacy Policy", "privacy-policy", "How Craftvik collects and uses information submitted through this website.", [],
    "## Information we collect\n\nWhen you send an inquiry we collect the details you enter in the form.\n\n## How we use it\n\nWe use inquiry details only to reply to you.\n\n*Preview content. The full policy is managed in the admin portal.*"),
];

const homepage: HomepageSection[] = [
  { id: "h1", type: "hero", position: 10, is_enabled: true, content: {
    heading: "Tradition Forged in Iron",
    description: "Discover authentic hand-forged iron creations inspired by medieval heritage and shaped through traditional craftsmanship.",
    primary_cta: { label: "Explore Collections", href: "/collections" },
    secondary_cta: { label: "Get in Touch", href: "/contact" },
    desktop_media_id: "hero-desktop", mobile_media_id: "hero-mobile" } },
  { id: "h2", type: "collections", position: 20, is_enabled: true, content: { heading: "The Collections", intro: "Explore our hand-forged iron, piece by piece.", category_ids: [] } },
  { id: "h3", type: "introduction", position: 30, is_enabled: true, content: {
    eyebrow: "Craftvik", heading: "Made at the anvil, not on a production line",
    body: "Craftvik makes iron pieces by hand in Sialkot, Pakistan. Each knife, bracelet, ring and brooch is heated, shaped and finished individually, so no two are exactly alike. We take our inspiration from medieval and Norse forms, and we make them to be worn, carried and used.",
    media_id: "intro-img", link_label: "About Craftvik", link_href: "/about" } },
  { id: "h4", type: "featured_products", position: 40, is_enabled: true, content: { heading: "Featured Pieces", intro: "", product_ids: [], limit: 8 } },
  { id: "h5", type: "craftsmanship", position: 50, is_enabled: true, content: {
    heading: "Our Craftsmanship", intro: "Every piece passes through the same patient sequence of work.",
    steps: [
      { title: "Heat", body: "Iron is brought to working temperature in the forge.", media_id: "step-1" },
      { title: "Forge", body: "The piece is drawn out and shaped with hammer and anvil.", media_id: "step-2" },
      { title: "Finish", body: "Edges, surfaces and details are refined by hand.", media_id: "step-3" },
      { title: "Inspect", body: "Each piece is checked before it leaves the workshop.", media_id: "step-4" },
    ], link_label: "Discover the process", link_href: "/craftsmanship" } },
  { id: "h6", type: "custom_forging", position: 60, is_enabled: true, content: {
    heading: "Custom forging & international inquiries",
    body: "Importers, wholesalers, retailers, distributors and individual customers are welcome to contact us. Tell us what you are looking for, from a single custom piece to a regular order, and we will reply with what is possible.",
    cta: { label: "Discuss Your Requirements", href: "/custom-forging" }, media_id: null } },
  // Added hidden, as on a real database after the migration that adds them.
  { id: "h7", type: "highlights", position: 70, is_enabled: false, content: NEW_SECTION_DEFAULTS.highlights },
  { id: "h8", type: "new_arrivals", position: 80, is_enabled: false, content: NEW_SECTION_DEFAULTS.new_arrivals },
  { id: "h9", type: "testimonials", position: 90, is_enabled: false, content: NEW_SECTION_DEFAULTS.testimonials },
  { id: "h10", type: "cta_banner", position: 100, is_enabled: false, content: NEW_SECTION_DEFAULTS.cta_banner },
];

const mediaIndex = new Map<string, MediaImage>([
  ["hero-desktop", img("hero-desktop", "hero.svg", "Placeholder hero image — replace with workshop or product photography", 2520, 1080)],
  ["hero-mobile", img("hero-mobile", "hero-mobile.svg", "Placeholder hero image — replace with workshop or product photography", 1080, 1350)],
  ["intro-img", img("intro-img", "workshop.svg", "Placeholder workshop photograph", 1600, 1200)],
  ["step-1", img("step-1", "detail.svg", "Placeholder process photograph", 1200, 1500)],
  ["step-2", img("step-2", "workshop.svg", "Placeholder process photograph", 1600, 1200)],
  ["step-3", img("step-3", "detail.svg", "Placeholder process photograph", 1200, 1500)],
  ["step-4", img("step-4", "workshop.svg", "Placeholder process photograph", 1600, 1200)],
]);

function matches(p: ProductDetail, q: string) {
  const hay = `${p.name} ${p.sku} ${p.category?.name ?? ""} ${p.shortDescription}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

export const previewSource: PublicSource = {
  async getSettings() {
    return {
      business: DEFAULT_BUSINESS,
      social: [],
      branding: DEFAULT_BRANDING,
      preferences: { ...DEFAULT_PREFERENCES, products_per_page: 12 },
      seo: DEFAULT_SEO,
      analytics: { ...DEFAULT_ANALYTICS, first_party_enabled: false },
      logo: null,
      lightLogo: null,
      shareImage: null,
    };
  },
  async getCategories() {
    return categories;
  },
  async getNavigation(cats) {
    const leaf = (id: string, label: string, url: string) => ({ id, label, url, openInNewTab: false, children: [] });
    return {
      main: [
        leaf("n1", "Home", "/"),
        leaf("n2", "About Us", "/about"),
        { ...leaf("n3", "Collections", "/collections"), children: cats.map((c) => leaf(c.id, c.name, `/collections/${c.slug}`)) },
        leaf("n4", "Craftsmanship", "/craftsmanship"),
        leaf("n5", "Custom Forging", "/custom-forging"),
        leaf("n6", "Contact", "/contact"),
      ],
      footer: [
        leaf("f1", "About Us", "/about"),
        leaf("f2", "Collections", "/collections"),
        leaf("f3", "Craftsmanship", "/craftsmanship"),
        leaf("f4", "Custom Forging", "/custom-forging"),
        leaf("f5", "FAQ", "/faq"),
        leaf("f6", "Contact", "/contact"),
      ],
    };
  },
  async searchProducts({ query, categorySlug, sort, page, perPage }) {
    let list = products.filter((p) => (!categorySlug || p.category?.slug === categorySlug) && (!query || matches(p, query)));
    if (sort === "name_asc") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "name_desc") list = [...list].sort((a, b) => b.name.localeCompare(a.name));
    if (sort === "newest") list = [...list].reverse();
    return { items: list.slice((page - 1) * perPage, page * perPage).map(toCard), total: list.length };
  },
  async getFilterOptions(categorySlug) {
    const has = products.some((p) => p.specs.length && (!categorySlug || p.category?.slug === categorySlug));
    return has ? [{ key: "material", label: "Material", values: [{ value: "Example value — replace in admin", count: 1 }] }] : [];
  },
  async getProductBySlug(slug) {
    return products.find((p) => p.slug === slug) ?? null;
  },
  async getProductCards(ids) {
    return ids.map((id) => products.find((p) => p.id === id)).filter((p): p is ProductDetail => Boolean(p)).map(toCard);
  },
  async getFeaturedProducts(limit) {
    return products.slice(0, limit).map(toCard);
  },
  async getRelatedProducts(productId, categoryId, limit) {
    return products.filter((p) => p.primaryCategoryId === categoryId && p.id !== productId).slice(0, limit).map(toCard);
  },
  async getPage(by) {
    return pages.find((p) => ("systemKey" in by ? p.systemKey === by.systemKey : p.slug === by.slug && !p.systemKey)) ?? null;
  },
  async getHomepage() {
    return homepage.filter((s) => s.is_enabled);
  },
  async getMedia(ids) {
    const map = new Map<string, MediaImage>();
    for (const id of ids) if (id && mediaIndex.has(id)) map.set(id, mediaIndex.get(id)!);
    return map;
  },
  async findRedirect() {
    return null;
  },
  async getSitemap() {
    return { products: [], pages: [] };
  },
};
