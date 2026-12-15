import { Mail, MapPin, MessageCircle, Phone, Clock } from "lucide-react";
import { getSettings, getSystemPage } from "@/lib/data/public";
import { systemPageMetadata } from "@/lib/seo/page-metadata";
import { INQUIRY_TYPES, type InquiryType } from "@/lib/types";
import { cn, firstParam, normaliseWhatsApp } from "@/lib/utils";
import { InquiryForm } from "@/components/public/inquiry-form";
import { PageIntro } from "@/components/public/page-intro";
import { ForgedImage } from "@/components/public/forged-image";
import { Prose } from "@/components/public/prose";
import { WorkshopClock } from "@/components/public/workshop-clock";

export const generateMetadata = () => systemPageMetadata("contact", "Contact Us");

export default async function ContactPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [settings, page, sp] = await Promise.all([getSettings(), getSystemPage("contact"), searchParams]);
  const { business } = settings;
  const requested = firstParam(sp.type);
  const defaultType = INQUIRY_TYPES.some((t) => t.value === requested) ? (requested as InquiryType) : "general";
  const whatsapp = normaliseWhatsApp(business.whatsapp);

  return (
    <>
      <PageIntro
        title={page?.title ?? "Contact Us"}
        intro={page?.excerpt ?? "We reply to every message by email."}
        eyebrow="Get in touch"
        crumbs={[{ name: page?.title ?? "Contact Us", href: "/contact" }]}
      />
      <div className="site-container grid gap-12 pb-[var(--spacing-section)] lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <aside aria-label="Contact details" className="space-y-8">
          {page?.featured && <ForgedImage image={page.featured} ratio="4/3" sizes="35vw" className="hidden lg:block" />}
          {page?.body && <Prose markdown={page.body} />}
          <ul className="space-y-5 border-t border-line pt-8">
            {business.email && (
              <ContactRow icon={<Mail className="h-4 w-4" aria-hidden />} label="Email">
                <a href={`mailto:${business.email}`} className="link-underline inline-flex min-h-6 items-center break-all">
                  {business.email}
                </a>
              </ContactRow>
            )}
            {business.phone && (
              <ContactRow icon={<Phone className="h-4 w-4" aria-hidden />} label="Telephone">
                <a href={`tel:${business.phone.replace(/[^\d+]/g, "")}`} className="link-underline">
                  {business.phone}
                </a>
              </ContactRow>
            )}
            {whatsapp && (
              <ContactRow icon={<MessageCircle className="h-4 w-4" aria-hidden />} label="WhatsApp">
                <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="link-underline">
                  {business.whatsapp}
                </a>
              </ContactRow>
            )}
            {business.location && (
              <ContactRow icon={<MapPin className="h-4 w-4" aria-hidden />} label="Workshop">
                {business.location}
              </ContactRow>
            )}
            <ContactRow icon={<Clock className="h-4 w-4" aria-hidden />} label="Time at the workshop" className="[&:not(:has([data-clock]))]:hidden">
              <WorkshopClock timeZone={settings.preferences.timezone} />
            </ContactRow>
            {business.hours && (
              <ContactRow icon={<Clock className="h-4 w-4" aria-hidden />} label="Hours">
                {business.hours}
              </ContactRow>
            )}
          </ul>
          <div className="border-l-2 border-bronze bg-soft-white px-5 py-4 text-sm leading-relaxed text-iron">
            <p className="font-medium text-charcoal">Importers, wholesalers and retailers</p>
            <p className="mt-1">Choose “Wholesale Inquiry” or “Distribution Inquiry” and tell us about your business, the pieces you are interested in and approximate quantities.</p>
          </div>
        </aside>
        <section aria-labelledby="contact-form-heading" className="border border-line bg-soft-white p-6 sm:p-10">
          <h2 id="contact-form-heading" className="heading-title mb-8">
            Send an inquiry
          </h2>
          <InquiryForm defaultType={defaultType} productName={firstParam(sp.product)?.slice(0, 160)} productReference={firstParam(sp.ref)?.slice(0, 60)} />
        </section>
      </div>
    </>
  );
}

function ContactRow({ icon, label, children, className }: { icon: React.ReactNode; label: string; children: React.ReactNode; className?: string }) {
  return (
    <li className={cn("flex gap-4", className)}>
      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-bronze-strong">{icon}</span>
      <div>
        <p className="text-xs font-semibold tracking-[0.16em] text-stone uppercase">{label}</p>
        <div className="mt-1 text-[0.98rem] text-charcoal">{children}</div>
      </div>
    </li>
  );
}
