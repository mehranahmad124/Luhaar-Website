import type { Metadata } from "next";
import { getHomepage, getSettings } from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo/metadata";
import { HomepageView } from "@/components/public/homepage-view";
import { JsonLd } from "@/components/public/json-ld";
import { websiteJsonLd } from "@/lib/seo/jsonld";

export const revalidate = 900;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return buildMetadata({ settings, path: "/", title: settings.seo.default_title, absoluteTitle: true });
}

export default async function HomePage() {
  const [sections, settings] = await Promise.all([getHomepage(), getSettings()]);
  return (
    <>
      <HomepageView sections={sections} />
      <JsonLd data={websiteJsonLd(settings)} />
    </>
  );
}
