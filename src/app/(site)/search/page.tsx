import type { Metadata } from "next";
import { getSettings } from "@/lib/data/public";
import { parseCatalogQuery, type RawSearchParams } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo/metadata";
import { CatalogView } from "@/components/public/catalog-view";
import { PageIntro } from "@/components/public/page-intro";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return buildMetadata({ settings, title: "Search", description: "Search the Forged Lore catalogue.", path: "/search", noindex: true });
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const [settings, sp] = await Promise.all([getSettings(), searchParams]);
  const query = parseCatalogQuery(sp, settings.preferences.default_sort);
  return (
    <>
      <PageIntro
        title={query.query ? `Results for “${query.query}”` : "Search the catalogue"}
        intro={query.query ? undefined : "Search by product name, reference number, collection, material or description."}
        crumbs={[{ name: "Search", href: "/search" }]}
      />
      <section aria-label="Search results" className="site-container pb-[var(--spacing-section)]">
        <CatalogView basePath="/search" query={query} />
      </section>
    </>
  );
}
