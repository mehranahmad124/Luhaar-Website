"use client";

import { useSyncExternalStore } from "react";

/**
 * The visitor's inquiry list: products they want to ask about together.
 * Kept only in this browser (localStorage); nothing is sent until they submit an inquiry.
 */
export interface InquiryListItem {
  slug: string;
  name: string;
  sku: string;
  /** Resolved image URL for the list thumbnail, if the product has one. */
  image?: string;
  imageAlt?: string;
}

export const INQUIRY_LIST_MAX = 25;
const KEY = "craftvik.inquiry-list.v1";
const EVENT = "inquiry-list-change";
const EMPTY: InquiryListItem[] = [];

let cache: { raw: string | null; items: InquiryListItem[] } = { raw: null, items: EMPTY };

function isItem(v: unknown): v is InquiryListItem {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return typeof o.slug === "string" && typeof o.name === "string" && typeof o.sku === "string";
}

/** Parses stored JSON defensively: anything malformed is ignored rather than breaking the page. */
export function parseInquiryList(raw: string | null): InquiryListItem[] {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return EMPTY;
    const seen = new Set<string>();
    return data.filter(isItem).filter((i) => !seen.has(i.slug) && seen.add(i.slug)).slice(0, INQUIRY_LIST_MAX);
  } catch {
    return EMPTY;
  }
}

function read(): InquiryListItem[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw !== cache.raw) cache = { raw, items: parseInquiryList(raw) };
  return cache.items;
}

function write(items: InquiryListItem[]) {
  try {
    if (items.length) window.localStorage.setItem(KEY, JSON.stringify(items));
    else window.localStorage.removeItem(KEY);
  } catch {
    // Storage full or blocked (private mode): the list simply does not persist.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && onChange();
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Current list; empty during server rendering and the first client render. */
export function useInquiryList(): InquiryListItem[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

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

export function removeInquiryItem(slug: string) {
  write(read().filter((i) => i.slug !== slug));
}

export function clearInquiryList() {
  write(EMPTY);
}

/** Text placed in the inquiry message so staff see every product asked about. */
export function inquiryListMessage(items: InquiryListItem[], origin: string): string {
  if (!items.length) return "";
  const lines = items.map((i, n) => `${n + 1}. ${i.name} (Ref. ${i.sku}) — quantity: \n   ${origin}/products/${i.slug}`);
  return `I would like to ask about the following pieces:\n\n${lines.join("\n")}\n\n`;
}

/** Fits the product name / reference fields (160 and 60 characters). */
export function inquiryListSummary(items: InquiryListItem[]): { productName: string; productReference: string } {
  const fit = (parts: string[], max: number) => {
    const all = parts.join(", ");
    if (all.length <= max) return all;
    // Take as many whole entries as fit alongside a " +N more" suffix for the rest.
    const more = (left: number) => (left > 0 ? ` +${left} more` : "");
    let out = "";
    let used = 0;
    for (const part of parts) {
      const next = out ? `${out}, ${part}` : part;
      if (next.length + more(parts.length - used - 1).length > max) break;
      out = next;
      used++;
    }
    if (used === 0) {
      const suffix = more(parts.length - 1);
      return `${(parts[0] ?? "").slice(0, max - suffix.length - 1)}…${suffix}`;
    }
    return out + more(parts.length - used);
  };
  return { productName: fit(items.map((i) => i.name), 160), productReference: fit(items.map((i) => i.sku), 60) };
}
