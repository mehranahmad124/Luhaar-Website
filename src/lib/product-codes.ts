import { slugify } from "@/lib/utils";

/** Two-letter codes for the shop's category words, e.g. "Bracelets" -> BR, so references read CV-BR-014. */
const CATEGORY_CODES: [RegExp, string][] = [
  [/knife|knives|blade|dagger/i, "KN"],
  [/bracelet|bangle|cuff/i, "BR"],
  [/ring/i, "RG"],
  [/brooch|fibula/i, "BF"],
  [/pendant|amulet|necklace/i, "PD"],
  [/viking/i, "VK"],
  [/medieval/i, "MD"],
  [/custom/i, "CF"],
];

/** Category code for a reference: a known word, else the first two letters of the name, else PR (product). */
export function categoryCode(categoryName: string | null | undefined): string {
  const name = categoryName?.trim() ?? "";
  if (!name) return "PR";
  const hit = CATEGORY_CODES.find(([re]) => re.test(name));
  if (hit) return hit[1];
  const letters = name.replace(/[^A-Za-z]/g, "").toUpperCase();
  return letters.length >= 2 ? letters.slice(0, 2) : "PR";
}

/** Next free reference like CV-BR-007: one above the highest number already used with that prefix. */
export function nextSku(code: string, taken: string[]): string {
  const prefix = `CV-${code}-`;
  let max = 0;
  for (const sku of taken) {
    const upper = sku.toUpperCase();
    if (!upper.startsWith(prefix)) continue;
    const n = Number(upper.slice(prefix.length));
    if (Number.isInteger(n) && n > max) max = n;
  }
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

/** The slug for a name, with -2, -3… added when another product already uses it. */
export function uniqueSlug(name: string, taken: string[]): string {
  const base = (slugify(name) || "product").slice(0, 100).replace(/-+$/, "");
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let i = 2; ; i++) if (!used.has(`${base}-${i}`)) return `${base}-${i}`;
}
