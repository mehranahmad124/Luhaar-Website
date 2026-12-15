import { stripMarkdown } from "@/lib/utils";

/** Search results show about 155–160 characters of a description. */
export const DESCRIPTION_MAX = 160;

const sentence = (text: string) => {
  const t = stripMarkdown(text).trim();
  return t && !/[.!?]$/.test(t) ? `${t}.` : t;
};

/**
 * A meta description from the page's own text, topped up with whole extra sentences while they
 * fit. Used only when admin has not written an SEO description for the page.
 */
export function fillDescription(base: string, extras: string[], max = DESCRIPTION_MAX): string {
  let out = sentence(base);
  for (const extra of extras) {
    const next = out ? `${out} ${extra}` : extra;
    if (next.length <= max) out = next;
  }
  return out;
}

/** "Sialkot, Pakistan" → "Sialkot"; empty when no location is set. */
export function cityOf(location: string): string {
  return location.split(",")[0]?.trim() ?? "";
}

export function productDescription(p: { shortDescription: string; description: string; sku: string }, location: string): string {
  return fillDescription(p.shortDescription || p.description.split(/\n\s*\n/)[0] || "", [
    ...(location ? [`Hand-forged in ${location}.`] : []),
    `Ref. ${p.sku}.`,
    "Ask us about wholesale orders, custom sizes and shipping.",
  ]);
}

export function collectionDescription(c: { name: string; description: string }, business: string, location: string): string {
  const name = c.name.toLowerCase();
  return fillDescription(c.description || `Hand-forged ${name}.`, [
    location ? `Browse ${business}'s ${name}, made by hand in ${location}.` : `Browse ${business}'s ${name}, made by hand.`,
    "Wholesale, custom and international orders welcome.",
  ]);
}

/** Descriptive default titles for the main pages, used when admin has not set an SEO title. */
export function systemPageTitle(systemKey: string, title: string, location: string): string {
  const city = cityOf(location);
  const suffix: Record<string, string> = {
    about: city ? `Hand-Forged Iron Makers in ${city}` : "Hand-Forged Iron Makers",
    craftsmanship: "How We Forge by Hand",
    custom_forging: "Made-to-Order Ironwork",
    contact: "Wholesale & Custom Inquiries",
  };
  return suffix[systemKey] ? `${title} — ${suffix[systemKey]}` : title;
}
