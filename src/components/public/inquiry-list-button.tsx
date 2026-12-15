"use client";

import Link from "next/link";
import { useState } from "react";
import { ClipboardList, Check, Plus } from "lucide-react";
import { INQUIRY_LIST_MAX, type InquiryListItem } from "@/lib/inquiry-list";
import { toggleInquiryItem, useInquiryList } from "@/lib/inquiry-list-store";
import { cn } from "@/lib/utils";

/** Full-size "Add to inquiry list" button for the product page. */
export function InquiryListButton({ item }: { item: InquiryListItem }) {
  const items = useInquiryList();
  const added = items.some((i) => i.slug === item.slug);
  const full = !added && items.length >= INQUIRY_LIST_MAX;
  const [announce, setAnnounce] = useState("");

  return (
    <>
      <button
        type="button"
        className={cn("btn-outline", added && "border-bronze-strong bg-bronze-strong/10 text-bronze-strong hover:bg-bronze-strong hover:text-soft-white")}
        aria-pressed={added}
        disabled={full}
        onClick={() => {
          const now = toggleInquiryItem(item);
          setAnnounce(now ? `${item.name} added to your inquiry list` : `${item.name} removed from your inquiry list`);
        }}
      >
        {added ? <Check className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
        {added ? "In inquiry list" : full ? "Inquiry list full" : "Add to inquiry list"}
      </button>
      {added && (
        <Link href="/inquiry-list" className="link-underline inline-flex min-h-12 items-center text-sm">
          View list ({items.length})
        </Link>
      )}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </>
  );
}

/** Small round toggle placed over a product card image. Sits above the card's stretched link. */
export function InquiryListToggle({ item }: { item: InquiryListItem }) {
  const items = useInquiryList();
  const added = items.some((i) => i.slug === item.slug);
  return (
    <button
      type="button"
      aria-pressed={added}
      aria-label={added ? `Remove ${item.name} from inquiry list` : `Add ${item.name} to inquiry list`}
      title={added ? "In your inquiry list" : "Add to inquiry list"}
      onClick={() => toggleInquiryItem(item)}
      className={cn(
        "card-add absolute bottom-3 left-3 z-10 grid h-11 w-11 place-items-center rounded-full border shadow-sm backdrop-blur-[2px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bronze-strong",
        added ? "border-bronze-strong bg-bronze-strong text-soft-white" : "border-line bg-parchment/90 text-charcoal hover:bg-soft-white",
      )}
    >
      {added ? <Check className="h-[1.1rem] w-[1.1rem]" aria-hidden /> : <Plus className="h-[1.1rem] w-[1.1rem]" aria-hidden />}
    </button>
  );
}

/** Header link to the list, with a count badge once something is saved. */
export function InquiryListLink() {
  const count = useInquiryList().length;
  return (
    <Link
      href="/inquiry-list"
      className="relative grid h-11 w-11 place-items-center rounded-full text-iron transition-colors hover:bg-sandstone/60"
      aria-label={count ? `Inquiry list, ${count} ${count === 1 ? "item" : "items"}` : "Inquiry list"}
    >
      <ClipboardList className="h-[1.15rem] w-[1.15rem]" aria-hidden />
      {count > 0 && (
        <span aria-hidden className="absolute top-1 right-0.5 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full bg-bronze-strong px-1 text-[0.62rem] leading-none font-semibold text-soft-white">
          {count}
        </span>
      )}
    </Link>
  );
}
