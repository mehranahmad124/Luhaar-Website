"use client";

import { useSyncExternalStore } from "react";
import { parseSavedProducts, type SavedProduct } from "@/lib/saved-product";

export type { SavedProduct };

const EMPTY: SavedProduct[] = [];

/**
 * A list of products kept in localStorage only, shared by every component that uses it and
 * kept in step across browser tabs. Nothing here is sent to the server.
 */
export function createProductStore(key: string, max: number) {
  const event = `${key}:change`;
  let cache: { raw: string | null; items: SavedProduct[] } = { raw: null, items: EMPTY };

  const read = (): SavedProduct[] => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      return EMPTY;
    }
    if (raw !== cache.raw) cache = { raw, items: parseSavedProducts(raw, max) };
    return cache.items;
  };

  const write = (items: SavedProduct[]) => {
    try {
      if (items.length) window.localStorage.setItem(key, JSON.stringify(items.slice(0, max)));
      else window.localStorage.removeItem(key);
    } catch {
      // Storage full or blocked (private mode): the list simply does not persist.
    }
    window.dispatchEvent(new Event(event));
  };

  const subscribe = (onChange: () => void) => {
    const onStorage = (e: StorageEvent) => e.key === key && onChange();
    window.addEventListener(event, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(event, onChange);
      window.removeEventListener("storage", onStorage);
    };
  };

  return {
    max,
    read,
    write,
    /** Current list; empty during server rendering and the first client render. */
    useItems: () => useSyncExternalStore(subscribe, read, () => EMPTY),
  };
}
