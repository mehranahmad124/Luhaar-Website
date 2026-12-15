import { describe, expect, it } from "vitest";
import { buildDesignsRequest, buildGptInstructions, chatgptOpenUrl, DEFAULT_CHATGPT_HELPER, isGptUrl, matchCategory, matchSpecs, MAX_PHOTO_DESIGNS, parseChatgptAnswer, PHOTO_STYLES, photoDesigns, type SpecDef } from "@/lib/chatgpt-helper";
import { chatgptHelperSettingsSchema } from "@/lib/validation/admin";

const REPLY = `Here are the product details:

\`\`\`json
{
  "craftvik_product": 1,
  "name": "Damascus Hunting Knife",
  "category": "knives",
  "short_description": "A hand-forged Damascus blade with a walnut handle.",
  "description": "A sturdy everyday knife.\\n\\nThe blade shows a flowing pattern.",
  "craftsmanship_notes": "Forged by hand.",
  "care_instructions": "- Keep dry\\n- Oil the blade",
  "customization_notes": "",
  "tags": ["Knife", "#damascus", "knife", "walnut"],
  "specs": { "Material": "Damascus steel", "Blade length": "12.5 cm", "Weight": "unknown", "Colour": "Brown" },
  "seo_title": "Damascus Hunting Knife with Walnut Handle",
  "seo_description": "Hand-forged Damascus hunting knife.",
  "alt_text": "Damascus knife with a walnut handle on a white background",
}
\`\`\`

Now creating the photo…`;

describe("parseChatgptAnswer", () => {
  it("reads the JSON block from a full ChatGPT reply (trailing commas, tags cleaned)", () => {
    const r = parseChatgptAnswer(REPLY);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.answer.name).toBe("Damascus Hunting Knife");
    expect(r.answer.description).toContain("\n\nThe blade");
    expect(r.answer.tags).toEqual(["knife", "damascus", "walnut"]);
    expect(r.answer.specs).toEqual({ Material: "Damascus steel", "Blade length": "12.5 cm", Colour: "Brown" });
  });

  it("accepts the bare object", () => {
    const r = parseChatgptAnswer('{"name":"Ring","short_description":"A ring."}');
    expect(r.ok && r.answer.name).toBe("Ring");
  });

  it("ignores ordinary text and unrelated JSON", () => {
    expect(parseChatgptAnswer("hello world").ok).toBe(false);
    expect(parseChatgptAnswer('{"foo": 1}').ok).toBe(false);
    expect(parseChatgptAnswer('{"name": "x", "broken": ').ok).toBe(false);
  });

  it("clips over-long SEO fields", () => {
    const r = parseChatgptAnswer(JSON.stringify({ craftvik_product: 1, name: "A", seo_title: "word ".repeat(40) }));
    expect(r.ok && r.answer.seo_title.length).toBeLessThanOrEqual(71);
  });
});

describe("matching", () => {
  const defs: SpecDef[] = [
    { id: "m", key: "material", label: "Material", value_type: "text", unit_kind: "none" },
    { id: "bl", key: "blade_length", label: "Blade length", value_type: "number", unit_kind: "length" },
    { id: "w", key: "weight", label: "Weight", value_type: "number", unit_kind: "weight" },
  ];

  it("maps specs by label or key and parses numbers with units", () => {
    const { values, skipped } = matchSpecs({ Material: "Brass", "blade_length": "approx. 12,5 centimetres", Weight: "heavy", Colour: "Brown" }, defs);
    expect(values).toEqual({ m: { value_text: "Brass", value_number: "", unit: "" }, bl: { value_text: "", value_number: "12.5", unit: "cm" } });
    expect(skipped).toEqual(["Weight", "Colour"]);
  });

  it("rejects a unit of the wrong kind", () => {
    expect(matchSpecs({ "Blade length": "200 g" }, defs).skipped).toEqual(["Blade length"]);
  });

  it("matches categories ignoring case, punctuation and plurals", () => {
    const cats = [{ id: "1", name: "Knives & Blades" }, { id: "2", name: "Rings" }];
    expect(matchCategory("knives and blades", cats)?.id).toBe("1");
    expect(matchCategory("Ring", cats)?.id).toBe("2");
    expect(matchCategory("Axes", cats)).toBeNull();
  });
});

