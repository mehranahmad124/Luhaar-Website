import type { Metadata } from "next";
import { getCategories, getSettings } from "@/lib/data/public";
import { parseCatalogQuery, type RawSearchParams } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo/metadata";
import { CatalogView } from "@/components/public/catalog-view";
import { CategoryCard } from "@/components/public/category-card";
import { PageIntro } from "@/components/public/page-intro";
import { RecentlyViewed } from "@/components/public/recently-viewed";

export async function generateMetadata({ searchParams }: { searchParams: Promise<RawSearchParams> }): Promise<Metadata> {
  const [settings, sp] = await Promise.all([getSettings(), searchParams]);
  const filtered = Object.keys(sp).length > 0;
  return buildMetadata({
    settings,
    title: "Hand-Forged Iron Collections",
    description: "Browse Craftvik's collections of hand-forged knives, iron bracelets, rings, brooches, pendants and Viking- and medieval-inspired accessories.",
    path: "/collections",
    noindex: filtered,
  });
}

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const [settings, categories, sp] = await Promise.all([getSettings(), getCategories(), searchParams]);
  const query = parseCatalogQuery(sp, settings.preferences.default_sort);
  const topLevel = categories.filter((c) => !c.parentId);
  const browsing = !query.query && Object.keys(query.filters).length === 0 && query.page === 1;

  return (
    <>
      <PageIntro
        title="Collections"
        eyebrow="The catalogue"
        intro="Every piece in our catalogue is forged by hand. Browse by collection, or search the full catalogue by name, reference or material."
        crumbs={[{ name: "Collections", href: "/collections" }]}
      />
      {browsing && topLevel.length > 0 && (
        <section aria-labelledby="browse-collections" className="site-container pb-[var(--spacing-section)]">
          <h2 id="browse-collections" className="sr-only">
            Browse by collection
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4">
            {topLevel.map((c) => (
              <li key={c.id}>
                <CategoryCard category={c} showDescription={false} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="all-pieces" className="site-container pb-[var(--spacing-section)]">
        <h2 id="all-pieces" className="heading-title mb-8">
          All pieces
        </h2>
        <CatalogView basePath="/collections" query={query} allCategories={categories} />
      </section>
      {browsing && <RecentlyViewed className="site-container pb-[var(--spacing-section)]" />}
    </>
  );
}
