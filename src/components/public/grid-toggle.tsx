"use client";

import { useSyncExternalStore } from "react";
import { LayoutGrid, Grid3x3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { GRID_KEY } from "@/lib/grid-density";

const EVENT = `${GRID_KEY}:change`;

type Density = "comfortable" | "compact";

const read = (): Density => (document.documentElement.dataset.grid === "compact" ? "compact" : "comfortable");

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

function choose(value: Density) {
  if (value === "compact") document.documentElement.dataset.grid = "compact";
  else delete document.documentElement.dataset.grid;
  try {
    if (value === "compact") localStorage.setItem(GRID_KEY, value);
    else localStorage.removeItem(GRID_KEY);
  } catch {
    // Not remembered, but applied for this visit.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Comfortable (large photos) or Compact (more pieces per row) catalogue grid. */
export function GridToggle() {
  const density = useSyncExternalStore(subscribe, read, () => "comfortable" as Density);
  const options: [Density, string, typeof LayoutGrid][] = [
    ["comfortable", "Comfortable view", LayoutGrid],
    ["compact", "Compact view", Grid3x3],
  ];
  return (
    <div role="group" aria-label="Grid size" className="inline-flex border border-line print:hidden">
      {options.map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          aria-pressed={density === value}
          aria-label={label}
          title={label}
          onClick={() => choose(value)}
          className={cn("grid h-9 w-9 place-items-center transition-colors", density === value ? "bg-iron text-soft-white" : "text-iron hover:bg-sandstone/50")}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}
