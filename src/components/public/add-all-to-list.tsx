"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, ListPlus } from "lucide-react";
import { INQUIRY_LIST_MAX, type InquiryListItem } from "@/lib/inquiry-list";
import { addInquiryItems, useInquiryList } from "@/lib/inquiry-list-store";

/** Adds every piece shown on a collection page to the inquiry list, for multi-piece and wholesale inquiries. */
export function AddAllToList({ items }: { items: InquiryListItem[] }) {
  const list = useInquiryList();
  const [note, setNote] = useState("");
  const missing = items.filter((i) => !list.some((l) => l.slug === i.slug));
  const room = INQUIRY_LIST_MAX - list.length;

  if (!missing.length) {
    return (
      <Link href="/inquiry-list" className="inline-flex min-h-10 items-center gap-2 text-sm text-bronze-strong hover:text-charcoal">
        <Check className="h-4 w-4" aria-hidden />
        <span className="link-underline">All in your inquiry list</span>
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        disabled={room <= 0}
        onClick={() => {
          const added = addInquiryItems(missing);
          const left = missing.length - added;
          setNote(left > 0 ? `Added ${added}. Your list is full (${INQUIRY_LIST_MAX} pieces), so ${left} could not be added.` : `Added ${added} ${added === 1 ? "piece" : "pieces"} to your inquiry list.`);
        }}
        className="inline-flex min-h-10 items-center gap-2 text-sm text-iron hover:text-charcoal disabled:cursor-not-allowed disabled:opacity-50"
        title={room <= 0 ? `Your inquiry list is full (${INQUIRY_LIST_MAX} pieces)` : undefined}
      >
        <ListPlus className="h-4 w-4" aria-hidden />
        <span className="link-underline">{missing.length === items.length ? `Add all ${items.length} to inquiry list` : `Add the other ${missing.length} to inquiry list`}</span>
      </button>
      <span className="sr-only" aria-live="polite">
        {note}
      </span>
    </>
  );
}
