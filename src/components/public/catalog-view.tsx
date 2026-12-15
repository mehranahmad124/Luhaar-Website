import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { getCategories, getFilterOptions, getSettings, searchProducts } from "@/lib/data/public";
import { catalogHref, type CatalogQuery } from "@/lib/catalog";
import { PRODUCT_SORTS, type CategorySummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AutoSubmitForm } from "@/components/public/auto-submit";
import { MobileCollapse } from "@/components/public/mobile-collapse";
import { inquiryItemFor, ProductGrid } from "@/components/public/product-card";
import { JsonLd } from "@/components/public/json-ld";
import { GridToggle } from "@/components/public/grid-toggle";
import { itemListJsonLd } from "@/lib/seo/jsonld";
import { AddAllToList } from "@/components/public/add-all-to-list";

interface Props {
  basePath: string;
  query: CatalogQuery;
  categorySlug?: string;
  subcategories?: CategorySummary[];
  allCategories?: CategorySummary[];
  showSearchBox?: boolean;
}

export async function CatalogView({ basePath, query, categorySlug, subcategories = [], allCategories = [], showSearchBox = true }: Props) {
  const settings = await getSettings();
  const perPage = settings.preferences.products_per_page;
  const [result, filterOptions, categories] = await Promise.all([
    searchProducts({ query: query.query, categorySlug, filters: query.filters, sort: query.sort, page: query.page, perPage }),
    getFilterOptions(categorySlug),
    getCategories(),
  ]);
  // When nothing matches, suggest the main collections (other than this one) instead of a dead end.
  const suggestions = result.total === 0 ? categories.filter((c) => !c.parentId && c.slug !== categorySlug).slice(0, 8) : [];
  const pageCount = Math.max(1, Math.ceil(result.total / perPage));
  // A page past the end (old link, edited URL) would otherwise claim the catalogue is empty.
  if (query.page > pageCount) redirect(catalogHref(basePath, query, { page: pageCount }));
  const activeFilters = Object.entries(query.filters);
  const hasConstraints = Boolean(query.query) || activeFilters.length > 0;
  const sorts = query.query ? [{ value: "relevance", label: "Best match" }, ...PRODUCT_SORTS] : PRODUCT_SORTS;
  // On collection pages: add every piece shown to the inquiry list at once.
  const addAll = categorySlug && result.items.length > 1 ? <AddAllToList items={result.items.map(inquiryItemFor)} /> : null;
  const firstShown = result.total === 0 ? 0 : (query.page - 1) * perPage + 1;
  const lastShown = Math.min(result.total, query.page * perPage);

  return (
    <div>
      {(subcategories.length > 0 || allCategories.length > 0) && (
        <nav aria-label="Categories" className="-mx-[var(--spacing-gutter)] mb-8 overflow-x-auto px-[var(--spacing-gutter)] [mask-image:linear-gradient(to_right,#000_calc(100%-3rem),transparent)] [scrollbar-width:thin]">
          <ul className="flex gap-2 whitespace-nowrap">
            {allCategories.length > 0 && (
              <li>
                <Link href="/collections" aria-current={!categorySlug ? "page" : undefined} className="inline-flex min-h-10 items-center border border-line px-4 text-sm text-iron transition-colors hover:border-iron aria-[current=page]:border-iron aria-[current=page]:bg-iron aria-[current=page]:text-soft-white">
                  All pieces
                </Link>
              </li>
            )}
            {(subcategories.length > 0 ? subcategories : allCategories.filter((c) => !c.parentId)).map((c) => (
              <li key={c.id}>
                <Link
                  href={`/collections/${c.slug}`}
                  aria-current={c.slug === categorySlug ? "page" : undefined}
                  className="inline-flex min-h-10 items-center border border-line px-4 text-sm text-iron transition-colors hover:border-iron aria-[current=page]:border-iron aria-[current=page]:bg-iron aria-[current=page]:text-soft-white"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* Keyed on the query: client navigation (filter chips, pagination) keeps the page mounted, and the
          uncontrolled fields would otherwise keep showing, and resubmitting, the previous choices. */}
      <AutoSubmitForm key={catalogHref(basePath, query)} action={basePath} label="Filter products" className="mb-6 border-y border-line py-2 md:mb-8 md:py-4">
        <MobileCollapse label="Search, filter & sort" badge={activeFilters.length + (query.query ? 1 : 0)} defaultOpen={hasConstraints}>
        <div className="grid grid-cols-2 gap-3 pb-2 md:flex md:flex-wrap md:items-end md:pb-0">
            {showSearchBox && (
              <div className="col-span-2 md:w-72">
                <label htmlFor="catalog-q" className="mb-1 block text-xs font-medium tracking-wide text-stone uppercase">
                  Search
                </label>
                <input id="catalog-q" name="q" type="search" defaultValue={query.query} placeholder="Name, reference, material…" className="field-input min-h-10 py-2" />
              </div>
            )}
            {filterOptions.map((f) => (
              <div key={f.key} className="md:w-48">
                <label htmlFor={`f-${f.key}`} className="mb-1 block text-xs font-medium tracking-wide text-stone uppercase">
                  {f.label}
                </label>
                <select id={`f-${f.key}`} name={`f_${f.key}`} defaultValue={query.filters[f.key] ?? ""} className="field-input min-h-10 py-2">
                  <option value="">All</option>
                  {f.values.map((v) => (
                    <option key={v.value} value={v.value}>
                      {v.value} ({v.count})
                    </option>
                  ))}
                </select>
              </div>
            ))}
            <div className="md:w-44">
              <label htmlFor="catalog-sort" className="mb-1 block text-xs font-medium tracking-wide text-stone uppercase">
                Sort by
              </label>
              <select id="catalog-sort" name="sort" defaultValue={query.sort} className="field-input min-h-10 py-2">
                {sorts.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          <button type="submit" className="btn-primary col-span-2 min-h-10 sm:col-span-1">
            Apply
          </button>
        </div>
        </MobileCollapse>
      </AutoSubmitForm>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone" aria-live="polite">
          {result.total === 0 ? "No pieces found" : `Showing ${firstShown}–${lastShown} of ${result.total} ${result.total === 1 ? "piece" : "pieces"}`}
          {query.query && (
            <>
              {" "}
              for <span className="text-charcoal">&ldquo;{query.query}&rdquo;</span>
            </>
          )}
        </p>
        {result.items.length > 1 && !hasConstraints && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            {addAll}
            <GridToggle />
          </div>
        )}
        {hasConstraints && (
          <div className="flex flex-wrap items-center gap-2">
            {addAll}
            {result.items.length > 1 && <GridToggle />}
            {activeFilters.map(([key, value]) => {
              const rest = { ...query.filters };
              delete rest[key];
              return (
                <Link key={key} href={catalogHref(basePath, query, { filters: rest, page: 1 })} className="inline-flex min-h-8 items-center gap-1.5 bg-sandstone/70 px-3 text-xs text-charcoal hover:bg-sandstone">
                  {value} <X className="h-3 w-3" aria-hidden />
                  <span className="sr-only">Remove filter</span>
                </Link>
              );
            })}
            <Link href={basePath} className="inline-flex min-h-8 items-center text-xs text-charcoal link-underline">
              Clear all
            </Link>
          </div>
        )}
      </div>

      {result.items.length > 0 ? (
        <>
          <ProductGrid products={result.items} priorityCount={4} adjustable />
          {!query.query && <JsonLd data={itemListJsonLd(result.items, firstShown - 1)} />}
        </>
      ) : (
        <div className="border border-dashed border-line bg-soft-white/60 px-6 py-16 text-center">
          <h2 className="font-serif text-2xl text-charcoal">{hasConstraints ? "No pieces match your search" : "New pieces are on their way"}</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-stone">
            {hasConstraints
              ? "Try a different word, remove a filter, or browse all collections. You can also ask us directly — we may be able to make what you are looking for."
              : "This collection is being photographed and catalogued. Contact us to ask about pieces that are not yet listed."}
          </p>
          {suggestions.length > 0 && (
            <nav aria-label="Browse a collection" className="mx-auto mt-6 max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.16em] text-stone uppercase">Browse a collection</p>
              <ul className="mt-3 flex flex-wrap justify-center gap-2">
                {suggestions.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/collections/${c.slug}`} className="inline-flex min-h-10 items-center border border-line bg-parchment px-4 text-sm text-charcoal transition-colors hover:border-iron">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {hasConstraints && (
              <Link href={basePath} className="btn-outline">
                Clear search
              </Link>
            )}
            <Link href="/contact" className="btn-primary">
              Ask about a piece
            </Link>
          </div>
        </div>
      )}

      {pageCount > 1 && (
        <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-1.5">
          <PageLink href={catalogHref(basePath, query, { page: query.page - 1 })} disabled={query.page <= 1} label="Previous page">
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </PageLink>
          {pageNumbers(query.page, pageCount).map((n, i) =>
            n === null ? (
              <span key={`gap-${i}`} className="px-2 text-stone">
                …
              </span>
            ) : (
              <PageLink key={n} href={catalogHref(basePath, query, { page: n })} current={n === query.page} label={`Page ${n}`}>
                {n}
              </PageLink>
            ),
          )}
          <PageLink href={catalogHref(basePath, query, { page: query.page + 1 })} disabled={query.page >= pageCount} label="Next page">
            <ChevronRight className="h-4 w-4" aria-hidden />
          </PageLink>
        </nav>
      )}
    </div>
  );
}

function PageLink({ href, children, current, disabled, label }: { href: string; children: React.ReactNode; current?: boolean; disabled?: boolean; label: string }) {
  const cls = cn("grid h-10 min-w-10 place-items-center border px-2 text-sm", current ? "border-iron bg-iron text-soft-white" : "border-line text-iron hover:border-iron");
  if (disabled) return <span aria-disabled className={cn(cls, "opacity-40")}>{children}</span>;
  return (
    <Link href={href} aria-label={label} aria-current={current ? "page" : undefined} className={cls}>
      {children}
    </Link>
  );
}

export function pageNumbers(current: number, total: number): (number | null)[] {
  const set = new Set([1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1]! > 1) out.push(null);
    out.push(n);
  });
  return out;
}
