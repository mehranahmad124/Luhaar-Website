"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import type { SearchSuggestion } from "@/app/api/search/route";
import { useRecentlyViewed } from "@/lib/recently-viewed";
import { cn } from "@/lib/utils";

type Result = { status: "idle" } | { status: "loading" } | { status: "done"; q: string; items: SearchSuggestion[]; total: number } | { status: "error" };

interface Option {
  href: string;
  name: string;
  sku: string;
  meta: string | null;
  image: string | null | undefined;
}

/**
 * Header search. Without JavaScript it is a plain link to /search; with it, a panel that shows
 * matching pieces as you type (press "/" anywhere to open it).
 */
export function SearchLauncher() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Link
        href="/search"
        prefetch={false}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          setOpen(true);
        }}
        className="grid h-11 w-11 place-items-center rounded-full text-iron transition-colors hover:bg-sandstone/60"
        aria-label="Search the catalogue"
        aria-haspopup="dialog"
        title="Search (press /)"
      >
        <Search className="h-[1.15rem] w-[1.15rem]" aria-hidden />
      </Link>
      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === dialogRef.current && setOpen(false)}
        aria-label="Search the catalogue"
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-parchment p-0 text-charcoal backdrop:bg-charcoal/45 sm:mx-auto sm:mt-[9vh] sm:mb-auto sm:h-fit sm:max-h-[80vh] sm:w-[min(40rem,calc(100vw-2rem))] sm:border sm:border-line sm:shadow-[var(--shadow-lift)]"
      >
        {open && <SearchPanel onClose={() => setOpen(false)} />}
      </dialog>
    </>
  );
}

function SearchPanel({ onClose }: { onClose: () => void }) {
  const id = useId();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [result, setResult] = useState<Result>({ status: "idle" });
  const [active, setActive] = useState(-1);
  const recent = useRecentlyViewed();
  const term = q.trim();

  useEffect(() => {
    if (term.length < 2) {
      setResult({ status: "idle" });
      return;
    }
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      setResult((r) => (r.status === "done" ? r : { status: "loading" }));
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { items: SearchSuggestion[]; total: number };
        setResult({ status: "done", q: term, items: data.items, total: data.total });
      } catch (e) {
        if ((e as Error).name !== "AbortError") setResult({ status: "error" });
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [term]);

  const showingRecent = term.length < 2;
  const options: Option[] = showingRecent
    ? recent.slice(0, 5).map((r) => ({ href: `/products/${r.slug}`, name: r.name, sku: r.sku, meta: null, image: r.image }))
    : result.status === "done"
      ? result.items.map((r) => ({ href: `/products/${r.slug}`, name: r.name, sku: r.sku, meta: r.category, image: r.image }))
      : [];
  const allHref = `/search?q=${encodeURIComponent(term)}`;

  useEffect(() => setActive(-1), [term, result.status]);

  const optionId = (i: number) => `${id}-opt-${i}`;

  return (
    <div className="flex h-full max-h-[inherit] flex-col">
      <form
        action="/search"
        method="get"
        role="search"
        className="flex items-center gap-2 border-b border-line px-3 sm:px-4"
        onSubmit={(e) => {
          e.preventDefault();
          const pick = options[active];
          if (pick) router.push(pick.href);
          else if (term) router.push(allHref);
        }}
      >
        <Search className="h-5 w-5 shrink-0 text-stone" aria-hidden />
        <label htmlFor={`${id}-q`} className="sr-only">
          Search the catalogue
        </label>
        <input
          id={`${id}-q`}
          name="q"
          type="search"
          autoFocus
          autoComplete="off"
          enterKeyHint="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            // A search field would use the first Escape to clear itself; close the panel instead.
            if (e.key === "Escape") {
              e.preventDefault();
              onClose();
              return;
            }
            if (!options.length) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => (a + 1) % options.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => (a <= 0 ? options.length - 1 : a - 1));
            }
          }}
          role="combobox"
          aria-expanded={options.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? optionId(active) : undefined}
          placeholder="Search by name, reference or material"
          className="min-h-16 w-full min-w-0 flex-1 bg-transparent text-[1.05rem] text-charcoal placeholder:text-stone focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {result.status === "loading" && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-stone" aria-hidden />}
        <button type="button" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-sandstone/60" aria-label="Close search">
          <X className="h-5 w-5" aria-hidden />
        </button>
      </form>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-4">
        {options.length > 0 && (
          <>
            <p className="px-2 pb-2 text-[0.68rem] font-semibold tracking-[0.18em] text-stone uppercase" id={`${id}-label`}>
              {showingRecent ? "Recently viewed" : "Pieces"}
            </p>
            <ul id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`}>
              {options.map((o, i) => (
                <li key={o.href} id={optionId(i)} role="option" aria-selected={i === active}>
                  <Link
                    href={o.href}
                    tabIndex={-1}
                    onMouseEnter={() => setActive(i)}
                    className={cn("flex items-center gap-3 rounded-sm px-2 py-2", i === active ? "bg-sandstone/70" : "hover:bg-sandstone/40")}
                  >
                    <span className="h-14 w-11 shrink-0 overflow-hidden border border-line/70 bg-sandstone/40">
                      {o.image && (
                        // eslint-disable-next-line @next/next/no-img-element -- small thumbnail URL
                        <img src={o.image} alt="" className="h-full w-full object-cover" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-serif text-[1.1rem] text-charcoal">{o.name}</span>
                      <span className="block truncate text-xs text-stone">
                        {o.meta ? `${o.meta} · ` : ""}Ref. {o.sku}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

        <div aria-live="polite" className="px-2">
          {result.status === "done" && result.items.length === 0 && (
            <p className="py-6 text-center text-sm text-stone">
              No pieces match &ldquo;{result.q}&rdquo;. Try a material, a collection or a reference number.
            </p>
          )}
          {result.status === "error" && <p className="py-6 text-center text-sm text-stone">Search is not available right now. Press Enter for the full search page.</p>}
          {showingRecent && options.length === 0 && <p className="py-6 text-center text-sm text-stone">Type at least two letters, for example &ldquo;ring&rdquo; or &ldquo;knife&rdquo;.</p>}
          {result.status === "done" && result.total > 0 && !showingRecent && (
            <p className="sr-only">
              {result.total} {result.total === 1 ? "piece" : "pieces"} found
            </p>
          )}
        </div>

        {!showingRecent && result.status === "done" && result.total > 0 && (
          <Link href={allHref} className="mt-2 flex min-h-12 items-center justify-between gap-2 border-t border-line px-2 pt-2 text-sm font-medium text-charcoal hover:text-bronze-strong">
            See all {result.total} {result.total === 1 ? "result" : "results"} for &ldquo;{result.q}&rdquo;
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        )}
      </div>
    </div>
  );
}
