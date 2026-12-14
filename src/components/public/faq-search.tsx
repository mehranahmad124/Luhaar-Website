"use client";

import { useEffect, useId, useState } from "react";
import { Search, X } from "lucide-react";

/**
 * Filters the FAQ's <details> items (children of #listId) as the visitor types and opens the
 * matches. The questions are rendered on the server; this only hides and shows them.
 */
export function FaqSearch({ listId, total }: { listId: string; total: number }) {
  const id = useId();
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(total);

  useEffect(() => {
    const list = document.getElementById(listId);
    if (!list) return;
    const items = [...list.querySelectorAll<HTMLDetailsElement>(":scope > details")];
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    let count = 0;
    items.forEach((item, i) => {
      const text = (item.textContent ?? "").toLowerCase();
      const match = words.every((w) => text.includes(w));
      item.hidden = !match;
      if (match) count++;
      // Searching opens what matches; clearing the box returns to the first question open.
      item.open = words.length ? match : i === 0;
    });
    setShown(count);
  }, [q, listId]);

  return (
    <div className="mb-8 max-w-3xl">
      <label htmlFor={`${id}-q`} className="sr-only">
        Search the questions
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone" aria-hidden />
        <input
          id={`${id}-q`}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search the questions, e.g. shipping, custom, wholesale"
          autoComplete="off"
          className="field-input pr-11 pl-10 [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} className="absolute top-1/2 right-1 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-stone hover:text-charcoal" aria-label="Clear search">
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>
      <p className="mt-2 text-sm text-stone" aria-live="polite">
        {q.trim() ? (shown ? `${shown} of ${total} ${total === 1 ? "question" : "questions"}` : "No questions match. Try another word, or ask us directly below.") : ""}
      </p>
    </div>
  );
}
