import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { publicEnv } from "@/lib/env";
import "./globals.css";

// Fonts are stored in the repository (Latin subset, variable woff2 from Google Fonts, SIL Open Font License)
// so builds never depend on downloading them from Google, and they are served from our own domain.
// Body text uses display "optional": on a slow first visit the metric-matched fallback stays in place
// instead of repainting late (keeps LCP and CLS low); cached visits use Inter.
const inter = localFont({
  src: "./fonts/inter-latin-var.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-inter",
  display: "optional",
  adjustFontFallback: "Arial",
});
const cormorant = localFont({
  src: [
    { path: "./fonts/cormorant-garamond-latin-var.woff2", weight: "300 700", style: "normal" },
    { path: "./fonts/cormorant-garamond-italic-latin-var.woff2", weight: "300 700", style: "italic" },
  ],
  variable: "--font-cormorant",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});
const cinzel = localFont({
  src: "./fonts/cinzel-latin-var.woff2",
  weight: "400 900",
  style: "normal",
  variable: "--font-cinzel",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
};

export const viewport: Viewport = {
  themeColor: "#F5F1E8",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${cormorant.variable} ${cinzel.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
