import type { BrandColors } from "@/lib/types";

/**
 * Colour themes (safe on the server and in the browser). Settings hold six brand colours; the
 * shades the stylesheet also needs (strong bronze for text and buttons, secondary text, borders)
 * are worked out from them here, so any theme stays readable.
 */

const HEX = /^#[0-9a-fA-F]{6}$/;

function rgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}
function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("")}`;
}

/** WCAG relative luminance. */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** WCAG contrast ratio between two colours (1–21). */
export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1! + 0.05) / (l2! + 0.05);
}

/** `amount` of colour b mixed into colour a (0 = a, 1 = b). */
export function mix(a: string, b: string, amount: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return toHex([0, 1, 2].map((i) => x[i]! + (y[i]! - x[i]!) * amount) as [number, number, number]);
}

/** The first mix of `from` towards `to` that reaches the contrast ratio against `bg`. */
function reach(from: string, to: string, bg: string, ratio: number): string {
  for (let t = 0; t <= 1; t += 0.02) {
    const c = mix(from, to, t);
    if (contrast(c, bg) >= ratio) return c;
  }
  return to;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  colors: BrandColors;
  heading_font: "cormorant" | "cinzel";
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "forge",
    name: "Forge (default)",
    description: "Warm parchment, bronze and iron.",
    colors: { parchment: "#F5F1E8", sandstone: "#DDD3C1", bronze: "#94734D", iron: "#353733", charcoal: "#20221F", white: "#FCFAF6" },
    heading_font: "cormorant",
  },
  {
    id: "ivory-gold",
    name: "Ivory & Gold",
    description: "Light ivory with antique gold accents.",
    colors: { parchment: "#F8F4EC", sandstone: "#E8DCC4", bronze: "#A8843E", iron: "#3A3428", charcoal: "#231E16", white: "#FFFDF8" },
    heading_font: "cormorant",
  },
  {
    id: "steel",
    name: "Tempered Steel",
    description: "Cool grey and blued-steel accents.",
    colors: { parchment: "#F1F3F4", sandstone: "#D5DCE0", bronze: "#4F7A94", iron: "#2E3A44", charcoal: "#1B232A", white: "#FAFBFC" },
    heading_font: "cinzel",
  },
  {
    id: "olive",
    name: "Olive Workshop",
    description: "Earthy stone with olive-brass accents.",
    colors: { parchment: "#F3F2EA", sandstone: "#DAD8C5", bronze: "#7C7A3E", iron: "#343A2C", charcoal: "#1F231A", white: "#FBFAF4" },
    heading_font: "cormorant",
  },
  {
    id: "terracotta",
    name: "Terracotta",
    description: "Warm clay and copper-red accents.",
    colors: { parchment: "#F7EFE8", sandstone: "#E9D2C2", bronze: "#B0603C", iron: "#3D2C25", charcoal: "#241915", white: "#FFFAF6" },
    heading_font: "cormorant",
  },
  {
    id: "copper",
    name: "Charcoal & Copper",
    description: "Neutral greys with burnished copper.",
    colors: { parchment: "#EFEDEA", sandstone: "#D6D1CA", bronze: "#B26E3F", iron: "#2D2B29", charcoal: "#191817", white: "#FAF9F7" },
    heading_font: "cinzel",
  },
];

/** The preset these colours match, if any. */
export function matchingPreset(colors: BrandColors): ThemePreset | undefined {
  return THEME_PRESETS.find((p) => (Object.keys(p.colors) as (keyof BrandColors)[]).every((k) => p.colors[k].toLowerCase() === (colors[k] ?? "").toLowerCase()));
}

/**
 * CSS custom properties for the derived shades. Empty for the default Forge colours, whose
 * hand-tuned shades in globals.css are kept as they are.
 */
export function derivedThemeVars(colors: BrandColors): Record<string, string> {
  if (!(Object.values(colors) as string[]).every((c) => HEX.test(c))) return {};
  if (matchingPreset(colors)?.id === "forge") return {};
  const { parchment, sandstone, bronze, charcoal } = colors;
  return {
    // Text and buttons in the accent colour: at least 4.5:1 on parchment.
    "--color-bronze-strong": reach(bronze, charcoal, parchment, 4.6),
    // Secondary text: at least 6:1 on parchment.
    "--color-stone": reach(mix(charcoal, parchment, 0.45), charcoal, parchment, 6),
    // Hairlines (decorative) and form outlines (at least 3:1, WCAG 1.4.11).
    "--color-line": mix(sandstone, bronze, 0.08),
    "--color-field-border": reach(mix(sandstone, charcoal, 0.3), charcoal, parchment, 3),
  };
}