describe("settings and instructions", () => {
  it("accepts only Custom GPT links", () => {
    expect(isGptUrl("https://chatgpt.com/g/g-abc123-craftvik-product-studio")).toBe(true);
    expect(isGptUrl("https://chatgpt.com/g/g-p-6b214af832a081918dd9aa6e29cdd62a/project")).toBe(true);
    expect(isGptUrl("https://chatgpt.com/g/g-p-abc/other")).toBe(false);
    expect(isGptUrl("https://evil.example/g/g-abc")).toBe(false);
    expect(chatgptOpenUrl({ gpt_url: "" })).toBe("https://chatgpt.com/");
    expect(chatgptHelperSettingsSchema.safeParse({ ...DEFAULT_CHATGPT_HELPER, gpt_url: "https://example.com" }).success).toBe(false);
    expect(chatgptHelperSettingsSchema.safeParse(DEFAULT_CHATGPT_HELPER).success).toBe(true);
  });

  it("builds instructions that list categories and spec fields and fit ChatGPT's limit", () => {
    const text = buildGptInstructions(DEFAULT_CHATGPT_HELPER, {
      brandName: "Craftvik",
      categories: ["Knives", "Rings"],
      specs: [{ label: "Blade length", value_type: "number", unit_kind: "length" }],
    });
    expect(text).toContain('"Knives", "Rings"');
    expect(text).toContain('"Blade length" (number + mm, cm or in)');
    expect(text.length).toBeLessThan(8000);
  });
});

describe("photo designs", () => {
  const ctx = { brandName: "Craftvik", categories: [], specs: [] };

  it("asks for one image per ticked design, in order, plus the custom design", () => {
    const s = { ...DEFAULT_CHATGPT_HELPER, photo_designs: ["dark", "white"], photo_style: "On a mossy rock in a misty forest." };
    expect(photoDesigns(s).map((d) => d.label)).toEqual(["Dark luxury", "White studio", "Custom"]);
    const text = buildGptInstructions(s, ctx);
    expect(text).toContain("create 3 separate photographs");
    expect(text).toContain("NEVER combine designs into one image");
    expect(text).toContain("Design 1 — Dark luxury:");
    expect(text).toContain("Design 3 — Custom: On a mossy rock");
    expect(text).toContain('"design 2 again"');
  });

  it("keeps old settings working (one preset stored as the style) and never asks for zero photos", () => {
    const old = { ...DEFAULT_CHATGPT_HELPER, photo_designs: [], photo_style: PHOTO_STYLES[1]!.prompt };
    expect(photoDesigns(old).map((d) => d.label)).toEqual(["Dark luxury"]);
    // Saved before designs existed: defaults fill in photo_designs, and the stored white style is not doubled.
    expect(photoDesigns({ ...DEFAULT_CHATGPT_HELPER, photo_style: PHOTO_STYLES[0]!.prompt }).map((d) => d.label)).toEqual(["White studio", "Dark luxury", "Rustic wood"]);
    expect(photoDesigns({ photo_designs: [], photo_style: "" })).toEqual([{ label: "White studio", prompt: PHOTO_STYLES[0]!.prompt }]);
    expect(buildGptInstructions({ ...DEFAULT_CHATGPT_HELPER, photo_designs: ["wood"] }, ctx)).toContain("create one new photograph");
  });

  it("caps designs at the maximum and drops unknown ids", () => {
    const s = { photo_designs: ["white", "dark", "wood", "stone", "velvet"], photo_style: "Custom thing" };
    expect(photoDesigns(s)).toHaveLength(MAX_PHOTO_DESIGNS);
    const parsed = chatgptHelperSettingsSchema.safeParse({ ...DEFAULT_CHATGPT_HELPER, photo_designs: ["white", "nope", "white"] });
    expect(parsed.success && parsed.data.photo_designs).toEqual(["white"]);
    expect(chatgptHelperSettingsSchema.safeParse({ ...DEFAULT_CHATGPT_HELPER, photo_designs: ["white", "dark", "wood", "stone", "velvet"] }).success).toBe(false);
  });

  it("fits ChatGPT's 8,000-character limit with the maximum designs and long custom text", () => {
    const s = { ...DEFAULT_CHATGPT_HELPER, photo_designs: ["white", "dark", "forge"], photo_style: "x".repeat(600), extra_notes: "y".repeat(1000), writing_tone: "z".repeat(400) };
    const many = { brandName: "Craftvik", brandDescription: "d".repeat(500), categories: Array.from({ length: 12 }, (_, i) => `Category ${i}`), specs: Array.from({ length: 15 }, (_, i) => ({ label: `Spec ${i}`, value_type: "text" as const, unit_kind: "none" as const })) };
    expect(buildGptInstructions(s, many).length).toBeLessThan(8000);
  });
});

describe("designs request", () => {
  it("lists every design for a follow-up message", () => {
    const text = buildDesignsRequest({ photo_designs: ["white", "forge"], photo_style: "" });
    expect(text).toContain("Create 2 separate images");
    expect(text).toContain("1) White studio:");
    expect(text).toContain("2) Blacksmith forge:");
    expect(buildDesignsRequest({ photo_designs: ["wood"], photo_style: "" })).toMatch(/^Photo again, of the same product/);
  });
});
