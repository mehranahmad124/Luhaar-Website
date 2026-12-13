/** Ranked breakdown as an accessible table with thin inline bars (one hue, labels in text ink). */
export function RankedList({ title, rows, unit, empty = "No data for this period." }: { title: string; rows: { name: string; count: number; href?: string }[]; unit: string; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-admin-muted">{empty}</p>
      ) : (
        <table className="w-full text-sm">
          <caption className="sr-only">
            {title} ({unit})
          </caption>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="align-middle">
                <th scope="row" className="w-1/2 max-w-0 truncate py-1.5 pr-3 text-left font-normal">
                  {r.href ? (
                    <a href={r.href} className="hover:underline">
                      {r.name}
                    </a>
                  ) : (
                    r.name
                  )}
                </th>
                <td className="py-1.5">
                  <div className="h-2 rounded-r-[4px] bg-[var(--chart-1)]" style={{ width: `${Math.max(2, (r.count / max) * 100)}%` }} aria-hidden />
                </td>
                <td className="w-16 py-1.5 pl-3 text-right text-admin-muted tabular-nums">{r.count.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
