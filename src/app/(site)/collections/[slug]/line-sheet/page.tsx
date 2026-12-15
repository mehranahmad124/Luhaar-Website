import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getSettings, searchProducts } from "@/lib/data/public";
import { absoluteUrl } from "@/lib/env";
import { buildMetadata } from "@/lib/seo/metadata";
import type { ProductCard } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { ForgedImage } from "@/components/public/forged-image";
import { PrintButton } from "@/components/public/print-button";

type Params = Promise<{ slug: string }>;
export const revalidate = 900;

/** The search returns at most 100 per call; a line sheet stops at 500 pieces. */
const PAGE = 100;
const MAX_PAGES = 5;

async function allPieces(categorySlug: string, sort: Parameters<typeof searchProducts>[0]["sort"]): Promise<ProductCard[]> {
  const first = await searchProducts({ categorySlug, sort, page: 1, perPage: PAGE });
  const pages = Math.min(MAX_PAGES, Math.ceil(first.total / PAGE));
  const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => searchProducts({ categorySlug, sort, page: i + 2, perPage: PAGE })));
  return [first, ...rest].flatMap((r) => r.items);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const [{ slug }, settings, categories] = await Promise.all([params, getSettings(), getCategories()]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) return {};
  return buildMetadata({ settings, title: `${category.name} — Line Sheet`, description: `Printable list of ${category.name.toLowerCase()} pieces.`, path: `/collections/${slug}/line-sheet`, noindex: true });
}

/** A printable list of every piece in a collection — photo, name and reference — for buyers and stockists. */
export default async function LineSheetPage({ params }: { params: Params }) {
  const [{ slug }, settings, categories] = await Promise.all([params, getSettings(), getCategories()]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  const pieces = await allPieces(category.slug, settings.preferences.default_sort);
  const { business } = settings;

  return (
    <div className="site-container py-10 print:p-0">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4 print:hidden">
        <Link href={`/collections/${category.slug}`} className="inline-flex min-h-10 items-center text-sm text-iron link-underline">
          ← Back to {category.name}
        </Link>
        <div className="flex items-center gap-4">
          <p className="text-sm text-stone">Choose “Save as PDF” in the print window for a PDF copy.</p>
          <PrintButton label="Print line sheet" />
        </div>
      </div>

      <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-charcoal pb-4">
        <div>
          <p className="font-serif text-3xl text-charcoal">{business.name}</p>
          <h1 className="mt-1 text-xs font-semibold tracking-[0.2em] text-stone uppercase">
            {category.name} — line sheet · {pieces.length} {pieces.length === 1 ? "piece" : "pieces"}
          </h1>
        </div>
        <p className="text-right text-xs leading-relaxed text-iron">
          {[business.email, business.phone, business.location].filter(Boolean).map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
          <span className="block">{absoluteUrl(`/collections/${category.slug}`)}</span>
        </p>
      </header>

      {pieces.length === 0 ? (
        <p className="py-16 text-center text-stone">There are no pieces in this collection yet.</p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-4 print:gap-x-4 print:gap-y-5">
          {pieces.map((p) => (
            <li key={p.id} className="break-inside-avoid">
              <ForgedImage image={p.image} ratio="1/1" eager sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw" className="border border-line" />
              <p className="mt-2 text-sm leading-snug font-medium text-charcoal">
                <Link href={`/products/${p.slug}`} className="hover:underline print:no-underline">
                  {p.name}
                </Link>
              </p>
              <p className="text-xs text-stone">Ref. {p.sku}</p>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-8 border-t border-line pt-3 text-[0.7rem] text-stone">
        {business.name} · prepared {formatDate(new Date())} · Each piece is forged by hand; small variations in size, texture and tone are part of its character.
        Quote the reference numbers in your inquiry for prices, quantities and lead times.
      </p>
    </div>
  );
}
