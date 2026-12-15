import { describe, expect, it } from "vitest";
import { formatPrice, isMissingSalesSchema, schemaAvailability } from "@/lib/sales";
import { productSchema } from "@/lib/validation/admin";
import { productJsonLd } from "@/lib/seo/jsonld";
import { parseChatgptAnswer } from "@/lib/chatgpt-helper";
import type { ProductDetail } from "@/lib/types";

const base = { name: "Iron Ring", sku: "CV-RG-001", slug: "iron-ring" };

describe("sales details", () => {
  it("formats prices", () => {
    expect(formatPrice({ amount: 45, currency: "USD" })).toBe("US$45.00");
    expect(formatPrice({ amount: 1200.5, currency: "EUR" })).toBe("€1,200.50");
  });

  it("validates price, minimum order and lead time", () => {
    const ok = productSchema.parse({ ...base, price: "1,250.456", price_currency: "eur", min_order_qty: "10", lead_time: "2–3 weeks", availability: "in_stock", show_price: true });
    expect(ok).toMatchObject({ price: 1250.46, price_currency: "EUR", min_order_qty: 10, lead_time: "2–3 weeks", availability: "in_stock", show_price: true });
    const empty = productSchema.parse({ ...base, price: "", min_order_qty: "", lead_time: "" });
    expect(empty).toMatchObject({ price: null, min_order_qty: null, lead_time: null, availability: "made_to_order", price_currency: "USD", show_price: false });
    expect(productSchema.safeParse({ ...base, price: "-5" }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, min_order_qty: "2.5" }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, availability: "sold" }).success).toBe(false);
  });

  it("adds an offer to structured data only when the price is shown", () => {
    const product = { ...base, shortDescription: "", description: "", images: [], specs: [], category: null, sales: { availability: "in_stock", minOrderQty: 10, leadTime: null, price: { amount: 45, currency: "USD" } } } as unknown as ProductDetail;
    const ld = productJsonLd(product, "Craftvik") as Record<string, unknown>;
    expect(ld.offers).toMatchObject({ price: "45.00", priceCurrency: "USD", availability: "https://schema.org/InStock", eligibleQuantity: { minValue: 10 } });
    const hidden = productJsonLd({ ...product, sales: { ...product.sales, price: null } }, "Craftvik") as Record<string, unknown>;
    expect(hidden.offers).toBeUndefined();
    expect(schemaAvailability("made_to_order")).toBe("https://schema.org/MadeToOrder");
  });

  it("spots a database without the sales update", () => {
    expect(isMissingSalesSchema('relation "public.product_prices" does not exist')).toBe(true);
    expect(isMissingSalesSchema("Could not find the 'availability' column of 'products' in the schema cache")).toBe(true);
    expect(isMissingSalesSchema("duplicate key value")).toBe(false);
  });

  it("reads extra categories from ChatGPT", () => {
    const r = parseChatgptAnswer('```json\n{"craftvik_product":1,"name":"Axe Pendant","category":"Pendants & Amulets","also_categories":["Viking-Inspired Accessories",""],"customization_notes":"Chain length on request."}\n```');
    expect(r.ok && r.answer.also_categories).toEqual(["Viking-Inspired Accessories"]);
    expect(r.ok && r.answer.customization_notes).toBe("Chain length on request.");
  });
});
