import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data/public";
import { notFoundMetadata, notFoundTitle } from "@/lib/seo/metadata";
import { KeepDocumentTitle } from "@/components/public/keep-document-title";

// Next uses this (not the page's generateMetadata) when a route calls notFound().
export async function generateMetadata(): Promise<Metadata> {
  return notFoundMetadata(await getSettings());
}

export default async function NotFound() {
  const settings = await getSettings();
  return (
    <section className="site-container grid min-h-[60vh] place-items-center py-24 text-center">
      <KeepDocumentTitle title={notFoundTitle(settings)} />
      <div className="max-w-xl">
        <p className="font-serif text-7xl text-bronze" aria-hidden>
          404
        </p>
        <h1 className="heading-title mt-4">This page could not be found</h1>
        <p className="mt-4 leading-relaxed text-stone">
          The page may have moved, or the piece may no longer be in our catalogue. Try searching, or browse our collections.
        </p>
        <form action="/search" method="get" role="search" className="mx-auto mt-8 flex max-w-md gap-2">
          <label htmlFor="nf-q" className="sr-only">
            Search the catalogue
          </label>
          <input id="nf-q" name="q" type="search" placeholder="Search the catalogue" className="field-input" />
          <button type="submit" className="btn-primary">
            Search
          </button>
        </form>
        <div className="mt-4 flex flex-wrap justify-center gap-x-6 text-sm">
          <Link href="/" className="link-underline inline-block py-3">
            Home
          </Link>
          <Link href="/collections" className="link-underline inline-block py-3">
            Collections
          </Link>
          <Link href="/contact" className="link-underline inline-block py-3">
            Contact
          </Link>
        </div>
      </div>
    </section>
  );
}
