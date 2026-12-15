import type { NextConfig } from "next";

/**
 * Fallbacks used only on Vercel builds, and only when the variable is not set in the
 * Vercel project. The Supabase project URL and anon (publishable) key are public by
 * design: access is limited by Row Level Security. The service-role key is never here.
 */
const ON_VERCEL = Boolean(process.env.VERCEL);
const DEFAULT_SUPABASE_URL = "https://sjkwoxphfommppwoaqff.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNqa3dveHBoZm9tbXBwd29hcWZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxODg4MTQsImV4cCI6MjExMjc2NDgxNH0.6uvP8bJWK3e9iRXSMb97B9_EpAc1KfNVFHEZQdXvvgA";
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || (ON_VERCEL ? DEFAULT_SUPABASE_URL : undefined);
const publicEnvDefaults: Record<string, string> = {};
if (supabaseUrl) publicEnvDefaults.NEXT_PUBLIC_SUPABASE_URL = supabaseUrl;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || (ON_VERCEL && DEFAULT_SUPABASE_ANON_KEY ? DEFAULT_SUPABASE_ANON_KEY : undefined);
if (anonKey) publicEnvDefaults.NEXT_PUBLIC_SUPABASE_ANON_KEY = anonKey;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : undefined);
if (siteUrl) publicEnvDefaults.NEXT_PUBLIC_SITE_URL = siteUrl;

const supabaseHost = supabaseUrl ? new URL(supabaseUrl).hostname : undefined;

/** Cloudinary cloud name (server-only variable, read at build time) so next/image only serves this account. */
const cloudinaryCloud =
  /@([a-z0-9_-]+)\/?["';>]*$/i.exec(process.env.CLOUDINARY_URL?.trim() ?? "")?.[1] || process.env.CLOUDINARY_CLOUD_NAME?.trim() || undefined;

/**
 * Content Security Policy.
 * Statically rendered pages cannot carry per-request nonces, so inline scripts that
 * Next.js emits for hydration require 'unsafe-inline' for script-src. All other
 * directives are locked down to first-party + the configured Supabase project. Framing is
 * limited to this site itself (used only by the admin homepage preview).
 */
const csp = [
  "default-src 'self'",
  `img-src 'self' data: blob: https://res.cloudinary.com https://i.ytimg.com https://www.dailymotion.com https://*.dmcdn.net https://*.google-analytics.com https://www.googletagmanager.com${supabaseHost ? ` https://${supabaseHost}` : ""}`,
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  // Product and page videos are links: video files from any https address, and the embedded
  // players of the supported video and social sites (YouTube on its privacy-enhanced domain).
  "media-src 'self' blob: https:",
  "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com https://www.facebook.com https://www.instagram.com https://www.tiktok.com https://geo.dailymotion.com https://drive.google.com",
  `connect-src 'self' https://api.cloudinary.com https://res.cloudinary.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com${supabaseHost ? ` https://${supabaseHost} wss://${supabaseHost}` : ""}`,
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  env: publicEnvDefaults,
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 480, 640, 768, 1024, 1280, 1536, 1920, 2560],
    imageSizes: [64, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      ...(supabaseHost ? [{ protocol: "https" as const, hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }] : []),
      { protocol: "https" as const, hostname: "res.cloudinary.com", pathname: cloudinaryCloud ? `/${cloudinaryCloud}/image/upload/**` : "/**" },
    ],
  },
  // Render <title>/<meta> inside <head> for every client instead of streaming them into
  // the body: crawlers, link-preview bots and audits that do not run JavaScript read the head.
  htmlLimitedBots: /.*/,
  // `next dev` writes to its own folder so it can run beside a production build (`next build`/`next start`).
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
    optimizePackageImports: ["lucide-react", "recharts"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
      { source: "/preview/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default nextConfig;
