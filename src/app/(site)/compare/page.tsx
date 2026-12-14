import type { Metadata } from "next";
import Link from "next/link";
import { X } from "lucide-react";
import { getProductBySlug, getSettings } from "@/lib/data/public";
import { COMPARE_MAX, compareRows, compareUrl, parseSharedPieces } from "@/lib/inquiry-list";
import { buildMetadata } from "@/lib/seo/metadata";
import type { ProductDetail } from "@/lib/types";
import { firstParam } from "@/lib/utils";
import { CompareTable } from "@/components/public/compare-table";
import { ForgedImage } from "@/components/public/forged-image";
import { PageIntro } from "@/components/public/page-intro";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  // Every combination of pieces is its own URL, so none are indexed.
  return buildMetadata({ settings, title: "Compare Pieces", description: "Compare the specifications of pieces side by side.", path: "/compare", noindex: true });
}

export default async function ComparePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const slugs = parseSharedPieces(firstParam(sp.pieces)).slice(0, COMPARE_MAX);
  // Looked up again on the server: unknown or unpublished pieces simply drop out.
  const products = (await Promise.all(slugs.map((s) => getProductBySlug(s)))).filter((p): p is ProductDetail => p !== null);
  const rows = compareRows(products);
  const showCustomisation = products.some((p) => p.customizationAvailable);
  const anyDifferent = rows.some((r) => !r.same) || products.length > 1;

  return (
    <>
      <PageIntro
        title="Compare pieces"
        eyebrow="Inquiry"
        intro={`Specifications side by side, for up to ${COMPARE_MAX} pieces at a time.`}
        crumbs={[
          { name: "Inquiry list", href: "/inquiry-list" },
          { name: "Compare", href: "/compare" },
        ]}
      />
      <div className="site-container pb-[var(--spacing-section)]">
        {products.length < 2 ? (
          <div className="border border-line bg-soft-white px-6 py-12 text-center">
            <h2 className="font-serif text-2xl text-charcoal">Choose at least two pieces to compare</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-stone">
              Add pieces to your inquiry list while browsing, then choose &ldquo;Compare specifications&rdquo; there.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/inquiry-list" className="btn-primary">
                Go to my inquiry list
              </Link>
              <Link href="/collections" className="btn-outline">
                Browse the collections
              </Link>
            </div>
          </div>
        ) : (
          <CompareTable canFilter={anyDifferent && rows.length > 0}>
            <div className="-mx-[var(--spacing-gutter)] overflow-x-auto px-[var(--spacing-gutter)] [scrollbar-width:thin]" role="region" aria-label="Comparison table" tabIndex={0}>
              <table className="w-full min-w-[40rem] table-fixed border-collapse text-sm">
                <caption className="sr-only">Specifications of {products.map((p) => p.name).join(", ")}</caption>
                <colgroup>
                  <col className="w-32 sm:w-44" />
                  {products.map((p) => (
                    <col key={p.id} />
                  ))}
                </colgroup>
                <thead>
                  <tr>
                    <td className="sticky left-0 z-10 bg-parchment" />
                    {products.map((p) => (
                      <th key={p.id} scope="col" className="px-3 pb-5 text-left align-top font-normal">
                        <Link href={`/products/${p.slug}`} className="group block">
                          <ForgedImage image={p.images[0] ?? p.image} ratio="4/5" sizes="(min-width: 1024px) 20vw, 40vw" className="border border-line/70" />
                          <span className="mt-3 block font-serif text-lg leading-snug text-charcoal group-hover:underline">{p.name}</span>
                        </Link>
                        <span className="mt-1 block text-xs tracking-wide text-stone">Ref. {p.sku}</span>
                        <Link
                          href={compareUrl(products.filter((o) => o.id !== p.id).map((o) => o.slug))}
                          className="mt-1 inline-flex min-h-11 items-center gap-1 text-xs text-stone underline underline-offset-4 hover:text-charcoal"
                          aria-label={`Remove ${p.name} from the comparison`}
                        >
                          <X className="h-3 w-3" aria-hidden /> Remove
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="border-t border-line">
                  <Row label="Collection" values={products.map((p) => p.category?.name ?? "")} />
                  <Row label="Summary" values={products.map((p) => p.shortDescription)} alwaysShow />
                  {rows.map((r) => (
                    <Row key={r.key} label={r.label} values={r.values} same={r.same} />
                  ))}
                  {showCustomisation && <Row label="Customisation" values={products.map((p) => (p.customizationAvailable ? "Available on request" : "Not offered"))} />}
                  <tr>
                    <td className="sticky left-0 z-10 bg-parchment" />
                    {products.map((p) => (
                      <td key={p.id} className="px-3 pt-5 align-top">
                        <Link href={`/products/${p.slug}#inquire`} className="btn-outline w-full justify-center px-3">
                          Inquire
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </CompareTable>
        )}
      </div>
    </>
  );
}

function Row({ label, values, same, alwaysShow }: { label: string; values: string[]; same?: boolean; alwaysShow?: boolean }) {
  if (values.every((v) => !v.trim())) return null;
  const allSame = same ?? values.every((v) => v.trim().toLowerCase() === values[0]?.trim().toLowerCase());
  return (
    <tr data-same={allSame && !alwaysShow ? "" : undefined} className="border-b border-line">
      <th scope="row" className="sticky left-0 z-10 bg-parchment py-3 pr-3 text-left align-top text-xs font-semibold tracking-[0.12em] text-stone uppercase">
        {label}
      </th>
      {values.map((v, i) => (
        <td key={i} className="px-3 py-3 align-top text-charcoal">
          {v.trim() || <span className="text-stone">—</span>}
        </td>
      ))}
    </tr>
  );
}
