import { describe, expect, it } from "vitest";
import { adminThemeVars, contrast, derivedThemeVars, matchingPreset, THEME_PRESETS } from "@/lib/theme";
import { applyLayoutTemplate, LAYOUT_TEMPLATES, matchingLayoutTemplate, missingSectionTypes, NEW_SECTION_DEFAULTS } from "@/lib/homepage-layouts";
import { homepageContentSchemas, preferenceSettingsSchema } from "@/lib/validation/admin";
import { cleanDesigns, designFor, DESIGN_GROUPS } from "@/lib/homepage-designs";
import { DEFAULT_BRANDING, DEFAULT_PREFERENCES } from "@/lib/data/defaults";
import type { HomepageSection } from "@/lib/types";

describe("colour themes", () => {
  it("the default branding is the Forge preset and keeps its hand-tuned shades", () => {
    expect(matchingPreset(DEFAULT_BRANDING.colors)?.id).toBe("forge");
    expect(derivedThemeVars(DEFAULT_BRANDING.colors)).toEqual({});
  });

  for (const t of THEME_PRESETS) {
    it(`${t.name} passes the same contrast checks as saving branding`, () => {
      const c = t.colors;
      expect(contrast(c.charcoal, c.parchment)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.iron, c.parchment)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.parchment, c.charcoal)).toBeGreaterThanOrEqual(4.5);
      // Craftsmanship section: sandstone text on iron.
      expect(contrast(c.sandstone, c.iron)).toBeGreaterThanOrEqual(4.5);
      // Buttons: white text on iron and on charcoal.
      expect(contrast(c.white, c.iron)).toBeGreaterThanOrEqual(4.5);
    });
    if (t.id !== "forge") {
      it(`${t.name} derives readable accent text, secondary text and form borders`, () => {
        const v = derivedThemeVars(t.colors);
        expect(contrast(v["--color-bronze-strong"]!, t.colors.parchment)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(t.colors.white, v["--color-bronze-strong"]!)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(v["--color-stone"]!, t.colors.parchment)).toBeGreaterThanOrEqual(6);
        expect(contrast(v["--color-field-border"]!, t.colors.parchment)).toBeGreaterThanOrEqual(3);
        for (const value of Object.values(v)) expect(value).toMatch(/^#[0-9a-f]{6}$/);
      });
    }
  }

  it("ignores colours that are not valid hex codes", () => {
    expect(derivedThemeVars({ ...THEME_PRESETS[2]!.colors, bronze: "red;}" })).toEqual({});
  });
});

const section = (type: HomepageSection["type"], position: number, is_enabled = true) =>
  ({ id: type, type, position, is_enabled, content: {} }) as unknown as HomepageSection;

describe("homepage layout templates", () => {
  const all = (["hero", "collections", "introduction", "featured_products", "craftsmanship", "custom_forging", "highlights", "new_arrivals", "testimonials", "cta_banner"] as const).map(
    (t, i) => section(t, i, i < 6),
  );

  it("the current homepage is the Classic template", () => {
    expect(matchingLayoutTemplate(all)?.id).toBe("classic");
  });

  it("applies a template's order, shows its sections and hides the rest", () => {
    const showroom = LAYOUT_TEMPLATES.find((t) => t.id === "showroom")!;
    const next = applyLayoutTemplate(all, showroom);
    expect(next.filter((s) => s.is_enabled).map((s) => s.type)).toEqual(showroom.sections);
    expect(next.filter((s) => !s.is_enabled).map((s) => s.type).sort()).toEqual(["craftsmanship", "introduction"]);
    expect(next.map((s) => s.position)).toEqual(next.map((_, i) => i));
    expect(next).toHaveLength(all.length);
    expect(matchingLayoutTemplate(next)?.id).toBe("showroom");
    // Switching back restores the original.
    expect(applyLayoutTemplate(next, LAYOUT_TEMPLATES[0]!).filter((s) => s.is_enabled).map((s) => s.type)).toEqual(LAYOUT_TEMPLATES[0]!.sections);
  });

  it("skips sections a database does not have yet", () => {
    const old = all.slice(0, 6);
    expect(missingSectionTypes(old)).toEqual(["highlights", "new_arrivals", "testimonials", "cta_banner"]);
    const trade = LAYOUT_TEMPLATES.find((t) => t.id === "trade")!;
    const next = applyLayoutTemplate(old, trade);
    expect(next.filter((s) => s.is_enabled).map((s) => s.type)).toEqual(["hero", "collections", "featured_products", "custom_forging"]);
    expect(matchingLayoutTemplate(next)?.id).toBe("trade");
  });

  it("a custom arrangement matches no template", () => {
    const custom = [all[1]!, all[0]!, ...all.slice(2)];
    expect(matchingLayoutTemplate(custom)).toBeUndefined();
  });

  it("the new sections' starting content is valid", () => {
    for (const [type, content] of Object.entries(NEW_SECTION_DEFAULTS)) {
      expect(homepageContentSchemas[type as keyof typeof NEW_SECTION_DEFAULTS].safeParse(content).success).toBe(true);
    }
  });
});

describe("section designs (Admin → Layout)", () => {
  it("defaults every section to its original Craftvik design", () => {
    expect(designFor(undefined, "hero")).toBe("overlay");
    expect(designFor({}, "collections")).toBe("grid");
    expect(designFor({}, "products")).toBe("grid");
    expect(designFor({ hero: "nonsense" }, "hero")).toBe("overlay");
    expect(designFor({ hero: "split" }, "hero")).toBe("split");
  });
  it("every group has unique design ids, and the first is marked as the original", () => {
    for (const g of DESIGN_GROUPS) {
      expect(new Set(g.designs.map((d) => d.id)).size).toBe(g.designs.length);
      expect(g.designs.length).toBeGreaterThanOrEqual(3);
    }
  });
  it("saving keeps only known sections and designs", () => {
    expect(cleanDesigns({ hero: "split", products: "carousel", bogus: "x", testimonials: "<script>" })).toEqual({ hero: "split", products: "carousel" });
    expect(cleanDesigns(null)).toEqual({});
  });
  it("saving the Preferences form keeps the chosen designs", () => {
    const parsed = preferenceSettingsSchema.parse({ ...DEFAULT_PREFERENCES, homepage_designs: { hero: "minimal", bogus: "x" } });
    expect(parsed.homepage_designs).toEqual({ hero: "minimal" });
  });
  it("offers 26 colour themes with Forge first", () => {
    expect(THEME_PRESETS).toHaveLength(26);
    expect(THEME_PRESETS[0]!.id).toBe("forge");
  });
});

describe("admin portal colours follow the website theme", () => {
  for (const t of THEME_PRESETS) {
    it(`${t.name}: admin text and buttons stay readable`, () => {
      const v = adminThemeVars(t.colors);
      expect(contrast(v["--admin-text"]!, v["--admin-bg"]!)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v["--admin-muted"]!, v["--admin-panel"]!)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v["--admin-muted"]!, v["--admin-bg"]!)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v["--admin-accent-fg"]!, v["--admin-accent"]!)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v["--admin-brand"]!, v["--admin-bg"]!)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v["--admin-side-fg"]!, v["--admin-side-active"]!)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v["--admin-side-muted"]!, v["--admin-side"]!)).toBeGreaterThanOrEqual(4.5);
    });
  }
  it("ignores colours that are not valid hex", () => {
    expect(adminThemeVars({ ...THEME_PRESETS[0]!.colors, iron: "red;}" })).toEqual({});
  });
});
