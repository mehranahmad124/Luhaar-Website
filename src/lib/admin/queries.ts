import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface CategoryOption {
  id: string;
  name: string;
  parent_id: string | null;
  depth: number;
}

/** Categories as an indented, ordered option list (parents before children). */
export async function categoryOptions(db: SupabaseClient): Promise<CategoryOption[]> {
  const { data } = await db.from("categories").select("id, name, parent_id, display_order").is("deleted_at", null).order("display_order").order("name");
  const rows = (data ?? []) as { id: string; name: string; parent_id: string | null }[];
  const out: CategoryOption[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const r of rows.filter((x) => x.parent_id === parent)) {
      out.push({ id: r.id, name: r.name, parent_id: r.parent_id, depth });
      if (depth < 6) walk(r.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

export interface SpecDefinition {
  id: string;
  key: string;
  label: string;
  value_type: "text" | "number";
  unit_kind: "none" | "length" | "weight";
  is_filterable: boolean;
  display_order: number;
  category_ids: string[];
}

export async function specDefinitions(db: SupabaseClient): Promise<SpecDefinition[]> {
  const { data } = await db.from("specification_definitions").select("id, key, label, value_type, unit_kind, is_filterable, display_order, specification_definition_categories(category_id)").order("display_order");
  return ((data ?? []) as (Omit<SpecDefinition, "category_ids"> & { specification_definition_categories: { category_id: string }[] })[]).map(({ specification_definition_categories, ...d }) => ({
    ...d,
    category_ids: specification_definition_categories.map((c) => c.category_id),
  }));
}

export async function mediaByIds(db: SupabaseClient, ids: (string | null | undefined)[]) {
  const unique = [...new Set(ids.filter((v): v is string => Boolean(v)))];
  if (!unique.length) return new Map<string, { id: string; path: string; alt_text: string }>();
  const { data } = await db.from("media_assets").select("id, path, alt_text").in("id", unique);
  return new Map(((data ?? []) as { id: string; path: string; alt_text: string }[]).map((m) => [m.id, m]));
}
