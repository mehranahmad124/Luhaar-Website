import type { ProductSort } from "@/lib/types";
import { clampInt, firstParam } from "@/lib/utils";

export type RawSearchParams = Record<string, string | string[] | undefined>;

export interface CatalogQuery {
  query: string;
  sort: ProductSort;
  page: number;
  filters: Record<string, string>;
}

const SORTS: ProductSort[] = ["featured", "newest", "name_asc", "name_desc", "relevance"];

/** Parse and sanitise catalogue URL parameters (?q=&sort=&page=&f_material=). */
export function parseCatalogQuery(params: RawSearchParams, defaultSort: ProductSort): CatalogQuery {
  const query = (firstParam(params.q) ?? "").trim().slice(0, 100);
  const rawSort = firstParam(params.sort) as ProductSort | undefined;
  const sort = rawSort && SORTS.includes(rawSort) ? rawSort : query ? "relevance" : defaultSort;
  const page = clampInt(firstParam(params.page), 1, 500, 1);
  const filters: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    const v = firstParam(value);
    if (key.startsWith("f_") && v && /^[a-z][a-z0-9_]{0,47}$/.test(key.slice(2))) filters[key.slice(2)] = v.slice(0, 100);
  }
  return { query, sort, page, filters };
}

export function catalogHref(basePath: string, q: CatalogQuery, overrides: Partial<CatalogQuery> = {}): string {
  const next = { ...q, ...overrides };
  const sp = new URLSearchParams();
  if (next.query) sp.set("q", next.query);
  if (next.sort && next.sort !== "featured" && !(next.query && next.sort === "relevance")) sp.set("sort", next.sort);
  for (const [k, v] of Object.entries(next.filters)) if (v) sp.set(`f_${k}`, v);
  if (next.page > 1) sp.set("page", String(next.page));
  const s = sp.toString();
  return s ? `${basePath}?${s}` : basePath;
}

export interface CollectionPager<T> {
  previous: T | null;
  next: T | null;
  position: number;
  total: number;
}

/** Where a piece sits in its collection's catalogue order, with the pieces either side; null when it is not listed. */
export function collectionPager<T extends { id: string }>(items: T[], id: string): CollectionPager<T> | null {
  const i = items.findIndex((p) => p.id === id);
  if (i < 0 || items.length < 2) return null;
  return { previous: items[i - 1] ?? null, next: items[i + 1] ?? null, position: i + 1, total: items.length };
}
