import Link from "next/link";

/** Fallback for URLs outside the public route group (the public site has its own styled 404). */
export default function RootNotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-parchment px-6 text-center font-sans text-charcoal">
      <div>
        <h1 className="font-serif text-4xl">Page not found</h1>
        <p className="mt-3 text-stone">The page you were looking for does not exist.</p>
        <Link href="/" className="btn-primary mt-6">
          Return home
        </Link>
      </div>
    </main>
  );
}
