import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { findRedirect, getCategories, getSettings } from "@/lib/data/public";
import { parseCatalogQuery, type RawSearchParams } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo/metadata";
import type { CategorySummary } from "@/lib/types";
import { CatalogView } from "@/components/public/catalog-view";
import { PageIntro } from "@/components/public/page-intro";
import { collectionDescription } from "@/lib/seo/descriptions";
import Link from "next/link";
import { FileText } from "lucide-react";

type Params = Promise<{ slug: string }>;

function trail(category: CategorySummary, all: CategorySummary[]) {
  const chain: CategorySummary[] = [category];
  let parent = all.find((c) => c.id === category.parentId);
  while (parent && chain.length < 6) {
    chain.unshift(parent);
    parent = all.find((c) => c.id === parent!.parentId);
  }
  return chain;
}

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: Promise<RawSearchParams> }): Promise<Metadata> {
  const [{ slug }, settings, categories, sp] = await Promise.all([params, getSettings(), getCategories(), searchParams]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) return {};
  return buildMetadata({
    settings,
    title: category.seoTitle || `${category.name} — Hand-Forged Iron`,
    description: category.seoDescription || collectionDescription(category, settings.business.name, settings.business.location),
    path: `/collections/${category.slug}`,
    image: category.seoImage ?? category.cover,
    noindex: category.noindex || Object.keys(sp).length > 0,
  });
}

export default async function CategoryPage({ params, searchParams }: { params: Params; searchParams: Promise<RawSearchParams> }) {
  const [{ slug }, settings, categories, sp] = await Promise.all([params, getSettings(), getCategories(), searchParams]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) {
    const redirect = await findRedirect(`/collections/${slug}`);
    if (redirect) permanentRedirect(redirect.destination);
    notFound();
  }
  const query = parseCatalogQuery(sp, settings.preferences.default_sort);
  const chain = trail(category, categories);
  const children = categories.filter((c) => c.parentId === category.id);
  const siblings = category.parentId ? categories.filter((c) => c.parentId === category.parentId) : [];

  return (
    <>
      <PageIntro
        title={category.name}
        intro={category.description}
        eyebrow="Collection"
        crumbs={[{ name: "Collections", href: "/collections" }, ...chain.map((c) => ({ name: c.name, href: `/collections/${c.slug}` }))]}
      />
      <section aria-label={`${category.name} pieces`} className="site-container pb-[var(--spacing-section)]">
        <p className="-mt-4 mb-6 flex justify-end md:-mt-8">
          <Link href={`/collections/${category.slug}/line-sheet`} className="inline-flex min-h-10 items-center gap-2 text-sm text-iron hover:text-charcoal">
            <FileText className="h-4 w-4" aria-hidden />
            <span className="link-underline">Printable line sheet</span>
          </Link>
        </p>
        <CatalogView
          basePath={`/collections/${category.slug}`}
          query={query}
          categorySlug={category.slug}
          subcategories={children.length ? children : siblings}
        />
      </section>
    </>
  );
}
