import { parseSavedProducts, type SavedProduct } from "@/lib/saved-product";
import { SLUG_PATTERN } from "@/lib/utils";

/**
 * Pure helpers for the visitor's inquiry list (safe on the server). The browser storage and
 * hooks live in inquiry-list-store.ts.
 */
export type InquiryListItem = SavedProduct;

export const INQUIRY_LIST_MAX = 25;

export function parseInquiryList(raw: string | null): InquiryListItem[] {
  return parseSavedProducts(raw, INQUIRY_LIST_MAX);
}

/** Link that opens this list in someone else's browser (slugs only; details are looked up again). */
export function inquiryListShareUrl(items: InquiryListItem[], origin: string): string {
  return `${origin}/inquiry-list?pieces=${items.map((i) => encodeURIComponent(i.slug)).join(",")}`;
}

/** Text placed in the inquiry message so staff see every product asked about. */
export function inquiryListMessage(items: InquiryListItem[], origin: string): string {
  if (!items.length) return "";
  const lines = items.map((i, n) => `${n + 1}. ${i.name} (Ref. ${i.sku}) — quantity: ${cleanQuantity(String(i.qty ?? ""))}\n   ${origin}/products/${i.slug}`);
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

/** Slugs from a shared link (?pieces=a,b,c): only well-formed ones, without repeats, up to the list limit. */
export function parseSharedPieces(raw: string | undefined): string[] {
  if (!raw) return [];
  const slugs = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length <= 120 && SLUG_PATTERN.test(s));
  return [...new Set(slugs)].slice(0, INQUIRY_LIST_MAX);
}

/** How many pieces fit side by side on the comparison page. */
export const COMPARE_MAX = 4;

export function compareUrl(slugs: string[]): string {
  return `/compare?pieces=${slugs.slice(0, COMPARE_MAX).map(encodeURIComponent).join(",")}`;
}

/**
 * Rows for the comparison table: every specification any piece has, in the order first seen,
 * with each piece's value (empty when it has none) and whether all pieces agree.
 */
export function compareRows(products: { specs: { key: string; label: string; value: string }[] }[]): { key: string; label: string; values: string[]; same: boolean }[] {
  const order: { key: string; label: string }[] = [];
  for (const p of products) for (const s of p.specs) if (!order.some((o) => o.key === s.key)) order.push({ key: s.key, label: s.label });
  return order.map(({ key, label }) => {
    const values = products.map((p) => p.specs.find((s) => s.key === key)?.value.trim() ?? "");
    return { key, label, values, same: values.every((v) => v.toLowerCase() === values[0]?.toLowerCase()) };
  });
}

const csvCell = (v: string) => {
  // A leading = + - @ would run as a formula in a spreadsheet; quote everything for commas and line breaks.
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
};

/**
 * The list as a spreadsheet (CSV with a byte-order mark so Excel reads accents correctly), with
 * an empty Quantity column for the buyer to fill in.
 */
export function inquiryListCsv(items: InquiryListItem[], origin: string): string {
  const rows = [["#", "Product", "Reference", "Quantity", "Notes", "Link"], ...items.map((i, n) => [String(n + 1), i.name, i.sku, cleanQuantity(String(i.qty ?? "")), "", `${origin}/products/${i.slug}`])];
  return "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export const QTY_MAX = 20;

/** Tidies a typed quantity: trimmed, single spaces, at most 20 characters. */
export function cleanQuantity(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, QTY_MAX);
}

/**
 * Updates one piece's quantity in an inquiry message written by inquiryListMessage. If the visitor
 * has removed or reworded that line, the message is returned unchanged.
 */
export function withItemQuantity(message: string, sku: string, qty: string): string {
  const ref = sku.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return message.replace(new RegExp(`(\\(Ref\\. ${ref}\\) — quantity:)[^\\n]*`), (_, head: string) => `${head} ${cleanQuantity(qty)}`.trimEnd());
}

/** Event a quantity box in the inquiry list sends to the inquiry form beside it. */
export const LIST_QTY_EVENT = "craftvik:list-qty";
