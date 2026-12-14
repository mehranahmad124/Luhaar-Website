"use client";

import Link from "next/link";
import { useEffect } from "react";
import { clearRecentlyViewed, recordProductView, useRecentlyViewed } from "@/lib/recently-viewed";
import type { SavedProduct } from "@/lib/saved-product";
import { cn } from "@/lib/utils";

/**
 * "Recently viewed" row. Pass `current` on a product page to record the visit and leave
 * that piece out of the row. Renders nothing until the visitor has viewed other pieces.
 */
export function RecentlyViewed({ current, className, limit = 6 }: { current?: SavedProduct; className?: string; limit?: number }) {
  const all = useRecentlyViewed();
  const items = all.filter((i) => i.slug !== current?.slug).slice(0, limit);

  const slug = current?.slug;
  useEffect(() => {
    if (current) recordProductView(current);
    // Record once per product, not on every re-render with an equal object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  if (!items.length) return null;

  return (
    <section aria-labelledby="recent-heading" className={cn("print:hidden", className)}>
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 id="recent-heading" className="text-[0.72rem] font-semibold tracking-[0.2em] text-charcoal uppercase">
          Recently viewed
        </h2>
        <button type="button" onClick={clearRecentlyViewed} className="inline-flex min-h-11 items-center text-sm text-stone underline underline-offset-4 hover:text-charcoal">
          Clear
        </button>
      </div>
      <ul className="-mx-[var(--spacing-gutter)] flex snap-x scroll-px-[var(--spacing-gutter)] gap-4 overflow-x-auto px-[var(--spacing-gutter)] pb-2 [scrollbar-width:thin] sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
        {items.map((item) => (
          <li key={item.slug} className="w-32 shrink-0 snap-start sm:w-auto">
            <Link href={`/products/${item.slug}`} className="group block">
              <div className="aspect-[4/5] overflow-hidden border border-line/70 bg-sandstone/40">
                {item.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- small stored thumbnail URL
                  <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                )}
              </div>
              <p className="mt-2 font-serif text-[1.02rem] leading-snug text-charcoal group-hover:underline">{item.name}</p>
              <p className="mt-0.5 text-[0.7rem] tracking-wide text-stone">Ref. {item.sku}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
