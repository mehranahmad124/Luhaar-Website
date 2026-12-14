import { NextResponse } from "next/server";
import { searchProducts } from "@/lib/data/public";
import { mediaThumbUrl } from "@/lib/media";

export const runtime = "nodejs";

export interface SearchSuggestion {
  slug: string;
  name: string;
  sku: string;
  category: string | null;
  image: string | null;
}

const LIMIT = 6;

/**
 * Instant search for the header search panel: the best few published matches.
 * Read-only, public data only; results are cached by the data layer and the CDN.
 */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().replace(/\s+/g, " ");
  if (q.length < 2 || q.length > 80) return NextResponse.json({ items: [], total: 0 });

  const result = await searchProducts({ query: q, sort: "relevance", page: 1, perPage: LIMIT });
  const items: SearchSuggestion[] = result.items.map((p) => ({
    slug: p.slug,
    name: p.name,
    sku: p.sku,
    category: p.category?.name ?? null,
    image: p.image && !p.image.isPlaceholder ? mediaThumbUrl(p.image.path) : null,
  }));
  return NextResponse.json(
    { items, total: result.total },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" } },
  );
}
