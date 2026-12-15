import { AVAILABILITY, formatPrice, type SalesDetails } from "@/lib/sales";
import { cn } from "@/lib/utils";

/** Price (or "Price on request"), availability, minimum order and lead time for a product page. */
export function SalesSummary({ sales }: { sales: SalesDetails }) {
  const facts = [
    { label: "Availability", value: AVAILABILITY[sales.availability] },
    sales.minOrderQty ? { label: "Minimum order", value: `${sales.minOrderQty.toLocaleString("en-GB")} ${sales.minOrderQty === 1 ? "piece" : "pieces"}` } : null,
    sales.leadTime ? { label: "Lead time", value: sales.leadTime } : null,
  ].filter((f): f is { label: string; value: string } => Boolean(f));

  return (
    <div className="mt-6 border-y border-line py-4 print:mt-4">
      <p className="flex flex-wrap items-baseline gap-x-2">
        {sales.price ? (
          <>
            <span className="font-serif text-[1.6rem] leading-none text-charcoal">{formatPrice(sales.price)}</span>
            <span className="text-sm text-stone">per piece · wholesale prices on request</span>
          </>
        ) : (
          <>
            <span className="font-serif text-[1.35rem] leading-none text-charcoal">Price on request</span>
            <span className="text-sm text-stone">· ask for retail and wholesale prices</span>
          </>
        )}
      </p>
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {facts.map((f) => (
          <div key={f.label} className="flex gap-1.5">
            <dt className="text-stone">{f.label}:</dt>
            <dd className={cn("font-medium", f.label === "Availability" && sales.availability === "out_of_stock" ? "text-stone" : "text-charcoal")}>{f.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
