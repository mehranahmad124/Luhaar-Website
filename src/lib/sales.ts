/** Sales details shown with a product: availability, minimum order, lead time and an optional price. */

export const AVAILABILITY = {
  in_stock: "In stock",
  made_to_order: "Made to order",
  out_of_stock: "Currently unavailable",
} as const;
export type Availability = keyof typeof AVAILABILITY;
export const AVAILABILITY_KEYS = Object.keys(AVAILABILITY) as Availability[];

/** Currencies offered in the editor (any 3-letter ISO code is accepted by the database). */
export const CURRENCIES = ["USD", "EUR", "GBP", "AUD", "CAD", "AED", "SAR", "PKR"] as const;

export interface ProductPrice {
  amount: number;
  currency: string;
}

export interface SalesDetails {
  availability: Availability;
  minOrderQty: number | null;
  leadTime: string | null;
  /** Only present when the price is shown on the website. */
  price: ProductPrice | null;
}

export const DEFAULT_SALES: SalesDetails = { availability: "made_to_order", minOrderQty: null, leadTime: null, price: null };

/** "US$45.00", "€120.00", "Rs 4,500.00" — formatted for an international audience. */
export function formatPrice(price: ProductPrice, locale = "en-GB"): string {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: price.currency, currencyDisplay: "symbol" }).format(price.amount);
  } catch {
    return `${price.currency} ${price.amount.toFixed(2)}`;
  }
}

/** schema.org availability URL for structured data. */
export function schemaAvailability(a: Availability): string {
  return a === "in_stock" ? "https://schema.org/InStock" : a === "out_of_stock" ? "https://schema.org/OutOfStock" : "https://schema.org/MadeToOrder";
}

/** True when a database error means the sales-details update (migration 20261217000100) has not been run yet. */
export function isMissingSalesSchema(message: string | undefined): boolean {
  return Boolean(message && /product_prices|availability|min_order_qty|lead_time/.test(message) && /does not exist|schema cache|Could not find/i.test(message));
}

export const SALES_MIGRATION_NEEDED =
  "Price and sales details need a one-time database update. Run the file supabase/migrations/20261217000100_product_sales_details.sql in the Supabase SQL editor, then save again.";
