import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface AnalyticsSummary {
  page_views: number;
  unique_visitors: number;
  inquiries: number;
  product_inquiries: number;
  product_page_views: number;
  daily: { date: string; views: number; visitors: number }[];
  daily_inquiries: { date: string; count: number }[];
  sources: { name: string; count: number }[];
  countries: { name: string; count: number }[];
  devices: { name: string; count: number }[];
  top_pages: { name: string; count: number }[];
  top_products: { id: string; name: string; sku: string; count: number }[];
  top_categories: { id: string; name: string; count: number }[];
}

export const RANGES = { "7d": 7, "30d": 30, "90d": 90, "365d": 365 } as const;

/** Resolves ?range= / ?from=&to= into an inclusive UTC day range. */
export function resolveRange(sp: { range?: string; from?: string; to?: string }) {
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  const today = new Date().toISOString().slice(0, 10);
  if (sp.from && sp.to && iso.test(sp.from) && iso.test(sp.to) && sp.from <= sp.to) return { from: sp.from, to: sp.to, key: "custom" };
  const key = (sp.range && sp.range in RANGES ? sp.range : "30d") as keyof typeof RANGES;
  const start = new Date();
  start.setUTCDate(start.getUTCDate() - (RANGES[key] - 1));
  return { from: start.toISOString().slice(0, 10), to: today, key };
}

export async function loadSummary(db: SupabaseClient, from: string, to: string): Promise<AnalyticsSummary | null> {
  const end = new Date(`${to}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  const { data, error } = await db.rpc("analytics_summary", { p_from: `${from}T00:00:00Z`, p_to: end.toISOString() });
  if (error) {
    console.error("[analytics]", error.message);
    return null;
  }
  return data as AnalyticsSummary;
}

/** Fills missing days with zero so gaps read as "no activity", not as interpolation. */
export function fillDays<T extends { date: string }>(rows: T[], from: string, to: string, empty: Omit<T, "date">): T[] {
  const map = new Map(rows.map((r) => [r.date, r]));
  const out: T[] = [];
  for (let d = new Date(`${from}T00:00:00Z`); d <= new Date(`${to}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    const key = d.toISOString().slice(0, 10);
    out.push(map.get(key) ?? ({ date: key, ...empty } as T));
  }
  return out;
}
