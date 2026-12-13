import type {
  AnalyticsSettings,
  BrandingSettings,
  BusinessSettings,
  PreferenceSettings,
  SeoSettings,
} from "@/lib/types";

/** Fallbacks used when a setting row is missing. Only owner-supplied facts appear here. */
export const DEFAULT_BUSINESS: BusinessSettings = {
  name: "Forged Lore",
  tagline: "Timeless Craft. Forged by Hand.",
  description:
    "Hand-forged iron knives, jewellery and medieval accessories, made in Sialkot, Pakistan for customers around the world.",
  email: "planetaryent@gmail.com",
  phone: "",
  whatsapp: "",
  location: "Sialkot, Pakistan",
  hours: "",
};

export const DEFAULT_BRANDING: BrandingSettings = {
  logo_media_id: null,
  alt_logo_media_id: null,
  favicon_media_id: null,
  colors: {
    parchment: "#F5F1E8",
    sandstone: "#DDD3C1",
    bronze: "#94734D",
    iron: "#353733",
    charcoal: "#20221F",
    white: "#FCFAF6",
  },
  heading_font: "cormorant",
};

export const DEFAULT_PREFERENCES: PreferenceSettings = {
  language: "en",
  timezone: "Asia/Karachi",
  products_per_page: 24,
  default_sort: "featured",
  maintenance_mode: false,
  maintenance_message: "Our website is being updated. Please check back shortly.",
  copyright_text: "Forged Lore. All rights reserved.",
  default_share_image_id: null,
  whatsapp_inquiries: false,
};

export const DEFAULT_SEO: SeoSettings = {
  title_template: "%s | Forged Lore",
  default_title: "Forged Lore — Hand-Forged Iron Products from Sialkot, Pakistan",
  default_description:
    "Hand-forged knives, iron bracelets, rings, brooches and medieval accessories, crafted in Sialkot, Pakistan. Wholesale, retail and custom forging inquiries welcome.",
  google_site_verification: "",
  auto_redirect_on_slug_change: true,
};

export const DEFAULT_ANALYTICS: AnalyticsSettings = { first_party_enabled: true, ga_measurement_id: "" };
