"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/*
 * Single-series charts only (one hue, no legend needed): the series colour is
 * categorical slot 1 of the validated default palette — #257de0 on light, #338ced on dark —
 * set through --chart-1 in globals.css. Every chart ships with a data-table view.
 */

const axis = { fontSize: 11, fill: "var(--admin-muted)" };
const fmtDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function ChartTooltip({ active, payload, label, unit }: { active?: boolean; payload?: { value: number }[]; label?: string; unit: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-admin-border bg-admin-panel px-3 py-2 text-xs shadow-md">
      <p className="text-admin-muted">{label ? fmtDay(label) : ""}</p>
      <p className="mt-0.5 font-medium text-admin-text tabular-nums">
        {payload[0]!.value.toLocaleString()} {unit}
      </p>
    </div>
  );
}

function TableView({ data, valueKey, unit }: { data: Record<string, string | number>[]; valueKey: string; unit: string }) {
  return (
    <details className="mt-2 text-xs">
      <summary className="cursor-pointer text-admin-muted">Show as table</summary>
      <table className="admin-table mt-2">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col" className="text-right">
              {unit}
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={String(d.date)}>
              <td>{fmtDay(String(d.date))}</td>
              <td className="text-right tabular-nums">{Number(d[valueKey]).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function DailyAreaChart({ data, valueKey, unit, label }: { data: Record<string, string | number>[]; valueKey: string; unit: string; label: string }) {
  return (
    <figure aria-label={label}>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--admin-border)" />
            <XAxis dataKey="date" tickFormatter={fmtDay} tick={axis} axisLine={false} tickLine={false} minTickGap={24} />
            <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ stroke: "var(--admin-muted)", strokeWidth: 1 }} />
            <Area type="monotone" dataKey={valueKey} stroke="var(--chart-1)" strokeWidth={2} fill="var(--chart-1)" fillOpacity={0.12} activeDot={{ r: 4, stroke: "var(--admin-panel)", strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <TableView data={data} valueKey={valueKey} unit={unit} />
    </figure>
  );
}

export function DailyBarChart({ data, valueKey, unit, label }: { data: Record<string, string | number>[]; valueKey: string; unit: string; label: string }) {
  return (
    <figure aria-label={label}>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke="var(--admin-border)" />
            <XAxis dataKey="date" tickFormatter={fmtDay} tick={axis} axisLine={false} tickLine={false} minTickGap={24} />
            <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ fill: "var(--admin-hover)" }} />
            <Bar dataKey={valueKey} fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <TableView data={data} valueKey={valueKey} unit={unit} />
    </figure>
  );
}
