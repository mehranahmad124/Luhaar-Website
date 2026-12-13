import type { Metadata, Viewport } from "next";
import { Cinzel, Cormorant_Garamond, Inter } from "next/font/google";
import { publicEnv } from "@/lib/env";
import "./globals.css";

// next/font downloads these at build time and serves them from our own domain (no third-party requests).
// Body text uses display "optional": on a slow first visit the metric-matched fallback stays in place
// instead of repainting late (keeps LCP and CLS low); cached visits use Inter.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "optional" });
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const cinzel = Cinzel({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-cinzel", display: "swap", preload: false });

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
