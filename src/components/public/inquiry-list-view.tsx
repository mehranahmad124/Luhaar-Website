"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ClipboardList, X } from "lucide-react";
import { clearInquiryList, inquiryListMessage, inquiryListSummary, removeInquiryItem, useInquiryList, type InquiryListItem } from "@/lib/inquiry-list";
import { InquiryForm } from "@/components/public/inquiry-form";

const noop = () => () => {};

export function InquiryListView() {
  const items = useInquiryList();
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  // Keeps the form (and its thank-you message) on screen after the list is cleared on success.
  const [sent, setSent] = useState(false);

  if (!hydrated) return <div className="min-h-64" aria-busy="true" />;

  if (!items.length && !sent) {
    return (
      <div className="border border-line bg-soft-white px-6 py-14 text-center">
        <ClipboardList className="mx-auto h-10 w-10 text-bronze" aria-hidden />
        <h2 className="mt-4 font-serif text-2xl text-charcoal">Your inquiry list is empty</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-stone">
          While browsing, tap <span className="font-medium text-charcoal">+</span> on any piece, or “Add to inquiry list” on a product page. Then ask about them all in one message: ideal for wholesale and multi-piece orders.
        </p>
        <Link href="/collections" className="btn-primary mt-8">
          Browse the collections
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
      <section aria-labelledby="list-heading">
        <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
          <h2 id="list-heading" className="text-[0.72rem] font-semibold tracking-[0.2em] text-charcoal uppercase">
            {sent ? "Sent" : `${items.length} ${items.length === 1 ? "piece" : "pieces"}`}
          </h2>
          {items.length > 0 && (
            <button type="button" onClick={clearInquiryList} className="inline-flex min-h-11 items-center text-sm text-stone underline underline-offset-4 hover:text-charcoal">
              Clear list
            </button>
          )}
        </div>
        {items.length > 0 ? (
          <ul className="divide-y divide-line">
            {items.map((item) => (
              <ListRow key={item.slug} item={item} />
            ))}
          </ul>
        ) : (
          <p className="py-6 text-sm text-stone">Your list has been cleared now that your inquiry is on its way.</p>
        )}
        <Link href="/collections" className="link-underline mt-6 inline-block py-2 text-sm">
          Continue browsing
        </Link>
      </section>

      <section aria-labelledby="list-form-heading" className="border border-line bg-soft-white p-6 sm:p-10">
        <h2 id="list-form-heading" className="heading-title mb-3">
          Ask about these pieces
        </h2>
        <p className="mb-8 text-sm leading-relaxed text-stone">The pieces are listed in your message. Add the quantities you need and anything else we should know.</p>
        <ListForm
          items={items}
          onSent={() => {
            setSent(true);
            clearInquiryList();
          }}
        />
      </section>
    </div>
  );
}

/** The form takes its defaults once, when it first appears, so later list edits never wipe what was typed. */
function ListForm({ items, onSent }: { items: InquiryListItem[]; onSent: () => void }) {
  const [defaults] = useState(() => ({ ...inquiryListSummary(items), message: inquiryListMessage(items, window.location.origin) }));
  return (
    <InquiryForm
      defaultType={items.length > 3 ? "wholesale" : "product"}
      productName={defaults.productName}
      productReference={defaults.productReference}
      defaultMessage={defaults.message}
      onSent={onSent}
    />
  );
}

function ListRow({ item }: { item: InquiryListItem }) {
  return (
    <li className="flex items-center gap-4 py-4">
      <div className="h-20 w-16 shrink-0 overflow-hidden border border-line/70 bg-sandstone/40">
        {item.image && (
          // eslint-disable-next-line @next/next/no-img-element -- small stored thumbnail URL
          <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <Link href={`/products/${item.slug}`} className="font-serif text-lg leading-snug text-charcoal hover:underline">
          {item.name}
        </Link>
        <p className="mt-0.5 text-xs tracking-wide text-stone">Ref. {item.sku}</p>
      </div>
      <button
        type="button"
        onClick={() => removeInquiryItem(item.slug)}
        aria-label={`Remove ${item.name} from inquiry list`}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-stone transition-colors hover:bg-sandstone/60 hover:text-charcoal"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </li>
  );
}
