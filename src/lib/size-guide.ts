/**
 * Ring and bracelet sizing (safe on the server). Ring sizes follow the standard conversion
 * from US size to inner diameter: d (mm) = 11.63 + 0.8128 × US size; EU size is the inner
 * circumference in millimetres (ISO 8653).
 */
export type SizeGuideKind = "ring" | "bracelet";

export interface RingSize {
  us: string;
  uk: string;
  eu: number;
  diameter: number;
  circumference: number;
}

// An array, not an object: objects list number-like keys ("4", "5") before "4.5".
const UK_BY_US: [string, string][] = [
  ["4", "H½"], ["4.5", "I½"], ["5", "J½"], ["5.5", "K½"], ["6", "L½"], ["6.5", "M½"], ["7", "N½"], ["7.5", "O½"], ["8", "P½"],
  ["8.5", "Q½"], ["9", "R½"], ["9.5", "S½"], ["10", "T½"], ["10.5", "U½"], ["11", "V½"], ["11.5", "W½"], ["12", "Y"], ["12.5", "Z"], ["13", "Z+1"],
];

const round1 = (n: number) => Math.round(n * 10) / 10;

export const RING_SIZES: RingSize[] = UK_BY_US.map(([us, uk]) => {
  const diameter = 11.63 + 0.8128 * Number(us);
  return { us, uk, eu: Math.round(Math.PI * diameter), diameter: round1(diameter), circumference: round1(Math.PI * diameter) };
});

export interface BraceletSize {
  label: string;
  /** Wrist circumference range in cm. */
  wristFrom: number;
  wristTo: number;
  /** Inner length of the bracelet in cm. */
  length: number;
}

export const BRACELET_SIZES: BraceletSize[] = [
  { label: "XS", wristFrom: 13.5, wristTo: 14.9, length: 16 },
  { label: "S", wristFrom: 15, wristTo: 16.4, length: 17.5 },
  { label: "M", wristFrom: 16.5, wristTo: 17.9, length: 19 },
  { label: "L", wristFrom: 18, wristTo: 19.4, length: 20.5 },
  { label: "XL", wristFrom: 19.5, wristTo: 21, length: 22 },
];

/** Which guide, if any, applies to a product, from its collection trail and name. */
export function sizeGuideFor(categorySlugs: string[], productName: string): SizeGuideKind | null {
  const text = `${categorySlugs.join(" ")} ${productName}`.toLowerCase();
  if (/\brings?\b|signet/.test(text)) return "ring";
  if (/bracelet|bangle|cuff|wrist/.test(text)) return "bracelet";
  return null;
}

/**
 * The nearest ring size to a measurement: an inner diameter (under 30 mm) or an inner
 * circumference (30 mm and over). Null when the value is outside the chart.
 */
export function nearestRingSize(mm: number): RingSize | null {
  if (!Number.isFinite(mm) || mm <= 0) return null;
  const diameter = mm >= 30 ? mm / Math.PI : mm;
  const first = RING_SIZES[0]!;
  const last = RING_SIZES[RING_SIZES.length - 1]!;
  if (diameter < first.diameter - 0.6 || diameter > last.diameter + 0.6) return null;
  return RING_SIZES.reduce((best, s) => (Math.abs(s.diameter - diameter) < Math.abs(best.diameter - diameter) ? s : best));
}

/** The bracelet size for a wrist measurement in cm. Null when it is outside the chart. */
export function braceletSizeFor(wristCm: number): BraceletSize | null {
  if (!Number.isFinite(wristCm)) return null;
  return BRACELET_SIZES.find((s) => wristCm >= s.wristFrom && wristCm < s.wristTo + 0.1) ?? null;
}

export function ringSizeLine(s: RingSize): string {
  return `Ring size: US ${s.us} / UK ${s.uk} / EU ${s.eu} (inner diameter ${s.diameter.toFixed(1)} mm).`;
}

export function braceletSizeLine(s: BraceletSize): string {
  return `Bracelet size: ${s.label}, for a ${s.wristFrom}–${s.wristTo} cm wrist (bracelet length ${s.length} cm).`;
}

/** Puts the size line in an inquiry message, replacing an earlier size line rather than adding a second. */
export function withSizeLine(message: string, line: string): string {
  const kept = message
    .split("\n")
    .filter((l) => !/^(Ring|Bracelet) size: /.test(l))
    .join("\n")
    .replace(/\s+$/, "");
  return kept ? `${kept}\n${line}` : line;
}

/** Event a size guide sends to the inquiry form on the same page. */
export const SIZE_EVENT = "craftvik:size";
