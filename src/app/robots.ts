import type { MetadataRoute } from "next";
import { absoluteUrl, isPreviewContent } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  if (isPreviewContent()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/search"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
