import type { InquiryInput } from "@/lib/validation/inquiry";

/**
 * Unsent inquiry text, kept in this browser tab only (sessionStorage: gone when the tab closes)
 * so a visitor who looks at another page does not lose what they typed. Never sent anywhere.
 * The privacy consent, the honeypot and attachments are deliberately not kept.
 */
export const DRAFT_FIELDS = ["fullName", "email", "company", "country", "phone", "inquiryType", "productName", "productReference", "quantity", "message"] as const;
export type DraftField = (typeof DRAFT_FIELDS)[number];
export type InquiryDraft = Partial<Record<DraftField, string>>;

const PREFIX = "craftvik.inquiry-draft:";
const MAX_LENGTH = 6000;

export function draftKey(path: string): string {
  return PREFIX + path;
}

/** Keeps only known text fields, within the form's own limits. */
export function cleanDraft(values: Partial<Record<string, unknown>>): InquiryDraft {
  const out: InquiryDraft = {};
  for (const f of DRAFT_FIELDS) {
    const v = values[f];
    if (typeof v === "string" && v.trim()) out[f] = v.slice(0, MAX_LENGTH);
  }
  return out;
}

/** True when the visitor has typed something worth keeping (more than the page pre-filled). */
export function differsFrom(draft: InquiryDraft, defaults: Partial<InquiryInput>): boolean {
  return DRAFT_FIELDS.some((f) => (draft[f] ?? "") !== ((defaults[f] as string | undefined) ?? ""));
}

export function loadDraft(key: string): InquiryDraft | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const draft = cleanDraft(JSON.parse(raw) as Record<string, unknown>);
    return Object.keys(draft).length ? draft : null;
  } catch {
    return null;
  }
}

export function saveDraft(key: string, draft: InquiryDraft) {
  try {
    if (Object.keys(draft).length) window.sessionStorage.setItem(key, JSON.stringify(draft));
    else window.sessionStorage.removeItem(key);
  } catch {
    // Storage blocked or full: drafts simply are not kept.
  }
}

export function clearDraft(key: string) {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Nothing to clear.
  }
}
