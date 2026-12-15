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
  {
    id: "midnight-brass",
    name: "Midnight & Brass",
    description: "Deep navy with polished brass — formal and grand.",
    colors: { parchment: "#F2F1EC", sandstone: "#D9D6C9", bronze: "#A08442", iron: "#1F2A3A", charcoal: "#141B26", white: "#FBFAF6" },
    heading_font: "cinzel",
  },
  {
    id: "forest-bronze",
    name: "Forest & Bronze",
    description: "Deep forest green with warm bronze accents.",
    colors: { parchment: "#F1F2EC", sandstone: "#D5DBCB", bronze: "#8C6A3E", iron: "#24372C", charcoal: "#17241C", white: "#FAFBF6" },
    heading_font: "cormorant",
  },
  {
    id: "oxblood",
    name: "Oxblood Leather",
    description: "Rich burgundy, like a leather sheath.",
    colors: { parchment: "#F6F0EC", sandstone: "#E6D3CB", bronze: "#9A6A47", iron: "#4A2226", charcoal: "#2B1316", white: "#FCF8F5" },
    heading_font: "cormorant",
  },
  {
    id: "slate-silver",
    name: "Slate & Silver",
    description: "Cool slate greys with silver accents — modern.",
    colors: { parchment: "#F2F3F3", sandstone: "#D8DCDE", bronze: "#7B8691", iron: "#33383D", charcoal: "#1E2226", white: "#FAFBFB" },
    heading_font: "cinzel",
  },
  {
    id: "smoke-ember",
    name: "Smoke & Ember",
    description: "Smoky charcoal with a glowing ember orange.",
    colors: { parchment: "#EEEBE7", sandstone: "#D9D1C7", bronze: "#C0612B", iron: "#2E2A27", charcoal: "#1A1816", white: "#F9F7F4" },
    heading_font: "cormorant",
  },
  {
    id: "sand-dune",
    name: "Desert Sand",
    description: "Warm sand and saddle brown — earthy and light.",
    colors: { parchment: "#F7F2E9", sandstone: "#E9DDC8", bronze: "#A97F4A", iron: "#4B3B2A", charcoal: "#2C2219", white: "#FFFCF6" },
    heading_font: "cormorant",
  },
  {
    id: "verdigris",
    name: "Verdigris Patina",
    description: "Aged-copper green patina, calm and distinctive.",
    colors: { parchment: "#EEF3F1", sandstone: "#CFE0DA", bronze: "#3F8072", iron: "#213B37", charcoal: "#132522", white: "#F8FBFA" },
    heading_font: "cormorant",
  },
  {
    id: "walnut",
    name: "Walnut Handle",
    description: "Polished walnut wood and warm cream.",
    colors: { parchment: "#F4EEE7", sandstone: "#E0D2C2", bronze: "#8E5F3A", iron: "#3B2A20", charcoal: "#231912", white: "#FCF8F4" },
    heading_font: "cormorant",
  },
  {
    id: "blackened-steel",
    name: "Blackened Steel",
    description: "Near-black and pale grey — bold monochrome.",
    colors: { parchment: "#EDEDEB", sandstone: "#D2D2CE", bronze: "#8A8A84", iron: "#262626", charcoal: "#141414", white: "#F8F8F6" },
    heading_font: "cinzel",
  },
  {
    id: "damascus-plum",
    name: "Damascus Plum",
    description: "Muted plum and mauve — moody and elegant.",
    colors: { parchment: "#F4F0F3", sandstone: "#E0D5DD", bronze: "#8A5A7A", iron: "#3A2636", charcoal: "#22151F", white: "#FBF8FA" },
    heading_font: "cormorant",
  },
  {
    id: "ajrak-indigo",
    name: "Ajrak Indigo",
    description: "Deep indigo with madder red, inspired by Sindhi block-printed ajrak.",
    colors: { parchment: "#F1F0F4", sandstone: "#D8D6E4", bronze: "#A2412F", iron: "#1E2550", charcoal: "#121633", white: "#FAFAFD" },
    heading_font: "cinzel",
  },
  {
    id: "mughal-emerald",
    name: "Mughal Emerald",
    description: "Royal emerald and antique gold, like Mughal palace tilework.",
    colors: { parchment: "#F3F1E8", sandstone: "#DCDCC6", bronze: "#A88838", iron: "#0F3B2E", charcoal: "#09241C", white: "#FBFAF3" },
    heading_font: "cinzel",
  },
  {
    id: "lapis-gold",
    name: "Lapis & Gold",
    description: "Ultramarine lapis stone set in warm gold.",
    colors: { parchment: "#F2F2F0", sandstone: "#D6DAE6", bronze: "#B08A2E", iron: "#1F3A7A", charcoal: "#121F42", white: "#FBFBF9" },
    heading_font: "cormorant",
  },
  {
    id: "saffron-iron",
    name: "Saffron & Iron",
    description: "Black iron with a glowing saffron accent — bold and modern.",
    colors: { parchment: "#F7F3EA", sandstone: "#ECDDBE", bronze: "#D08A1A", iron: "#262422", charcoal: "#141312", white: "#FDFBF6" },
    heading_font: "cinzel",
  },
  {
    id: "rose-gold",
    name: "Rose Gold",
    description: "Blush stone with rose-gold accents — soft and luxurious.",
    colors: { parchment: "#F8F1EF", sandstone: "#EDD9D4", bronze: "#B5766A", iron: "#4A2E2C", charcoal: "#2C1A19", white: "#FDF9F8" },
    heading_font: "cormorant",
  },
  {
    id: "arctic-steel",
    name: "Arctic Steel",
    description: "Icy white and cold blue steel — crisp and contemporary.",
    colors: { parchment: "#F1F4F6", sandstone: "#D7E0E6", bronze: "#5B7F95", iron: "#1E2C36", charcoal: "#111A21", white: "#FAFCFD" },
    heading_font: "cinzel",
  },
  {
    id: "corten-rust",
    name: "Corten Rust",
    description: "Weathered-steel orange on warm grey, like a rusted gate.",
    colors: { parchment: "#F3EFEA", sandstone: "#E2D3C6", bronze: "#B4532A", iron: "#3B2A22", charcoal: "#221813", white: "#FBF8F5" },
    heading_font: "cormorant",
  },
  {
    id: "teal-copper",
    name: "Teal & Copper",
    description: "Deep teal with bright copper — a striking complementary pair.",
    colors: { parchment: "#EFF3F1", sandstone: "#D2E0DB", bronze: "#B8693A", iron: "#123C3E", charcoal: "#0A2526", white: "#F9FBFA" },
    heading_font: "cormorant",
  },
  {
    id: "gallery-mono",
    name: "Gallery Mono",
    description: "Pure black and white with grey — lets the photos do the talking.",
    colors: { parchment: "#F5F5F4", sandstone: "#E0E0DE", bronze: "#7A7A78", iron: "#2A2A2A", charcoal: "#111111", white: "#FFFFFF" },
    heading_font: "cinzel",
  },
  {
    id: "royal-ruby",
    name: "Royal Ruby",
    description: "Jewel ruby with soft gold — rich, festive and grand.",
    colors: { parchment: "#F6F0EE", sandstone: "#E8D3D0", bronze: "#B8903C", iron: "#5A1420", charcoal: "#330A12", white: "#FCF8F7" },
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

/**
 * Admin portal colours in light mode, taken from the website's colour theme so the portal
 * looks like the website: parchment page, white panels, iron buttons, bronze highlights and a
 * dark iron sidebar. Text colours are pushed until they pass WCAG AA on their background.
 */
export function adminThemeVars(colors: BrandColors): Record<string, string> {
  if (!(Object.values(colors) as string[]).every((c) => HEX.test(c))) return {};
  const { parchment, sandstone, bronze, iron, charcoal, white } = colors;
  return {
    "--admin-bg": parchment,
    "--admin-panel": white,
    "--admin-border": mix(sandstone, white, 0.25),
    "--admin-text": charcoal,
    "--admin-muted": reach(mix(charcoal, parchment, 0.45), charcoal, white, 5.5),
    "--admin-accent": iron,
    "--admin-accent-fg": white,
    "--admin-hover": mix(sandstone, white, 0.55),
    "--admin-brand": reach(bronze, charcoal, parchment, 4.6),
    "--admin-side": iron,
    "--admin-side-fg": white,
    "--admin-side-muted": reach(sandstone, white, iron, 4.6),
    "--admin-side-hover": mix(iron, white, 0.08),
    "--admin-side-active": mix(iron, white, 0.15),
    "--admin-side-mark": bronze,
    "--admin-side-border": mix(iron, white, 0.12),
  };
}
