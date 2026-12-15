"use client";

import { useSyncExternalStore } from "react";
import { timeZoneOffsetMinutes } from "@/lib/utils";

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(timer);
}
// The minute, so the clock re-renders only when the time shown changes.
const minuteNow = () => Math.floor(Date.now() / 60_000);

function describeDifference(minutes: number): string {
  if (minutes === 0) return "Same time as you";
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const amount = [h && `${h} ${h === 1 ? "hour" : "hours"}`, m && `${m} min`].filter(Boolean).join(" ");
  return `${amount} ${minutes > 0 ? "ahead of" : "behind"} you`;
}

/** The workshop's current local time and how far that is from the visitor's; shown only in the browser. */
export function WorkshopClock({ timeZone }: { timeZone: string }) {
  const minute = useSyncExternalStore(subscribe, minuteNow, () => null);
  if (minute === null) return null;
  const now = new Date(minute * 60_000);
  const workshop = timeZoneOffsetMinutes(timeZone, now);
  if (workshop === null) return null;
  const visitor = -now.getTimezoneOffset();
  const time = new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(now);

  return (
    <p data-clock>
      <span className="tabular-nums">{time}</span>
      <span className="block text-sm text-stone">{describeDifference(workshop - visitor)}</span>
    </p>
  );
}
