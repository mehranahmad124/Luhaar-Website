"use client";

import { useId, useState } from "react";
import { Ruler } from "lucide-react";
import {
  BRACELET_SIZES,
  braceletSizeFor,
  braceletSizeLine,
  nearestRingSize,
  RING_SIZES,
  ringSizeLine,
  SIZE_EVENT,
  type SizeGuideKind,
} from "@/lib/size-guide";

/** Size chart with a finder; the chosen size can be added to the inquiry form on the page. */
export function SizeGuide({ kind }: { kind: SizeGuideKind }) {
  const id = useId();
  const [measure, setMeasure] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const value = Number.parseFloat(measure.replace(",", "."));
  const found = measure.trim() ? (kind === "ring" ? nearestRingSize(value) : braceletSizeFor(value)) : null;
  const foundKey = found ? ("us" in found ? found.us : found.label) : null;
  const selectedKey = picked ?? foundKey;

  const ring = kind === "ring" ? RING_SIZES.find((s) => s.us === selectedKey) : undefined;
  const bracelet = kind === "bracelet" ? BRACELET_SIZES.find((s) => s.label === selectedKey) : undefined;
  const line = ring ? ringSizeLine(ring) : bracelet ? braceletSizeLine(bracelet) : null;
  const selectedName = ring ? `US ${ring.us}` : bracelet ? `size ${bracelet.label}` : "";

  const select = (key: string) => {
    setPicked(key === selectedKey ? null : key);
    setAdded(false);
  };

  const addToInquiry = () => {
    if (!line) return;
    window.dispatchEvent(new CustomEvent(SIZE_EVENT, { detail: line }));
    setAdded(true);
    document.getElementById("inquire")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <details className="group mt-4 border-b border-line first-of-type:mt-10 first-of-type:border-t print:hidden">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-medium text-charcoal">
        <span className="inline-flex items-center gap-2">
          <Ruler className="h-4 w-4 text-bronze" aria-hidden /> {kind === "ring" ? "Ring size guide" : "Bracelet size guide"}
        </span>
        <span aria-hidden className="text-lg text-bronze transition-transform group-open:rotate-45">
          +
        </span>
      </summary>

      <div className="pb-6 text-[0.95rem] text-iron">
        <p className="leading-relaxed">
          {kind === "ring"
            ? "Measure the inside of a ring that fits you well, across the middle (diameter), or wrap a strip of paper around your finger and measure its length (circumference)."
            : "Wrap a tape or strip of paper snugly around your wrist, just above the wrist bone, and measure it. Cuffs can be gently adjusted; other sizes are made on request."}
        </p>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor={`${id}-m`} className="field-label">
              {kind === "ring" ? "Diameter or circumference (mm)" : "Wrist measurement (cm)"}
            </label>
            <input
              id={`${id}-m`}
              inputMode="decimal"
              autoComplete="off"
              value={measure}
              onChange={(e) => {
                setMeasure(e.target.value);
                setPicked(null);
                setAdded(false);
              }}
              placeholder={kind === "ring" ? "e.g. 18 or 57" : "e.g. 17"}
              className="field-input w-44"
            />
          </div>
          <p className="min-h-11 py-2.5 text-sm" aria-live="polite">
            {!measure.trim() ? "" : found ? (
              <>
                Your size: <span className="font-medium text-charcoal">{"us" in found ? `US ${found.us} · UK ${found.uk} · EU ${found.eu}` : `${found.label} (${found.length} cm bracelet)`}</span>
              </>
            ) : (
              "That is outside our chart. Tell us the measurement in your inquiry and we can make it to size."
            )}
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[18rem] border-collapse text-left text-sm">
            <caption className="sr-only">{kind === "ring" ? "Ring sizes" : "Bracelet sizes"}. Choose a row to select that size.</caption>
            <thead>
              <tr className="border-b border-line text-[0.7rem] tracking-[0.14em] text-stone uppercase">
                {kind === "ring" ? (
                  <>
                    <th className="py-2 pr-3 font-semibold">US</th>
                    <th className="py-2 pr-3 font-semibold">UK</th>
                    <th className="py-2 pr-3 font-semibold">EU</th>
                    <th className="py-2 pr-3 font-semibold">Diameter</th>
                    <th className="py-2 font-semibold">Circumference</th>
                  </>
                ) : (
                  <>
                    <th className="py-2 pr-3 font-semibold">Size</th>
                    <th className="py-2 pr-3 font-semibold">Wrist</th>
                    <th className="py-2 font-semibold">Bracelet length</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {kind === "ring"
                ? RING_SIZES.map((s) => (
                    <Row key={s.us} selected={s.us === selectedKey} label={`US ${s.us}`} onSelect={() => select(s.us)} cells={[s.uk, String(s.eu), `${s.diameter.toFixed(1)} mm`, `${s.circumference.toFixed(1)} mm`]} />
                  ))
                : BRACELET_SIZES.map((s) => (
                    <Row key={s.label} selected={s.label === selectedKey} label={s.label} onSelect={() => select(s.label)} cells={[`${s.wristFrom}–${s.wristTo} cm`, `${s.length} cm`]} />
                  ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" className="btn-outline" disabled={!line} onClick={addToInquiry}>
            {line ? `Add ${selectedName} to my inquiry` : "Choose a size to add it to your inquiry"}
          </button>
          <span className="text-sm text-bronze-strong" aria-live="polite">
            {added ? "Added to your inquiry message." : ""}
          </span>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-stone">Hand-forged pieces can vary slightly. If you are between sizes, choose the larger one or tell us your measurement.</p>
      </div>
    </details>
  );
}

function Row({ selected, label, cells, onSelect }: { selected: boolean; label: string; cells: string[]; onSelect: () => void }) {
  return (
    <tr className={selected ? "bg-bronze/10" : "border-b border-line/60"}>
      <th scope="row" className="py-0 pr-3 font-normal">
        <button type="button" aria-pressed={selected} onClick={onSelect} className="min-h-9 w-full text-left font-medium text-charcoal underline-offset-4 hover:underline aria-pressed:text-bronze-strong">
          {label}
        </button>
      </th>
      {cells.map((c, i) => (
        <td key={i} className="py-1.5 pr-3 tabular-nums">
          {c}
        </td>
      ))}
    </tr>
  );
}
