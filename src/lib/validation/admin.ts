import { z } from "zod";
import { isSafeLink, RESERVED_SLUGS } from "@/lib/urls";
import { SLUG_PATTERN } from "@/lib/utils";
import { parseVideo, VIDEO_URL_MAX, videoUrlProblem } from "@/lib/video";
import { HIGHLIGHT_ICONS } from "@/lib/types";
import { cleanDesigns } from "@/lib/homepage-designs";
import { isGptUrl, MAX_PHOTO_DESIGNS, PHOTO_STYLES } from "@/lib/chatgpt-helper";
import { AVAILABILITY_KEYS, type Availability } from "@/lib/sales";

/** Optional YouTube or Cloudinary video link; empty means none. */
const videoUrl = z
  .string()
  .trim()
  .max(VIDEO_URL_MAX)
  .default("")
  .superRefine((v, ctx) => {
    const problem = videoUrlProblem(v);
    if (problem) ctx.addIssue({ code: z.ZodIssueCode.custom, message: problem });
  });
/** Background videos must be a video file: embedded players cannot play silently behind text. */
const backgroundVideoUrl = videoUrl.refine((v) => !v || parseVideo(v)?.kind === "file", "Background videos need a direct video file link (Cloudinary or .mp4). YouTube and social media videos cannot play silently in the background.");

/* ─── Shared primitives ─────────────────────────────────────────────── */
export const uuid = z.string().uuid();
export const optionalUuid = z
  .union([z.string().uuid(), z.literal(""), z.null()])
  .optional()
  .transform((v) => (v ? v : null));
export const slug = z.string().trim().toLowerCase().min(1, "Slug is required").max(80).regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens");
export const safeLink = z.string().trim().min(1, "Link is required").max(500).refine(isSafeLink, "Use a site path (/about), an https:// link, mailto: or tel:");
const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));
const checkbox = z
  .union([z.boolean(), z.literal("on"), z.literal("true"), z.literal("false"), z.literal("")])
  .optional()
  .transform((v) => v === true || v === "on" || v === "true");

export const seoFields = {
  seo_title: nullableText(70),
  seo_description: nullableText(170),
  seo_image_id: optionalUuid,
  noindex: checkbox,
};

/* ─── Products ──────────────────────────────────────────────────────── */
/** Empty, or a whole number of pieces (1 to 1,000,000). */
const optionalCount = z
  .union([z.number(), z.string()])
  .optional()
  .nullable()
  .transform((v, ctx) => {
    if (v === null || v === undefined || v === "" || (typeof v === "number" && Number.isNaN(v))) return null;
    const n = typeof v === "number" ? v : Number(String(v).replace(/[,\s]/g, ""));
    if (!Number.isInteger(n) || n < 1 || n > 1_000_000) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a whole number from 1" });
      return z.NEVER;
    }
    return n;
  });
/** Empty, or an amount with up to 2 decimals. */
const optionalPrice = z
  .union([z.number(), z.string()])
  .optional()
  .nullable()
  .transform((v, ctx) => {
    if (v === null || v === undefined || v === "" || (typeof v === "number" && Number.isNaN(v))) return null;
    const n = typeof v === "number" ? v : Number(String(v).replace(/[,\s]/g, ""));
    if (!Number.isFinite(n) || n < 0 || n >= 100_000_000) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a price, e.g. 45 or 45.50" });
      return z.NEVER;
    }
    return Math.round(n * 100) / 100;
  });
export const MEASURE_UNITS = ["mm", "cm", "in", "g", "kg"] as const;

export const productSpecSchema = z.object({
  definition_id: uuid,
  value_text: nullableText(200),
  value_number: z
    .union([z.number(), z.string()])
    .optional()
    .nullable()
    .transform((v, ctx) => {
      if (v === null || v === undefined || v === "") return null;
      const n = typeof v === "number" ? v : Number(v);
      if (!Number.isFinite(n) || n < 0 || n > 1_000_000) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a positive number" });
        return z.NEVER;
      }
      return n;
    }),
  unit: z.enum(MEASURE_UNITS).optional().nullable().transform((v) => v ?? null),
});

export const productSchema = z.object({
  name: z.string().trim().min(1, "Product name is required").max(160),
  sku: z
    .string()
    .trim()
    .min(1, "Product reference is required")
    .max(48)
    .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, "Use letters, numbers, dots, dashes or underscores"),
  slug,
  primary_category_id: optionalUuid,
  extra_category_ids: z.array(uuid).max(20).default([]),
  short_description: z.string().trim().max(400).default(""),
  description: z.string().trim().max(20000).default(""),
  craftsmanship_notes: z.string().trim().max(5000).default(""),
  care_instructions: z.string().trim().max(5000).default(""),
  customization_available: checkbox,
  customization_notes: z.string().trim().max(2000).default(""),
  tags: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
  is_featured: checkbox,
  is_new_arrival: checkbox,
  display_order: z.coerce.number().int().min(-10000).max(10000).default(0),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  published_at: z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v ? new Date(v).toISOString() : null)),
  canonical_url: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^https:\/\//.test(v) || v.startsWith("/"), "Canonical URL must start with https:// or /"),
  video_url: videoUrl,
  availability: z.enum(AVAILABILITY_KEYS as [Availability, ...Availability[]]).default("made_to_order"),
  min_order_qty: optionalCount,
  lead_time: nullableText(80),
  price: optionalPrice,
  price_currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code, e.g. USD").default("USD"),
  show_price: checkbox,
  ...seoFields,
  images: z
    .array(z.object({ media_id: uuid }))
    .max(30)
    .default([]),
  specs: z.array(productSpecSchema).max(60).default([]),
  /** Optimistic concurrency: the updated_at value the editor started from. */
  expected_updated_at: z.string().optional().nullable(),
});
export type ProductFormValues = z.input<typeof productSchema>;
export type ProductData = z.output<typeof productSchema>;

