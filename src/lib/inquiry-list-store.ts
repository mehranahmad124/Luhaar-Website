"use client";

import { createProductStore } from "@/lib/product-store";
import { INQUIRY_LIST_MAX, QTY_MAX, type InquiryListItem } from "@/lib/inquiry-list";

/**
 * The visitor's inquiry list, kept only in this browser (localStorage).
 * Nothing is sent until they submit an inquiry.
 */
const { read, write, useItems } = createProductStore("craftvik.inquiry-list.v1", INQUIRY_LIST_MAX);

/** Current list; empty during server rendering and the first client render. */
export const useInquiryList = useItems;

/** Adds the item, or removes it if already present. Returns true if it is now in the list. */
export function toggleInquiryItem(item: InquiryListItem): boolean {
  const items = read();
  if (items.some((i) => i.slug === item.slug)) {
    write(items.filter((i) => i.slug !== item.slug));
    return false;
  }
  if (items.length >= INQUIRY_LIST_MAX) return false;
  write([...items, item]);
  return true;
}

/** Adds every item not already saved, up to the limit. Returns how many were added. */
export function addInquiryItems(add: InquiryListItem[]): number {
  const items = read();
  const fresh = add.filter((a) => !items.some((i) => i.slug === a.slug)).slice(0, INQUIRY_LIST_MAX - items.length);
  if (fresh.length) write([...items, ...fresh]);
  return fresh.length;
}

export function removeInquiryItem(slug: string) {
  write(read().filter((i) => i.slug !== slug));
}

export function clearInquiryList() {
  write([]);
}

/** Saves the quantity for one piece (empty clears it). */
export function setInquiryQuantity(slug: string, qty: string) {
  const value = qty.slice(0, QTY_MAX);
  write(read().map((i) => (i.slug === slug ? { ...i, qty: value || undefined } : i)));
}
