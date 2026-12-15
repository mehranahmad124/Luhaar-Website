"use client";

import { useSyncExternalStore } from "react";
import type { ProductSpec } from "@/lib/types";
import { convertMeasurements, hasMeasurement, type UnitSystem } from "@/lib/units";
import { cn } from "@/lib/utils";

const KEY = "craftvik.units.v1";
const EVENT = `${KEY}:change`;

function readUnits(): UnitSystem {
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === "metric" || saved === "imperial") return saved;
  } catch {
    // Storage blocked: fall back to the visitor's locale.
  }
  // The United States, Liberia and Myanmar read sizes in inches and pounds.
  return /-(US|LR|MM)$/i.test(navigator.language) ? "imperial" : "metric";
}

function setUnits(value: UnitSystem) {
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    // Not remembered, but still applied for this page.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && onChange();
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The visitor's chosen units, or null while rendering on the server (values then show as entered). */
function useUnits(): UnitSystem | null {
  return useSyncExternalStore(subscribe, readUnits, () => null);
}

/** Product specifications, with a cm/in · kg/lb switch when any value is a measurement. */
export function SpecList({ specs }: { specs: ProductSpec[] }) {
  const units = useUnits();
  const convertible = specs.some((s) => hasMeasurement(s.value));

  return (
    <section aria-labelledby="specs-heading" className="mt-10 print:mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="specs-heading" className="text-[0.72rem] font-semibold tracking-[0.2em] text-charcoal uppercase">
          Specifications
        </h2>
        {convertible && (
          <div role="group" aria-label="Measurement units" className="inline-flex border border-line text-xs print:hidden">
            {(
              [
                ["metric", "cm · kg"],
                ["imperial", "in · lb"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={units === value}
                onClick={() => setUnits(value)}
                className={cn("min-h-9 px-3 tracking-wide transition-colors", units === value ? "bg-iron text-soft-white" : "text-iron hover:bg-sandstone/50")}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <dl className="mt-4 divide-y divide-line border-y border-line">
        {specs.map((s) => (
          <div key={s.key} className="grid grid-cols-[minmax(0,10rem)_1fr] gap-4 py-3 text-sm print:break-inside-avoid print:py-2">
            <dt className="text-stone">{s.label}</dt>
            <dd className="text-charcoal">{units ? convertMeasurements(s.value, units) : s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
