"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Check, ClipboardList, Columns3, Download, Link2, X } from "lucide-react";
import { COMPARE_MAX, compareUrl, LIST_QTY_EVENT, QTY_MAX, inquiryListCsv, inquiryListMessage, inquiryListShareUrl, inquiryListSummary, type InquiryListItem } from "@/lib/inquiry-list";
import { addInquiryItems, clearInquiryList, removeInquiryItem, setInquiryQuantity, useInquiryList } from "@/lib/inquiry-list-store";
import { InquiryForm } from "@/components/public/inquiry-form";
import { RecentlyViewed } from "@/components/public/recently-viewed";

const noop = () => () => {};

/** `shared`: pieces from a link someone sent (?pieces=…), looked up on the server. */
export function InquiryListView({ shared }: { shared?: InquiryListItem[] }) {
  const items = useInquiryList();
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  // Keeps the form (and its thank-you message) on screen after the list is cleared on success.
  const [sent, setSent] = useState(false);

  if (!hydrated) return <div className="min-h-64" aria-busy="true" />;

  const sharedPanel = shared && <SharedList pieces={shared} />;

  if (!items.length && !sent) {
    return (
      <>
        {sharedPanel}
        {!shared?.length && <EmptyList />}
        <RecentlyViewed className="mt-14" />
      </>
    );
  }

  return (
    <>
      {sharedPanel}
      <FullList items={items} sent={sent} onSent={() => setSent(true)} />
    </>
  );
}

function EmptyList() {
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

/** A list someone shared: shown for review, and saved to this browser only when the visitor chooses. */
function SharedList({ pieces }: { pieces: InquiryListItem[] }) {
  const router = useRouter();
  const mine = useInquiryList();
  const missing = pieces.filter((p) => !mine.some((m) => m.slug === p.slug));

  if (!pieces.length) {
    return (
      <div role="status" className="mb-10 border-l-2 border-bronze bg-soft-white px-5 py-4 text-sm text-iron">
        The pieces in this shared link are no longer in our catalogue.
      </div>
    );
  }

  return (
    <section aria-labelledby="shared-heading" className="mb-12 border border-bronze/60 bg-soft-white p-5 sm:p-8">
      <p className="eyebrow">Shared with you</p>
      <h2 id="shared-heading" className="mt-2 font-serif text-2xl text-charcoal">
        A list of {pieces.length} {pieces.length === 1 ? "piece" : "pieces"}
      </h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {pieces.map((p) => (
          <li key={p.slug} className="flex items-center gap-4 py-3">
            <Thumb item={p} />
            <div className="min-w-0 flex-1">
              <Link href={`/products/${p.slug}`} className="font-serif text-lg leading-snug text-charcoal hover:underline">
                {p.name}
              </Link>
              <p className="mt-0.5 text-xs tracking-wide text-stone">Ref. {p.sku}</p>
            </div>
            {mine.some((m) => m.slug === p.slug) && (
              <span className="inline-flex items-center gap-1 text-xs text-bronze-strong">
                <Check className="h-3.5 w-3.5" aria-hidden /> In your list
              </span>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {missing.length > 0 ? (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              addInquiryItems(missing);
              router.replace("/inquiry-list", { scroll: false });
            }}
          >
            Add {missing.length === pieces.length ? "all" : `${missing.length} more`} to my inquiry list
          </button>
        ) : (
          <button type="button" className="btn-outline" onClick={() => router.replace("/inquiry-list", { scroll: false })}>
            Done: all are in your list
          </button>
        )}
      </div>
    </section>
  );
}

function ShareListButton({ items }: { items: InquiryListItem[] }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const share = async () => {
    const url = inquiryListShareUrl(items, window.location.origin);
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: "Inquiry list", url });
      } catch {
        // Dismissed.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("failed");
    }
    window.setTimeout(() => setState("idle"), 2500);
  };
  return (
    <button type="button" onClick={share} className="inline-flex min-h-11 items-center gap-2 text-sm text-iron hover:text-charcoal">
      {state === "copied" ? <Check className="h-4 w-4 text-bronze-strong" aria-hidden /> : <Link2 className="h-4 w-4" aria-hidden />}
      <span className="link-underline">{state === "copied" ? "Link copied" : state === "failed" ? "Could not copy the link" : "Share this list"}</span>
      <span className="sr-only" aria-live="polite">
        {state === "copied" ? "Link to this list copied to clipboard" : ""}
      </span>
    </button>
  );
}

function DownloadListButton({ items }: { items: InquiryListItem[] }) {
  const download = () => {
    const blob = new Blob([inquiryListCsv(items, window.location.origin)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inquiry-list-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <button type="button" onClick={download} className="inline-flex min-h-11 items-center gap-2 text-sm text-iron hover:text-charcoal">
      <Download className="h-4 w-4" aria-hidden />
      <span className="link-underline">Download as spreadsheet</span>
    </button>
  );
}

function FullList({ items, sent, onSent }: { items: InquiryListItem[]; sent: boolean; onSent: () => void }) {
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
        <div className="mt-4 flex flex-wrap items-center gap-x-6">
          <Link href="/collections" className="link-underline inline-block py-3 text-sm">
            Continue browsing
          </Link>
          {items.length > 1 && (
            <Link href={compareUrl(items.map((i) => i.slug))} className="inline-flex min-h-11 items-center gap-2 text-sm text-iron hover:text-charcoal">
              <Columns3 className="h-4 w-4" aria-hidden />
              <span className="link-underline">{items.length > COMPARE_MAX ? `Compare the first ${COMPARE_MAX}` : "Compare specifications"}</span>
            </Link>
          )}
          {items.length > 0 && <ShareListButton items={items} />}
          {items.length > 0 && <DownloadListButton items={items} />}
        </div>
      </section>

      <section aria-labelledby="list-form-heading" className="border border-line bg-soft-white p-6 sm:p-10">
        <h2 id="list-form-heading" className="heading-title mb-3">
          Ask about these pieces
        </h2>
        <p className="mb-8 text-sm leading-relaxed text-stone">The pieces are listed in your message. Add the quantities you need and anything else we should know.</p>
        <ListForm
          items={items}
          onSent={() => {
            onSent();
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
      <Thumb item={item} />
      <div className="min-w-0 flex-1">
        <Link href={`/products/${item.slug}`} className="font-serif text-lg leading-snug text-charcoal hover:underline">
          {item.name}
        </Link>
        <p className="mt-0.5 text-xs tracking-wide text-stone">Ref. {item.sku}</p>
        <label className="mt-2 flex items-center gap-2 text-xs text-stone">
          Quantity
          <input
            aria-label={`Quantity for ${item.name}`}
            value={String(item.qty ?? "")}
            maxLength={QTY_MAX}
            inputMode="numeric"
            autoComplete="off"
            placeholder="e.g. 50"
            onChange={(e) => {
              setInquiryQuantity(item.slug, e.target.value);
              window.dispatchEvent(new CustomEvent(LIST_QTY_EVENT, { detail: { sku: item.sku, qty: e.target.value } }));
            }}
            className="h-9 w-24 border border-line bg-soft-white px-2 text-sm text-charcoal focus:border-iron focus:outline-none"
          />
        </label>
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

function Thumb({ item }: { item: InquiryListItem }) {
  return (
    <div className="h-20 w-16 shrink-0 overflow-hidden border border-line/70 bg-sandstone/40">
      {item.image && (
        // eslint-disable-next-line @next/next/no-img-element -- small stored thumbnail URL
        <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" />
      )}
    </div>
  );
}
