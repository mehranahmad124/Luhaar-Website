"use client";

import "./globals.css";

/**
 * Last-resort page for a failure in the root layout itself (pages have their own error.tsx).
 * It replaces the whole document, so it carries its own <html> and needs no data.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="grid min-h-dvh place-items-center bg-parchment px-6 text-center font-sans text-charcoal">
        <main className="max-w-md">
          <h1 className="font-serif text-4xl">Something went wrong</h1>
          <p className="mt-4 text-stone">The site could not load just now. Please try again in a moment.</p>
          <div className="mt-8 flex justify-center gap-3">
            <button type="button" onClick={reset} className="btn-primary">
              Try again
            </button>
            {/* A full page load, not client navigation: the app around this page has failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="btn-outline">
              Home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
