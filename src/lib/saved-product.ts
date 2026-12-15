/** A product as remembered in the visitor's browser (inquiry list, recently viewed). Server-safe. */
export interface SavedProduct {
  slug: string;
  name: string;
  sku: string;
  /** Resolved image URL for a thumbnail, if the product has one. */
  image?: string;
  imageAlt?: string;
  /** Inquiry list only: the quantity the visitor wants (free text, e.g. "50" or "100+"). */
  qty?: string;
}

const EMPTY: SavedProduct[] = [];

function isSavedProduct(v: unknown): v is SavedProduct {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return typeof o.slug === "string" && typeof o.name === "string" && typeof o.sku === "string";
}

/** Parses stored JSON defensively: anything malformed is ignored rather than breaking the page. */
export function parseSavedProducts(raw: string | null, max: number): SavedProduct[] {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return EMPTY;
    const seen = new Set<string>();
    return data.filter(isSavedProduct).filter((i) => !seen.has(i.slug) && seen.add(i.slug)).slice(0, max);
  } catch {
    return EMPTY;
  }
}