/* ─── Categories ────────────────────────────────────────────────────── */
export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  slug,
  parent_id: optionalUuid,
  description: z.string().trim().max(1000).default(""),
  cover_media_id: optionalUuid,
  display_order: z.coerce.number().int().min(-10000).max(10000).default(0),
  is_published: checkbox,
  is_featured: checkbox,
  ...seoFields,
});

/* ─── Pages ─────────────────────────────────────────────────────────── */
export const pageSectionSchema = z.object({
  heading: z.string().trim().max(200).default(""),
  body: z.string().trim().max(10000).default(""),
  media_id: optionalUuid,
  video_url: videoUrl,
});

export const pageSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/, "Use lowercase words separated by hyphens (and / for nesting)"),
  excerpt: z.string().trim().max(400).default(""),
  body: z.string().trim().max(50000).default(""),
  sections: z.array(pageSectionSchema).max(40).default([]),
  featured_media_id: optionalUuid,
  gallery_media_ids: z.array(uuid).max(40).default([]),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  show_in_sitemap: checkbox,
  ...seoFields,
});

export function isReservedPageSlug(value: string): boolean {
  return RESERVED_SLUGS.has(value.split("/")[0]!);
}

/* ─── Homepage ──────────────────────────────────────────────────────── */
const cta = z.object({ label: z.string().trim().min(1).max(40), href: safeLink });
export const homepageContentSchemas = {
  hero: z.object({
    heading: z.string().trim().min(1).max(90),
    description: z.string().trim().max(260),
    primary_cta: cta,
    secondary_cta: cta,
    desktop_media_id: optionalUuid,
    mobile_media_id: optionalUuid,
    text_below_image: z.boolean().default(false),
    background_video_url: backgroundVideoUrl,
  }),
  collections: z.object({ heading: z.string().trim().min(1).max(90), intro: z.string().trim().max(300), category_ids: z.array(uuid).max(12) }),
  introduction: z.object({
    eyebrow: z.string().trim().max(40),
    heading: z.string().trim().min(1).max(120),
    body: z.string().trim().max(1200),
    media_id: optionalUuid,
    video_url: videoUrl,
    link_label: z.string().trim().max(40),
    link_href: z.union([safeLink, z.literal("")]),
  }),
  featured_products: z.object({
    heading: z.string().trim().min(1).max(90),
    intro: z.string().trim().max(300),
    product_ids: z.array(uuid).max(24),
    limit: z.coerce.number().int().min(2).max(24),
  }),
  craftsmanship: z.object({
    heading: z.string().trim().min(1).max(90),
    intro: z.string().trim().max(300),
    steps: z.array(z.object({ title: z.string().trim().min(1).max(60), body: z.string().trim().max(300), media_id: optionalUuid })).min(1).max(6),
    link_label: z.string().trim().max(40),
    link_href: z.union([safeLink, z.literal("")]),
  }),
  custom_forging: z.object({ heading: z.string().trim().min(1).max(120), body: z.string().trim().max(800), cta, media_id: optionalUuid }),
  highlights: z.object({
    items: z.array(z.object({ icon: z.enum(HIGHLIGHT_ICONS), title: z.string().trim().min(1).max(50), body: z.string().trim().max(120) })).min(1).max(4),
  }),
  new_arrivals: z.object({ heading: z.string().trim().min(1).max(90), intro: z.string().trim().max(300), limit: z.coerce.number().int().min(2).max(12) }),
  testimonials: z.object({
    heading: z.string().trim().min(1).max(90),
    intro: z.string().trim().max(300),
    items: z
      .array(
        z.object({
          quote: z.string().trim().min(1).max(400),
          name: z.string().trim().min(1).max(60),
          detail: z.string().trim().max(60),
          rating: z.coerce.number().int().min(1).max(5).default(5),
          verified: z.boolean().default(false),
        }),
      )
      .min(1)
      .max(6),
  }),
  cta_banner: z.object({ eyebrow: z.string().trim().max(40), heading: z.string().trim().min(1).max(120), body: z.string().trim().max(400), cta, media_id: optionalUuid }),
} as const;

