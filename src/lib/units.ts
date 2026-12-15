/** Metric / imperial conversion for specification values such as "45 cm", "30 × 20 cm" or "1.2 kg". */

export type UnitSystem = "metric" | "imperial";

const NUM = String.raw`\d+(?:\.\d+)?`;
// A number, or several joined by × / x ("30 × 20 × 5"), followed by a unit. Longer units first.
const MEASURE = new RegExp(String.raw`(${NUM}(?:\s*[×xX]\s*${NUM})*)\s*(mm|cm|kg|g|m|inches|inch|in|"|ft|lbs|lb|oz)(?![a-zA-Z])`, "g");

type Unit = "mm" | "cm" | "m" | "kg" | "g" | "in" | "ft" | "lb" | "oz";
const ALIASES: Record<string, Unit> = { inches: "in", inch: "in", '"': "in", lbs: "lb" };
const METRIC = new Set<Unit>(["mm", "cm", "m", "kg", "g"]);

function round(n: number): string {
  const digits = n >= 100 ? 0 : n >= 1 ? 1 : 2;
  return String(Number(n.toFixed(digits)));
}

/** Converts each number to the target system; returns the unit to show after them. */
function convert(values: number[], unit: Unit, to: UnitSystem): { values: number[]; unit: string } | null {
  if (METRIC.has(unit) === (to === "metric")) return null;
  const max = Math.max(...values);
  const map = (f: number, u: string) => ({ values: values.map((v) => v * f), unit: u });
  switch (unit) {
    case "mm":
      return map(1 / 25.4, "in");
    case "cm":
      return map(1 / 2.54, "in");
    case "m":
      return map(1 / 0.3048, "ft");
    case "kg":
      return map(2.20462, "lb");
    case "g":
      return max * 0.035274 >= 16 ? map(0.00220462, "lb") : map(0.035274, "oz");
    case "in":
      return max * 2.54 >= 100 ? map(0.0254, "m") : map(2.54, "cm");
    case "ft":
      return map(0.3048, "m");
    case "lb":
      return max * 0.453592 < 1 ? map(453.592, "g") : map(0.453592, "kg");
    case "oz":
      return max * 28.3495 >= 1000 ? map(0.0283495, "kg") : map(28.3495, "g");
  }
}

/** Rewrites every measurement in `text` into the given system; anything else is left as written. */
export function convertMeasurements(text: string, to: UnitSystem): string {
  return text.replace(MEASURE, (match, nums: string, rawUnit: string) => {
    const unit = (ALIASES[rawUnit] ?? rawUnit) as Unit;
    const values = nums.split(/\s*[×xX]\s*/).map(Number);
    const out = convert(values, unit, to);
    if (!out) return match;
    return `${out.values.map(round).join(" × ")} ${out.unit}`;
  });
}

/** True when the text holds at least one measurement the switch can convert. */
export function hasMeasurement(text: string): boolean {
  MEASURE.lastIndex = 0;
  return MEASURE.test(text);
}

/** Zones of the countries that read sizes in inches and pounds: the United States, Liberia and Myanmar. */
const IMPERIAL_ZONES = /^(America\/(New_York|Detroit|Chicago|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Yakutat|Nome|Metlakatla|Adak|Menominee|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)|Pacific\/Honolulu|US\/.+|Africa\/Monrovia|Asia\/(Yangon|Rangoon))$/;

/**
 * Default units for a visitor, from their time zone. Browser language is no guide: most
 * browsers worldwide report "en-US", including in Pakistan and much of Europe.
 */
export function defaultUnits(timeZone: string | undefined): UnitSystem {
  return timeZone && IMPERIAL_ZONES.test(timeZone) ? "imperial" : "metric";
}
