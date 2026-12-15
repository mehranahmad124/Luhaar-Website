/**
 * Section designs: how each homepage section is arranged, chosen site-wide in Admin → Layout.
 * The first design of every group is the original Craftvik look and the default, so a site
 * that never picks anything looks exactly as before.
 */

export interface SectionDesign {
  id: string;
  name: string;
  description: string;
  /** Photo guidance shown under the design card. */
  photo: string;
}

export interface DesignGroup {
  key: DesignGroupKey;
  title: string;
  description: string;
  designs: SectionDesign[];
}

export type DesignGroupKey = "hero" | "collections" | "products" | "introduction" | "craftsmanship" | "highlights" | "testimonials" | "cta_banner" | "custom_forging";

export const DESIGN_GROUPS: DesignGroup[] = [
  {
    key: "hero",
    title: "Hero banner",
    description: "The first thing visitors see at the top of the homepage.",
    designs: [
      { id: "overlay", name: "Full-Bleed Overlay", description: "Large photo across the banner with the heading and buttons over it — the original Craftvik look.", photo: "Desktop 2400×1030px (21:9); mobile 1080×1350px (4:5). If “Show the heading below the image” is ticked, the photo shows uncropped instead." },
      { id: "split", name: "Classic Split", description: "Headline and buttons on the left, a framed photo on the right.", photo: "900×1125px (4:5 portrait) or larger." },
      { id: "centered", name: "Centered Spotlight", description: "Centred headline with a wide photo band beneath it.", photo: "2400×1050px (21:9 landscape) or larger." },
      { id: "stacked", name: "Photo on Top", description: "The whole photo, uncropped, with the headline and buttons centred underneath.", photo: "Any size — best for artwork that already has a logo or text." },
      { id: "badge", name: "Floating Card", description: "Full-bleed photo with the headline in a card floating over the corner.", photo: "1920×1200px (landscape) or larger." },
      { id: "minimal", name: "Minimal Typographic", description: "No photo — a large centred headline on a soft tinted background.", photo: "No photo needed." },
      { id: "arch", name: "Arched Window", description: "Headline beside a tall photo framed in an arched window — an old-forge doorway feel.", photo: "900×1200px (3:4 portrait) or larger." },
      { id: "diagonal", name: "Diagonal Split", description: "Text panel and photo divided by a bold diagonal edge.", photo: "1600×1200px (4:3) or larger." },
      { id: "glass", name: "Glass Card", description: "Full-bleed photo with a frosted-glass card centred over it.", photo: "1920×1200px (landscape) or larger." },
    ],
  },
  {
    key: "collections",
    title: "Product collections",
    description: "How your collection (category) cards are arranged.",
    designs: [
      { id: "grid", name: "Portrait Grid", description: "Tall picture cards in an even grid with names and descriptions — the original look.", photo: "Category covers 1200×1500px (4:5 portrait)." },
      { id: "circles", name: "Circle Avatars", description: "Round collection photos in a row, app-style.", photo: "600×600px (square) or larger." },
      { id: "spotlight", name: "Featured Spotlight", description: "One large featured collection beside smaller ones.", photo: "First collection 1200×900px (4:3); others square." },
      { id: "tiles", name: "Banner Tiles", description: "Wide tiles with the collection name over each photo.", photo: "900×560px (16:10 landscape) or larger." },
      { id: "carousel", name: "Scrolling Carousel", description: "A sideways-scrolling row of collection cards.", photo: "1200×1500px (4:5 portrait)." },
      { id: "list", name: "Compact List", description: "A tidy list of rows: thumbnail, name and short description.", photo: "Any size (square crop recommended)." },
      { id: "masonry", name: "Masonry", description: "Staggered columns of different heights, gallery-wall style.", photo: "Mixed portrait and landscape photos work best." },
      { id: "numbered", name: "Numbered Index", description: "Large numbers beside each collection, like a catalogue index.", photo: "Any size (square crop recommended)." },
      { id: "quad", name: "Quad Feature", description: "Four large square tiles — a bold showcase (first four collections).", photo: "1000×1000px (square) or larger." },
      { id: "arches", name: "Arches", description: "Collection photos in arched frames with the name beneath.", photo: "900×1200px (3:4 portrait) or larger." },
    ],
  },
  {
    key: "products",
    title: "Product sections",
    description: "Applies to every product row: Featured products and New arrivals.",
    designs: [
      { id: "grid", name: "Grid", description: "An even product grid, four across on desktop — the original look.", photo: "Product photos 1200×1500px (4:5)." },
      { id: "carousel", name: "Scrolling Carousel", description: "One sideways-scrolling row; visitors swipe through the pieces.", photo: "Product photos 1200×1500px (4:5)." },
      { id: "spotlight", name: "Featured Spotlight", description: "The first piece shown large beside four smaller ones.", photo: "Product photos 1200×1500px (4:5)." },
      { id: "compact", name: "Compact Grid", description: "Smaller cards, more pieces per row — good for large ranges.", photo: "Product photos 1200×1500px (4:5)." },
      { id: "wide", name: "Wide Cards", description: "Two large cards per row with the photo beside the details.", photo: "Product photos 1200×1500px (4:5)." },
      { id: "masonry", name: "Masonry", description: "Staggered columns, gallery-wall style.", photo: "Product photos 1200×1500px (4:5)." },
      { id: "duo", name: "Duo Feature", description: "Two large pieces per row — fewer, bigger, more dramatic.", photo: "Product photos 1600×2000px (4:5) or larger." },
    ],
  },
  {
    key: "introduction",
    title: "Brand introduction",
    description: "Your story, beside an image or video.",
    designs: [
      { id: "split", name: "Text & Image", description: "Story on the left, image or video on the right — the original look.", photo: "1600×1200px (4:3) or larger." },
      { id: "reverse", name: "Image & Text", description: "The same, mirrored: image on the left, story on the right.", photo: "1600×1200px (4:3) or larger." },
      { id: "centered", name: "Centered Story", description: "Centred heading and story with a wide image beneath.", photo: "2000×900px (wide landscape) or larger." },
      { id: "overlap", name: "Overlapping Card", description: "A large photo with the story in a card overlapping its edge.", photo: "1800×1200px (3:2) or larger." },
    ],
  },
  {
    key: "craftsmanship",
    title: "Our craftsmanship",
    description: "The steps of your process.",
    designs: [
      { id: "dark", name: "Dark Steps", description: "Numbered steps on a dark iron band — the original look.", photo: "Step photos 1200×900px (4:3)." },
      { id: "light", name: "Light Cards", description: "Steps as bordered cards on a light background.", photo: "Step photos 1200×900px (4:3)." },
      { id: "timeline", name: "Timeline", description: "A vertical timeline, each step beside its photo.", photo: "Step photos 1200×900px (4:3)." },
      { id: "zigzag", name: "Zigzag", description: "Large alternating rows: photo left, then right, step by step.", photo: "Step photos 1600×1200px (4:3)." },
    ],
  },
  {
    key: "highlights",
    title: "Highlights strip",
    description: "Your short selling points with icons.",
    designs: [
      { id: "strip", name: "Tinted Strip", description: "Icon circles in a soft tinted band with dividers.", photo: "No photo needed." },
      { id: "cards", name: "Bordered Cards", description: "Each point in its own bordered card.", photo: "No photo needed." },
      { id: "dark", name: "Dark Band", description: "Light text and icons on a dark band.", photo: "No photo needed." },
      { id: "inline", name: "Inline Row", description: "A slim single row: small icon and title, no descriptions.", photo: "No photo needed." },
      { id: "marquee", name: "Scrolling Marquee", description: "A slow, continuous scrolling strip (pauses for visitors who prefer less motion).", photo: "No photo needed." },
      { id: "numbered", name: "Big Numbers", description: "Large numerals beside each point, editorial style.", photo: "No photo needed." },
    ],
  },
  {
    key: "testimonials",
    title: "Customer testimonials",
    description: "Reviews from your buyers.",
    designs: [
      { id: "cards", name: "Review Cards", description: "Cards with stars and an average rating.", photo: "No photo needed." },
      { id: "spotlight", name: "Featured Spotlight", description: "The first review shown large, the others beside it.", photo: "No photo needed." },
      { id: "quote", name: "Single Big Quote", description: "One large centred quote — your best review.", photo: "No photo needed." },
      { id: "list", name: "Minimal List", description: "Simple quotes in two columns with an accent line.", photo: "No photo needed." },
      { id: "marquee", name: "Scrolling Marquee", description: "Review cards gliding slowly across the page.", photo: "No photo needed." },
      { id: "masonry", name: "Masonry Wall", description: "Reviews in staggered columns, like notes pinned to a wall.", photo: "No photo needed." },
    ],
  },
  {
    key: "cta_banner",
    title: "Promo banner",
    description: "The call-to-action banner.",
    designs: [
      { id: "dark", name: "Dark Feature", description: "Dark band; centred text, or text beside a framed photo when you add one.", photo: "Optional photo 1200×900px (4:3)." },
      { id: "fullbleed", name: "Full-Bleed Photo", description: "The photo fills the banner with the text over it.", photo: "1920×700px (wide landscape) or larger." },
      { id: "light", name: "Soft Tinted", description: "A light tinted band with dark text — calmer.", photo: "Optional photo 1200×900px (4:3)." },
      { id: "compact", name: "Compact Strip", description: "A slim single-row strip: heading and button inline.", photo: "No photo needed." },
      { id: "diagonal", name: "Diagonal Split", description: "Dark text panel and photo divided by a diagonal edge.", photo: "1600×1000px (landscape) or larger." },
      { id: "ribbon", name: "Bronze Ribbon", description: "A bold band in your accent colour with a light button.", photo: "No photo needed." },
    ],
  },
  {
    key: "custom_forging",
    title: "Custom forging & inquiries",
    description: "The invitation to send an inquiry.",
    designs: [
      { id: "boxed", name: "Boxed Panel", description: "A bordered panel with two buttons — the original look.", photo: "Optional photo 1200×900px (4:3)." },
      { id: "dark", name: "Dark Band", description: "Full-width dark band with light text.", photo: "Optional photo 1200×900px (4:3)." },
      { id: "centered", name: "Centered Minimal", description: "Centred heading, text and buttons, no box or photo.", photo: "No photo needed." },
      { id: "split", name: "Photo Split", description: "Edge-to-edge: photo on one half, dark text panel on the other.", photo: "1600×1200px (4:3) or larger." },
      { id: "steps", name: "How It Works", description: "Three numbered steps (share your idea → we reply with a quote → forged and shipped) above the buttons.", photo: "No photo needed." },
    ],
  },
];

export type HomepageDesigns = Partial<Record<DesignGroupKey, string>>;

/** The chosen design for a group, falling back to the original look for missing or unknown values. */
export function designFor(designs: HomepageDesigns | undefined, key: DesignGroupKey): string {
  const group = DESIGN_GROUPS.find((g) => g.key === key)!;
  const chosen = designs?.[key];
  return group.designs.some((d) => d.id === chosen) ? chosen! : group.designs[0]!.id;
}

/** Keeps only known groups and designs (used when saving). */
export function cleanDesigns(input: unknown): HomepageDesigns {
  const out: HomepageDesigns = {};
  if (!input || typeof input !== "object") return out;
  for (const g of DESIGN_GROUPS) {
    const v = (input as Record<string, unknown>)[g.key];
    if (typeof v === "string" && g.designs.some((d) => d.id === v)) out[g.key] = v;
  }
  return out;
}
