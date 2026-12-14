import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CategorySummary } from "@/lib/types";
import { ForgedImage } from "@/components/public/forged-image";

export function CategoryCard({ category, showDescription = true }: { category: CategorySummary; showDescription?: boolean }) {
  return (
    <article className="group relative">
      <ForgedImage
        image={category.cover}
        ratio="4/5"
        sizes="(min-width: 1024px) 30vw, 45vw"
        imgClassName="transition-transform duration-700 ease-[var(--ease-forge)] group-hover:scale-[1.03]"
      />
      <div className="mt-3 flex items-start justify-between gap-2 sm:mt-4 sm:gap-4">
        <div>
          <h3 className="font-serif text-[1.15rem] leading-tight text-charcoal sm:text-[1.45rem]">
            <Link href={`/collections/${category.slug}`} className="after:absolute after:inset-0">
              {category.name}
            </Link>
          </h3>
          {showDescription && category.description && <p className="mt-1.5 hidden max-w-sm text-sm leading-relaxed text-stone sm:block">{category.description}</p>}
        </div>
        <ArrowRight className="mt-1 h-4 w-4 shrink-0 sm:mt-2 text-bronze transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
      </div>
      <span className="sr-only">Explore collection</span>
      <span aria-hidden className="pointer-events-none absolute -inset-1.5 hidden ring-2 ring-bronze-strong group-has-[a:focus-visible]:block" />
    </article>
  );
}
