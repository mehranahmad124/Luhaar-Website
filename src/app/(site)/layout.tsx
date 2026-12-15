import type { Metadata } from "next";
import { getCategories, getMedia, getNavigation, getSettings } from "@/lib/data/public";
import { isPreviewContent } from "@/lib/env";
import { buildMetadata } from "@/lib/seo/metadata";
import { organizationJsonLd } from "@/lib/seo/jsonld";
import { mediaUrl } from "@/lib/media";
import type { BrandColors } from "@/lib/types";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { JsonLd } from "@/components/public/json-ld";
import { BackToTop } from "@/components/public/back-to-top";
import { GRID_BOOT_SCRIPT } from "@/lib/grid-density";
import { announcementBootScript, announcementId } from "@/lib/announcement";
import { AnnouncementBar } from "@/components/public/announcement-bar";
import { WhatsAppFloat } from "@/components/public/whatsapp-float";
import { normaliseWhatsApp } from "@/lib/utils";
import { GoogleAnalyticsWithConsent, PageViewBeacon } from "@/components/public/analytics";
import { derivedThemeVars } from "@/lib/theme";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const base = buildMetadata({ settings, path: "/", absoluteTitle: true });
  const faviconId = settings.branding.favicon_media_id;
  const faviconImage = faviconId ? (await getMedia([faviconId]))[faviconId] : undefined;
  return {
    ...base,
    alternates: undefined,
    applicationName: settings.business.name,
    verification: settings.seo.google_site_verification ? { google: settings.seo.google_site_verification } : undefined,
    // Setting icons replaces the file-based ones (app/icon.svg, app/apple-icon.png), so the
    // iPhone home-screen icon is listed again explicitly.
    icons: faviconImage ? { icon: mediaUrl(faviconImage.path), apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }] } : undefined,
  };
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Brand colours from settings, validated before being written into CSS. */
function brandStyle(colors: BrandColors, headingFont: string): string {
  const map: [keyof BrandColors, string][] = [
    ["parchment", "--color-parchment"],
    ["sandstone", "--color-sandstone"],
    ["bronze", "--color-bronze"],
    ["iron", "--color-iron"],
    ["charcoal", "--color-charcoal"],
    ["white", "--color-soft-white"],
  ];
  const vars = map.filter(([k]) => HEX.test(colors[k])).map(([k, v]) => `${v}:${colors[k]};`);
  // Shades the theme needs that settings do not hold (accent text, secondary text, borders).
  for (const [name, value] of Object.entries(derivedThemeVars(colors))) if (HEX.test(value)) vars.push(`${name}:${value};`);
  vars.push(`--font-heading:var(${headingFont === "cinzel" ? "--font-cinzel" : "--font-cormorant"});`);
  return `:root{${vars.join("")}}`;
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, nav, categories] = await Promise.all([getSettings(), getNavigation(), getCategories()]);
  const { preferences, analytics } = settings;
  const whatsappFloat = preferences.whatsapp_float ? normaliseWhatsApp(settings.business.whatsapp) : null;
  const announcement = preferences.announcement_text?.trim() ?? "";
  const announcementKey = announcement ? announcementId(announcement, preferences.announcement_link_href) : "";

  return (
    <div className="flex min-h-dvh flex-col bg-parchment font-sans text-charcoal">
      <style>{brandStyle(settings.branding.colors, settings.branding.heading_font)}</style>
      <script dangerouslySetInnerHTML={{ __html: GRID_BOOT_SCRIPT }} />
      <a href="#main" className="sr-only z-50 bg-charcoal px-4 py-2 text-soft-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      {isPreviewContent() && (
        <div className="bg-charcoal px-4 py-1.5 text-center text-xs text-sandstone print:hidden">
          Preview mode — showing labelled placeholder content because no database is connected.
        </div>
      )}
      {preferences.maintenance_mode ? (
        <main id="main" className="grid flex-1 place-items-center px-6 py-24 text-center">
          <div className="max-w-lg">
            <p className="eyebrow">{settings.business.name}</p>
            <h1 className="heading-title mt-4">We&rsquo;ll be back shortly</h1>
            <p className="mt-4 text-stone">{preferences.maintenance_message}</p>
            {settings.business.email && (
              <p className="mt-6 text-sm">
                <a className="link-underline" href={`mailto:${settings.business.email}`}>
                  {settings.business.email}
                </a>
              </p>
            )}
          </div>
        </main>
      ) : (
        <>
          {announcement && (
            <>
              <script dangerouslySetInnerHTML={{ __html: announcementBootScript(announcementKey) }} />
              <AnnouncementBar id={announcementKey} text={announcement} linkLabel={preferences.announcement_link_label} linkHref={preferences.announcement_link_href} />
            </>
          )}
          <SiteHeader name={settings.business.name} logo={settings.logo} items={nav.main} />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <SiteFooter settings={settings} items={nav.footer} categories={categories} />
          <BackToTop />
          {whatsappFloat && <WhatsAppFloat number={whatsappFloat} businessName={settings.business.name} />}
        </>
      )}
      <JsonLd data={organizationJsonLd(settings)} />
      {analytics.first_party_enabled && <PageViewBeacon />}
      {analytics.ga_measurement_id && <GoogleAnalyticsWithConsent measurementId={analytics.ga_measurement_id} />}
    </div>
  );
}
