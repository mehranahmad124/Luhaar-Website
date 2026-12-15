/**
 * ChatGPT helper for the product editor.
 *
 * The website cannot call ChatGPT itself (a ChatGPT Plus subscription has no API access), so the
 * admin does the ChatGPT part in their own ChatGPT account, through a Custom GPT:
 *   1. "Send to ChatGPT" copies the product photo and opens the Custom GPT.
 *   2. The admin pastes the photo and presses Enter.
 *   3. ChatGPT replies with a JSON block (details) and a new product photo.
 *   4. The admin pastes both back into the product editor, which fills the form.
 *
 * This file builds the Custom GPT's instructions and reads ChatGPT's answer. Client- and server-safe.
 */

export interface ChatgptHelperSettings {
  /** Link to the admin's ChatGPT Project or Custom GPT, e.g. https://chatgpt.com/g/g-p-abc123/project */
  gpt_url: string;
  /** Ready-made photo designs (PHOTO_STYLES ids) ChatGPT makes for every product; the admin picks one. */
  photo_designs: string[];
  /** Optional custom design, in the admin's own words. (Older settings kept the single photo style here.) */
  photo_style: string;
  writing_tone: string;
  extra_notes: string;
}

/** At most this many designs per product: each is a separate image in ChatGPT, and they take time. */
export const MAX_PHOTO_DESIGNS = 4;

export const PHOTO_STYLES: { id: string; label: string; prompt: string }[] = [
  { id: "white", label: "White studio", prompt: "Clean pure-white seamless studio background, soft even lighting, gentle natural shadow under the product, e-commerce catalogue look." },
  { id: "dark", label: "Dark luxury", prompt: "Dark charcoal background with subtle texture, dramatic soft side lighting that shows the metal's texture, premium luxury look." },
  { id: "wood", label: "Rustic wood", prompt: "Product resting on a rustic dark wooden workbench, warm natural window light, shallow depth of field, handcrafted workshop mood." },
  { id: "parchment", label: "Warm parchment", prompt: "Warm parchment / cream paper background, soft diffused daylight, calm heritage look that matches an artisan brand." },
  { id: "stone", label: "Slate stone", prompt: "Product placed on dark slate stone, cool soft light, small natural shadow, refined and minimal." },
  { id: "grey", label: "Soft grey gradient", prompt: "Smooth light-grey to white gradient studio background, soft top light, subtle reflection under the product, modern and clean." },
  { id: "velvet", label: "Black velvet", prompt: "Product laid on deep black velvet fabric, focused soft spotlight, rich contrast, jewellery-shop display look." },
  { id: "forge", label: "Blacksmith forge", prompt: "Product on an old iron anvil in a blacksmith's forge, warm glow of embers softly blurred in the background, moody but clear, product in sharp focus." },
  { id: "linen", label: "Natural linen", prompt: "Product on natural beige linen cloth, soft morning daylight, gentle shadows, calm handmade lifestyle look." },
];

export const DEFAULT_CHATGPT_HELPER: ChatgptHelperSettings = {
  gpt_url: "",
  photo_designs: ["white", "dark", "wood"],
  photo_style: "",
  writing_tone: "Warm, honest and premium. Short sentences. British English. No exaggeration, no made-up history or claims.",
  extra_notes: "",
};

/** The designs ChatGPT should make, in order: the ticked presets, then the custom design (if any). */
export function photoDesigns(settings: Pick<ChatgptHelperSettings, "photo_designs" | "photo_style">): { label: string; prompt: string }[] {
  const list = (settings.photo_designs ?? [])
    .map((id) => PHOTO_STYLES.find((p) => p.id === id))
    .filter((p): p is (typeof PHOTO_STYLES)[number] => Boolean(p))
    .map((p) => ({ label: p.label, prompt: p.prompt }));
  const custom = (settings.photo_style ?? "").trim();
  if (custom) {
    // Older settings stored a preset's text here: keep it as that preset.
    const preset = PHOTO_STYLES.find((p) => p.prompt === custom);
    list.push(preset ? { label: preset.label, prompt: preset.prompt } : { label: "Custom", prompt: custom });
  }
  const unique = list.filter((d, i) => list.findIndex((x) => x.prompt === d.prompt) === i).slice(0, MAX_PHOTO_DESIGNS);
  return unique.length ? unique : [{ label: PHOTO_STYLES[0]!.label, prompt: PHOTO_STYLES[0]!.prompt }];
}

