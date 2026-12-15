import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CollectionPager } from "@/lib/catalog";
import type { ProductCard } from "@/lib/types";
import { PagerKeys } from "@/components/public/pager-keys";

/** "‹ Previous · 3 of 12 in Bracelets · Next ›": browse a collection piece by piece. */
export function ProductPager({ pager, collection }: { pager: CollectionPager<ProductCard>; collection: string }) {
  const { previous, next, position, total } = pager;
  return (
    <nav aria-label={`More from ${collection}`} className="flex items-center gap-1 text-sm text-iron print:hidden">
      {previous ? (
        <Link href={`/products/${previous.slug}`} rel="prev" aria-keyshortcuts="ArrowLeft" title={previous.name} className="inline-flex min-h-10 items-center gap-1 pr-2 hover:text-charcoal">
          <ChevronLeft className="h-4 w-4" aria-hidden />
          <span className="sr-only sm:not-sr-only">Previous</span>
          <span className="sr-only">: {previous.name}</span>
        </Link>
      ) : (
        <span aria-hidden className="inline-flex min-h-10 items-center gap-1 pr-2 opacity-35">
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Previous</span>
        </span>
      )}
      <span className="px-1 text-xs tracking-wide text-stone tabular-nums">
        {position} of {total}
        <span className="hidden md:inline"> in {collection}</span>
      </span>
      {next ? (
        <Link href={`/products/${next.slug}`} rel="next" aria-keyshortcuts="ArrowRight" title={next.name} className="inline-flex min-h-10 items-center gap-1 pl-2 hover:text-charcoal">
          <span className="sr-only sm:not-sr-only">Next</span>
          <span className="sr-only">: {next.name}</span>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <span aria-hidden className="inline-flex min-h-10 items-center gap-1 pl-2 opacity-35">
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
      <PagerKeys previousHref={previous ? `/products/${previous.slug}` : null} nextHref={next ? `/products/${next.slug}` : null} />
    </nav>
  );
}
