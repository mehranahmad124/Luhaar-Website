import Link from "next/link";
import type { ProductCard as Card } from "@/lib/types";
import { mediaThumbUrl } from "@/lib/media";
import { ForgedImage } from "@/components/public/forged-image";
import { InquiryListToggle } from "@/components/public/inquiry-list-button";

/** The data an inquiry list entry needs, taken from a product. */
export function inquiryItemFor(product: Card) {
  return {
    slug: product.slug,
    name: product.name,
    sku: product.sku,
    image: product.image && !product.image.isPlaceholder ? mediaThumbUrl(product.image.path) : undefined,
    imageAlt: product.image?.alt,
  };
}

export function ProductCard({ product, priority }: { product: Card; priority?: boolean }) {
  return (
    <article className="group relative flex flex-col">
      <div className="relative overflow-hidden border border-line/70 bg-soft-white">
        <ForgedImage
          image={product.image}
          ratio="4/5"
          fit="contain"
          sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw"
          priority={priority}
          imgClassName="transition-transform duration-700 ease-[var(--ease-forge)] group-hover:scale-[1.03]"
        />
        {product.isNewArrival && (
          <span className="card-badge absolute top-3 right-3 bg-parchment/95 px-2 py-1 text-[0.62rem] font-semibold tracking-[0.18em] text-bronze-strong uppercase">
            New
          </span>
        )}
        <InquiryListToggle item={inquiryItemFor(product)} />
      </div>
      <div className="flex flex-1 flex-col pt-4">
        {product.category && <p className="card-category text-[0.68rem] font-semibold tracking-[0.18em] text-bronze-strong uppercase">{product.category.name}</p>}
        <h3 className="card-title mt-1.5 font-serif text-[1.3rem] leading-snug text-charcoal">
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 text-xs tracking-wide text-stone">Ref. {product.sku}</p>
        <span aria-hidden className="card-more mt-3 text-sm text-charcoal underline decoration-bronze/50 underline-offset-[5px] transition-colors group-hover:decoration-bronze-strong">
          View details
        </span>
      </div>
      {/* Visible focus ring for the stretched link */}
      <span aria-hidden className="pointer-events-none absolute -inset-1.5 hidden rounded-sm ring-2 ring-bronze-strong group-has-[a:focus-visible]:block" />
    </article>
  );
}

export function ProductGrid({ products, priorityCount = 0, adjustable = false }: { products: Card[]; priorityCount?: number; adjustable?: boolean }) {
  return (
    <ul className={`${adjustable ? "product-grid " : ""}grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4 xl:gap-x-8`}>
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