/**
 * A ChatGPT Project (https://chatgpt.com/g/g-p-<id>/project) or a Custom GPT
 * (https://chatgpt.com/g/g-<id>-<name>): both keep the instructions, so the admin only pastes the photo.
 */
export function isGptUrl(value: string): boolean {
  return /^https:\/\/(chatgpt\.com|chat\.openai\.com)\/g\/g-[A-Za-z0-9_-]+(\/project)?\/?(\?.*)?$/.test(value.trim());
}

/** Where "Send to ChatGPT" goes: the Custom GPT when set, otherwise a new ChatGPT chat. */
export function chatgptOpenUrl(settings: Pick<ChatgptHelperSettings, "gpt_url">): string {
  return isGptUrl(settings.gpt_url) ? settings.gpt_url.trim() : "https://chatgpt.com/";
}

export interface InstructionContext {
  brandName: string;
  brandDescription?: string;
  categories: string[];
  specs: { label: string; value_type: "text" | "number"; unit_kind: "none" | "length" | "weight" }[];
}

const UNIT_HINT = { none: "", length: " (number + mm, cm or in)", weight: " (number + g or kg)" } as const;

/** Instructions to paste into the Custom GPT's "Instructions" box (kept well under ChatGPT's 8,000-character limit). */
export function buildGptInstructions(settings: ChatgptHelperSettings, ctx: InstructionContext): string {
  const specs = ctx.specs.length ? ctx.specs.map((s) => `"${s.label}"${UNIT_HINT[s.unit_kind]}`).join(", ") : "(none defined yet)";
  const categories = ctx.categories.length ? ctx.categories.map((c) => `"${c}"`).join(", ") : "(none defined yet)";
  const extra = settings.extra_notes.trim();
  const designs = photoDesigns(settings);
  return `You are the product studio for ${ctx.brandName}${ctx.brandDescription ? ` — ${ctx.brandDescription.trim().replace(/[.\s]+$/, "")}` : ""}.

The user sends one photo of a single product, usually with no text. Always do BOTH steps below, in this order, without asking questions first.

STEP 1 — PRODUCT DETAILS
Reply with exactly one \`\`\`json code block and nothing else before it. Use this shape:
{
  "craftvik_product": 1,
  "name": "Product name, 2–6 words",
  "category": "One of the categories below, or empty",
  "also_categories": ["Other categories below this piece also fits, or empty"],
  "short_description": "1–2 sentences, max 300 characters",
  "description": "3 short paragraphs in Markdown: what it is, how it looks and feels, how it can be used",
  "craftsmanship_notes": "Markdown, 2–4 sentences about how such a piece is typically hand-forged",
  "care_instructions": "Markdown bullet list, 3–5 short points",
  "customization_notes": "1–2 sentences on what a buyer could ask to adapt for this kind of piece (e.g. size, length, finish, engraving), phrased as on request",
  "tags": ["3 to 8 lowercase tags"],
  "specs": { "Spec label": "value" },
  "seo_title": "max 60 characters, no brand name",
  "seo_description": "max 155 characters",
  "alt_text": "Plain description of the photo for blind visitors, max 150 characters"
}
Categories: ${categories}
Specification labels you may use in "specs": ${specs}
Rules:
- Only describe what you can see. Never invent measurements, weights, steel grades, dates, awards or history. If you cannot see a value, leave that spec out.
- Materials and finish may be named only if clearly visible (e.g. "Forged iron", "Brass", "Leather").
- Writing tone: ${settings.writing_tone.trim() || DEFAULT_CHATGPT_HELPER.writing_tone}
- Valid JSON only: double quotes, no comments, no trailing commas.

${photoStep(designs)}
${extra ? `\nAlso: ${extra}\n` : ""}
Follow-ups: "photo again" = redo only step 2; "details again" = redo only step 1;${designs.length > 1 ? ' "design 2 again" = redo only that design; "more designs" = 2 new designs in other styles that suit the product;' : ' "more designs" = 2 more photos in other styles that suit the product;'} "wider" or "closer" = redo the last photo with the product smaller or larger in the frame.`;
}