/* ─── Navigation ────────────────────────────────────────────────────── */
export const navItemSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().trim().min(1, "Label is required").max(60),
  url: safeLink,
  parent_id: optionalUuid,
  auto_categories: checkbox,
  open_in_new_tab: checkbox,
  is_visible: checkbox,
});

export const socialLinkSchema = z.object({
  platform: z.string().trim().min(1).max(40),
  url: z.string().trim().url().refine((u) => u.startsWith("https://"), "Social links must use https://"),
});

/* ─── Settings ──────────────────────────────────────────────────────── */
const hex = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour such as #94734D");
export const businessSettingsSchema = z.object({
  name: z.string().trim().min(1).max(80),
  tagline: z.string().trim().max(120),
  description: z.string().trim().max(500),
  email: z.string().trim().email(),
  phone: z.string().trim().max(30).regex(/^[+\d\s().-]*$/, "Digits, spaces and + only"),
  whatsapp: z.string().trim().max(30).regex(/^[+\d\s().-]*$/, "Digits, spaces and + only"),
  location: z.string().trim().max(160),
  hours: z.string().trim().max(160),
});
export const brandingSettingsSchema = z.object({
  logo_media_id: optionalUuid,
  alt_logo_media_id: optionalUuid,
  favicon_media_id: optionalUuid,
  colors: z.object({ parchment: hex, sandstone: hex, bronze: hex, iron: hex, charcoal: hex, white: hex }),
  heading_font: z.enum(["cormorant", "cinzel"]),
});
export const preferenceSettingsSchema = z.object({
  language: z.literal("en"),
  timezone: z.string().trim().min(1).max(60),
  products_per_page: z.coerce.number().int().min(6).max(60),
  default_sort: z.enum(["featured", "newest", "name_asc", "name_desc"]),
  maintenance_mode: checkbox,
  maintenance_message: z.string().trim().max(300),
  copyright_text: z.string().trim().max(160),
  default_share_image_id: optionalUuid,
  whatsapp_inquiries: checkbox,
  whatsapp_float: checkbox,
  announcement_text: z.string().trim().max(160).default(""),
  announcement_link_label: z.string().trim().max(40).default(""),
  announcement_link_href: z.union([safeLink, z.literal("")]).default(""),
  // Kept as saved from Admin → Layout; unknown values are dropped.
  homepage_designs: z.unknown().transform(cleanDesigns).optional(),
});
export const seoSettingsSchema = z.object({
  title_template: z.string().trim().max(80).refine((v) => v.includes("%s"), "Template must contain %s"),
  default_title: z.string().trim().min(1).max(90),
  default_description: z.string().trim().max(170),
  google_site_verification: z.string().trim().max(100).regex(/^[\w-]*$/, "Paste only the verification code"),
  auto_redirect_on_slug_change: checkbox,
});
export const analyticsSettingsSchema = z.object({
  first_party_enabled: checkbox,
  ga_measurement_id: z.string().trim().max(20).regex(/^(G-[A-Z0-9]{4,16})?$/, "Use a GA4 measurement ID such as G-XXXXXXX"),
});
export const inquirySettingsSchema = z.object({
  recipient_email: z.string().trim().email(),
  notify_on_new: checkbox,
  send_acknowledgment: checkbox,
  acknowledgment_subject: z.string().trim().max(120),
  acknowledgment_body: z.string().trim().max(2000),
});

export const chatgptHelperSettingsSchema = z.object({
  gpt_url: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || isGptUrl(v), "Paste your ChatGPT project's address, e.g. https://chatgpt.com/g/g-p-abc123/project"),
  photo_designs: z
    .array(z.string())
    .default([])
    .transform((ids) => [...new Set(ids)].filter((id) => PHOTO_STYLES.some((p) => p.id === id)))
    .refine((ids) => ids.length <= MAX_PHOTO_DESIGNS, `Choose at most ${MAX_PHOTO_DESIGNS} designs`),
  photo_style: z.string().trim().max(600),
  writing_tone: z.string().trim().max(400),
  extra_notes: z.string().trim().max(1000),
});

/* ─── SEO redirects ─────────────────────────────────────────────────── */
export const redirectSchema = z.object({
  source_path: z
    .string()
    .trim()
    .regex(/^\/[^\s]*$/, "Must start with /")
    .refine((v) => !v.startsWith("/admin") && !v.startsWith("/api"), "Admin and API paths cannot be redirected"),
  destination_path: z.string().trim().refine((v) => (v.startsWith("/") && !v.startsWith("//")) || v.startsWith("https://"), "Use a site path or https:// URL"),
  status_code: z.coerce.number().refine((v) => [301, 302, 307, 308].includes(v)),
  is_active: checkbox,
});

/* ─── Users ─────────────────────────────────────────────────────────── */
export const ROLE_KEYS = ["super_admin", "content_manager", "inquiry_manager", "viewer"] as const;
export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  full_name: z.string().trim().max(120).default(""),
  role_key: z.enum(ROLE_KEYS),
});

/* ─── Helpers ───────────────────────────────────────────────────────── */
export type FieldErrors = Record<string, string>;

export function flattenZodErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
