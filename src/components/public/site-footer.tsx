import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { CategorySummary, NavItem, PublicSettings } from "@/lib/types";
import { normaliseWhatsApp } from "@/lib/utils";
import { isSafeLink } from "@/lib/urls";
import { Wordmark } from "@/components/public/wordmark";
import { CookiePreferencesButton } from "@/components/public/analytics";

export function SiteFooter({ settings, items, categories }: { settings: PublicSettings; items: NavItem[]; categories: CategorySummary[] }) {
  const { business, social, preferences } = settings;
  const whatsapp = normaliseWhatsApp(business.whatsapp);
  const socialLinks = social.filter((s) => s.url && isSafeLink(s.url));
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-iron text-sandstone print:hidden">
      <div className="site-container grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:gap-10">
        <div className="max-w-sm">
          <Wordmark name={business.name} logo={settings.lightLogo} light />
          {business.tagline && <p className="mt-5 font-serif text-xl text-soft-white italic">{business.tagline}</p>}
          {business.description && <p className="mt-3 text-sm leading-relaxed text-sandstone/85">{business.description}</p>}
        </div>

        <FooterColumn title="Explore">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={item.url} className="inline-flex min-h-6 items-center text-sm text-sandstone/90 transition-colors hover:text-soft-white">
                {item.label}
              </Link>
            </li>
          ))}
        </FooterColumn>

        {categories.length > 0 && (
          <FooterColumn title="Collections">
            {categories
              .filter((c) => !c.parentId)
              .slice(0, 8)
              .map((c) => (
                <li key={c.id}>
                  <Link href={`/collections/${c.slug}`} className="inline-flex min-h-6 items-center text-sm text-sandstone/90 transition-colors hover:text-soft-white">
                    {c.name}
                  </Link>
                </li>
              ))}
          </FooterColumn>
        )}

        <FooterColumn title="Contact">
          {business.email && (
            <li>
              <a href={`mailto:${business.email}`} className="inline-flex min-h-6 items-start gap-2.5 text-sm break-all text-sandstone/90 hover:text-soft-white">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-bronze" aria-hidden />
                {business.email}
              </a>
            </li>
          )}
          {business.phone && (
            <li>
              <a href={`tel:${business.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-6 items-start gap-2.5 text-sm text-sandstone/90 hover:text-soft-white">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-bronze" aria-hidden />
                {business.phone}
              </a>
            </li>
          )}
          {whatsapp && (
            <li>
              <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 items-start gap-2.5 text-sm text-sandstone/90 hover:text-soft-white">
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-bronze" aria-hidden />
                WhatsApp
              </a>
            </li>
          )}
          {business.location && (
            <li className="inline-flex min-h-6 items-start gap-2.5 text-sm text-sandstone/90">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-bronze" aria-hidden />
              {business.location}
            </li>
          )}
          {business.hours && <li className="pl-6.5 text-sm text-sandstone/75">{business.hours}</li>}
          {socialLinks.length > 0 && (
            <li className="flex flex-wrap gap-x-4 gap-y-1 pt-2">
              {socialLinks.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer me" className="inline-flex min-h-6 items-center text-sm text-sandstone/90 underline-offset-4 hover:text-soft-white hover:underline">
                  {s.platform}
                </a>
              ))}
            </li>
          )}
        </FooterColumn>
      </div>
      <div className="border-t border-soft-white/10">
        <div className="site-container flex flex-col gap-3 py-6 text-xs text-sandstone/75 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {preferences.copyright_text || business.name}
          </p>
          <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/privacy-policy" className="inline-flex min-h-6 items-center hover:text-soft-white">
              Privacy Policy
            </Link>
            {settings.analytics.ga_measurement_id && <CookiePreferencesButton className="inline-flex min-h-6 cursor-pointer items-center hover:text-soft-white" />}
          </nav>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-5 text-[0.7rem] font-semibold tracking-[0.22em] text-soft-white uppercase">{title}</h2>
      <ul className="space-y-3">{children}</ul>
    </div>
  );
}