function photoStep(designs: { label: string; prompt: string }[]): string {
  const rules = `- Keep the product exactly as it is: same shape, proportions, handle, engravings, patterns, colours, number of parts. Do not add, remove or "improve" any part of the product. No text, logos or watermarks.
- Completely remove and replace the original background and surroundings. Do not keep any part of the original background.
- Product only: no people, models, hands or bodies wearing or holding it.
- Whole product visible and centred, sharp focus, realistic, portrait 4:5 format (e.g. 1024x1280, the shape of the website's product frame), with clear space around the product on every side so nothing touches the edges.`;
  if (designs.length === 1) {
    return `STEP 2 — PRODUCT PHOTO
Then create one new photograph of the SAME product from the user's photo.
${rules}
- Style: ${designs[0]!.prompt}`;
  }
  return `STEP 2 — PRODUCT PHOTOS (${designs.length} DESIGNS)
Then create ${designs.length} separate photographs of the SAME product from the user's photo, so the user can pick the one they like. Generate each design as its own separate image, one after another, in this order: use the image generator once per design, each time with that design's description as the prompt. NEVER combine designs into one image, grid, collage or split screen, and never write a label or any text inside an image.
${designs.map((d, i) => `Design ${i + 1} — ${d.label}: ${d.prompt}`).join("\n")}
Rules for every design:
${rules}
- Every design must show the identical product; only the background, surface and light change.`;
}

/** Same instructions, as a one-off message for people who have not set up the Custom GPT yet. */
export function buildOneOffPrompt(settings: ChatgptHelperSettings, ctx: InstructionContext): string {
  return `${buildGptInstructions(settings, ctx)}\n\nThe product photo is attached to this message.`;
}

/* ─── Reading ChatGPT's answer ─────────────────────────────────────── */

export interface ChatgptAnswer {
  name: string;
  category: string;
  short_description: string;
  description: string;
  craftsmanship_notes: string;
  care_instructions: string;
  customization_notes: string;
  also_categories: string[];
  tags: string[];
  specs: Record<string, string>;
  seo_title: string;
  seo_description: string;
  alt_text: string;
}

const LIMITS: Partial<Record<keyof ChatgptAnswer, number>> = {
  name: 200,
  category: 120,
  short_description: 400,
  description: 20000,
  craftsmanship_notes: 5000,
  care_instructions: 5000,
  customization_notes: 2000,
  seo_title: 70,
  seo_description: 170,
  alt_text: 300,
};

const TEXT_KEYS = Object.keys(LIMITS) as (keyof typeof LIMITS)[];

function clip(value: string, max: number): string {
  if (value.length <= max) return value;
  const cut = value.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return (space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, "") + "…";
}

/** Pulls the JSON object out of whatever was pasted: a bare object, a ```json block, or the whole ChatGPT reply. */
function extractJson(text: string): unknown {
  const candidates: string[] = [];
  for (const m of text.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) candidates.push(m[1]!);
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first !== -1 && last > first) candidates.push(text.slice(first, last + 1));
  for (const raw of candidates) {
    const cleaned = raw
      .trim()
      .replace(/[“”]/g, '"') // curly quotes from some copy paths
      .replace(/,\s*([}\]])/g, "$1"); // trailing commas
    try {
      const value = JSON.parse(cleaned) as unknown;
      if (value && typeof value === "object" && !Array.isArray(value)) return value;
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}

const asText = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");

export type ParseResult = { ok: true; answer: ChatgptAnswer; filled: (keyof ChatgptAnswer)[] } | { ok: false; error: string };

/**
 * Reads ChatGPT's reply. Returns ok:false when the text is not a product answer at all
 * (so ordinary pastes into the form are left alone).
 */
