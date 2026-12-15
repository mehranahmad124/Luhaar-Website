import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/data/public";
import { truncate } from "@/lib/utils";

export const revalidate = 3600;

/** Web app manifest: name, colours and icons used when a visitor adds the site to a phone's home screen. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { business, branding } = await getSettings();
  return {
    name: business.name,
    short_name: truncate(business.name, 12),
    description: business.tagline || business.description || undefined,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: /^#[0-9a-f]{6}$/i.test(branding.colors.parchment) ? branding.colors.parchment : "#F5F1E8",
    theme_color: "#F5F1E8",
    categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Collections", url: "/collections" },
      { name: "Inquiry list", url: "/inquiry-list" },
      { name: "Contact", url: "/contact" },
    ],
  };
}
