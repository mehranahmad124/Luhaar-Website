"use server";

import { z } from "zod";
import { audit, dbError, refreshPublic, runAction, UserError, type ActionResult } from "@/lib/admin/core";
import { TAGS } from "@/lib/cache-tags";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * Public site content that site-wide find & replace may change. Inquiries, notes, correspondence,
 * revisions and audit history are deliberately left untouched. Slugs and URLs are never changed.
 */
const TARGETS = [
  { table: "site_settings", key: "key", columns: ["value"] },
  { table: "pages", key: "id", columns: ["title", "excerpt", "body", "sections", "seo_title", "seo_description"] },
  { table: "homepage_sections", key: "id", columns: ["content"] },
  { table: "categories", key: "id", columns: ["name", "description", "seo_title", "seo_description"] },
  { table: "products", key: "id", columns: ["name", "short_description", "description", "craftsmanship_notes", "care_instructions", "customization_notes", "seo_title", "seo_description"] },
  { table: "navigation_items", key: "id", columns: ["label"] },
  { table: "media_assets", key: "id", columns: ["title", "alt_text"] },
] as const;

/** JSON keys whose values are links, ids or file paths, never prose. */
const SKIP_JSON_KEYS = /(^|_)(id|ids|href|url|path|slug|key|type|email|phone|whatsapp)$/i;

function replaceDeep(value: unknown, find: string, replacement: string, count: { n: number }, jsonKey = ""): unknown {
  if (typeof value === "string") {
    if (SKIP_JSON_KEYS.test(jsonKey) || !value.includes(find)) return value;
    count.n += value.split(find).length - 1;
    return value.split(find).join(replacement);
  }
  if (Array.isArray(value)) return value.map((v) => replaceDeep(v, find, replacement, count, jsonKey));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaceDeep(v, find, replacement, count, k)]));
  }
  return value;
}

const schema = z.object({
  find: z.string().min(3, "Enter at least 3 characters to find").max(200),
  replace: z.string().max(200),
  apply: z.boolean().default(false),
});

export interface ReplaceSummary {
  occurrences: number;
  rows: number;
  byArea: { area: string; rows: number; occurrences: number }[];
  applied: boolean;
}

/** Previews (apply=false) or performs a case-sensitive find & replace across the public site content. */
export async function replaceSiteText(input: z.input<typeof schema>): Promise<ActionResult<ReplaceSummary>> {
  return runAction("settings.write", async (session) => {
    const { find, replace, apply } = schema.parse(input);
    if (find === replace) throw new UserError("The replacement is the same as the text to find.");
    const service = createServiceClient();
    const summary: ReplaceSummary = { occurrences: 0, rows: 0, byArea: [], applied: apply };

    for (const target of TARGETS) {
      const { data, error } = await service.from(target.table).select([target.key, ...target.columns].join(", "));
      if (error) dbError(error, `Reading ${target.table}`);
      let areaRows = 0;
      let areaCount = 0;
      for (const row of (data ?? []) as unknown as Record<string, unknown>[]) {
        const count = { n: 0 };
        const changes: Record<string, unknown> = {};
        for (const column of target.columns) {
          const before = row[column];
          if (before === null || before === undefined) continue;
          const after = replaceDeep(before, find, replace, count);
          if (JSON.stringify(after) !== JSON.stringify(before)) changes[column] = after;
        }
        if (!count.n) continue;
        areaRows++;
        areaCount += count.n;
        if (apply) {
          const { error: updateError } = await service.from(target.table).update(changes).eq(target.key, row[target.key] as string);
          if (updateError) dbError(updateError, `Updating ${target.table}`);
        }
      }
      if (areaRows) summary.byArea.push({ area: target.table.replace(/_/g, " "), rows: areaRows, occurrences: areaCount });
      summary.rows += areaRows;
      summary.occurrences += areaCount;
    }

    // The public homepage shows the latest published revision, not the working draft. Publish a copy of
    // that revision with the text replaced, so other unpublished draft edits are not published with it.
    const { data: latest, error: revError } = await service.from("homepage_revisions").select("sections").order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (revError) dbError(revError, "Reading the published homepage");
    if (latest) {
      const count = { n: 0 };
      const sections = replaceDeep(latest.sections, find, replace, count);
      if (count.n) {
        summary.byArea.push({ area: "published homepage", rows: 1, occurrences: count.n });
        summary.rows += 1;
        summary.occurrences += count.n;
        if (apply) {
          const { error: insertError } = await service.from("homepage_revisions").insert({ sections, note: `Replaced “${find}” with “${replace}”`, created_by: session.user.id });
          if (insertError) dbError(insertError, "Publishing the homepage");
        }
      }
    }

    if (apply && summary.rows) {
      await audit(session, "content.replace_text", "site", null, { find, replace, rows: summary.rows, occurrences: summary.occurrences });
      refreshPublic(Object.values(TAGS), ["/"]);
    }
    return { ok: true, data: summary, message: apply ? `Replaced ${summary.occurrences} occurrences in ${summary.rows} items` : undefined };
  });
}