export function parseChatgptAnswer(text: string): ParseResult {
  if (!text || !text.includes("{")) return { ok: false, error: "No ChatGPT product details found in the pasted text." };
  const obj = extractJson(text) as Record<string, unknown> | null;
  if (!obj) return { ok: false, error: "The pasted text looks cut off or is not valid. In ChatGPT, use the Copy button on the details box and paste again." };

  const answer: ChatgptAnswer = { name: "", category: "", short_description: "", description: "", craftsmanship_notes: "", care_instructions: "", customization_notes: "", also_categories: [], tags: [], specs: {}, seo_title: "", seo_description: "", alt_text: "" };
  for (const key of TEXT_KEYS) answer[key] = clip(asText(obj[key]), LIMITS[key]!) as never;

  const also = Array.isArray(obj.also_categories) ? obj.also_categories : [];
  answer.also_categories = [...new Set(also.map((c) => asText(c)).filter((c) => c && c.length <= 120))].slice(0, 5);

  const tags = Array.isArray(obj.tags) ? obj.tags : typeof obj.tags === "string" ? obj.tags.split(",") : [];
  answer.tags = [...new Set(tags.map((t) => asText(t).toLowerCase().replace(/^#/, "")).filter((t) => t && t.length <= 40))].slice(0, 12);

  if (obj.specs && typeof obj.specs === "object" && !Array.isArray(obj.specs)) {
    for (const [label, value] of Object.entries(obj.specs as Record<string, unknown>)) {
      const v = asText(value);
      if (label.trim() && v && !/^(unknown|n\/a|not visible|-)$/i.test(v)) answer.specs[label.trim()] = v.slice(0, 200);
    }
  }

  const filled = (Object.keys(answer) as (keyof ChatgptAnswer)[]).filter((k) => {
    const v = answer[k];
    return Array.isArray(v) ? v.length > 0 : typeof v === "object" ? Object.keys(v).length > 0 : v !== "";
  });
  const known = filled.filter((k) => k !== "category");
  if (!("craftvik_product" in obj) && known.length < 2) return { ok: false, error: "No ChatGPT product details found in the pasted text." };
  if (known.length === 0) return { ok: false, error: "ChatGPT's answer was empty. Ask it for the details again." };
  return { ok: true, answer, filled };
}

/* ─── Matching to this website's categories and specification fields ─ */

const norm = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");

export function matchCategory<T extends { id: string; name: string }>(name: string, categories: T[]): T | null {
  const n = norm(name);
  if (!n) return null;
  return categories.find((c) => norm(c.name) === n) ?? categories.find((c) => norm(c.name).replace(/s$/, "") === n.replace(/s$/, "")) ?? null;
}

export interface SpecDef {
  id: string;
  key: string;
  label: string;
  value_type: "text" | "number";
  unit_kind: "none" | "length" | "weight";
}
export type SpecFill = { value_text: string; value_number: string; unit: string };

export const SPEC_UNITS: Record<string, string[]> = { length: ["mm", "cm", "in"], weight: ["g", "kg"] };

const UNIT_ALIASES: Record<string, string> = {
  mm: "mm", millimetre: "mm", millimetres: "mm", millimeter: "mm", millimeters: "mm",
  cm: "cm", centimetre: "cm", centimetres: "cm", centimeter: "cm", centimeters: "cm",
  in: "in", inch: "in", inches: "in", '"': "in",
  g: "g", gram: "g", grams: "g", gm: "g", gms: "g",
  kg: "kg", kilogram: "kg", kilograms: "kg", kgs: "kg",
};

/** Turns ChatGPT's { "Label": "value" } pairs into the editor's spec values. Unknown labels and unusable numbers are reported, not guessed. */
export function matchSpecs(specs: Record<string, string>, defs: SpecDef[]): { values: Record<string, SpecFill>; skipped: string[] } {
  const values: Record<string, SpecFill> = {};
  const skipped: string[] = [];
  for (const [label, raw] of Object.entries(specs)) {
    const n = norm(label);
    const def = defs.find((d) => norm(d.label) === n || norm(d.key) === n);
    if (!def) {
      skipped.push(label);
      continue;
    }
    if (def.value_type === "text") {
      values[def.id] = { value_text: raw, value_number: "", unit: "" };
      continue;
    }
    const m = /^\s*(?:approx\.?|about|~)?\s*(\d+(?:[.,]\d+)?)\s*([a-z"]*)/i.exec(raw);
    const allowed = SPEC_UNITS[def.unit_kind] ?? [];
    const unit = m?.[2] ? UNIT_ALIASES[m[2].toLowerCase()] : allowed[0];
    if (!m || (def.unit_kind !== "none" && (!unit || !allowed.includes(unit)))) {
      skipped.push(label);
      continue;
    }
    values[def.id] = { value_text: "", value_number: m[1]!.replace(",", "."), unit: def.unit_kind === "none" ? "" : unit! };
  }
  return { values, skipped };
}

/**
 * A follow-up message the admin can paste into the same ChatGPT chat when the photos came out wrong
 * (a collage, people, or the wrong styles). Asked for in the chat itself, ChatGPT follows the designs reliably.
 */
export function buildDesignsRequest(settings: Pick<ChatgptHelperSettings, "photo_designs" | "photo_style">): string {
  const designs = photoDesigns(settings);
  const list = designs.map((d, i) => `${i + 1}) ${d.label}: ${d.prompt}`).join("\n");
  return designs.length === 1
    ? `Photo again, of the same product exactly as it is, product only (no people), original background completely replaced, no text in the image:\n${list}`
    : `Photo again in ${designs.length} designs. Create ${designs.length} separate images, one after another, one per design (not a collage, no text in the images), of the same product exactly as it is, product only (no people), original background completely replaced in each:\n${list}`;
}
