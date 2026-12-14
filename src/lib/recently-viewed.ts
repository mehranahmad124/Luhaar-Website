"use client";

import { createProductStore } from "@/lib/product-store";
import type { SavedProduct } from "@/lib/saved-product";

/** The last pieces this visitor opened, newest first. Kept only in this browser. */
const store = createProductStore("craftvik.recently-viewed.v1", 12);

export const useRecentlyViewed = store.useItems;

export function recordProductView(item: SavedProduct) {
  store.write([item, ...store.read().filter((i) => i.slug !== item.slug)]);
}

export function clearRecentlyViewed() {
  store.write([]);
}
