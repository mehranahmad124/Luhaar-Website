"use client";

import Link from "next/link";

export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="site-container grid min-h-[50vh] place-items-center py-24 text-center">
      <div className="max-w-md">
        <h1 className="heading-title">Something went wrong</h1>
        <p className="mt-4 text-stone">We could not load this page. Please try again in a moment.</p>
        <div className="mt-8 flex justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">
            Try again
          </button>
          <Link href="/" className="btn-outline">
            Home
          </Link>
        </div>
      </div>
    </section>
  );
}
