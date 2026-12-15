import { describe, expect, it } from "vitest";
import { categoryCode, nextSku, uniqueSlug } from "@/lib/product-codes";

describe("product codes", () => {
  it("maps categories to short codes", () => {
    expect(categoryCode("Bracelets")).toBe("BR");
    expect(categoryCode("Hand-Forged Knives")).toBe("KN");
    expect(categoryCode("Pendants & Amulets")).toBe("PD");
    expect(categoryCode("Brooches & Fibulae")).toBe("BF");
    expect(categoryCode("Rings")).toBe("RG");
    expect(categoryCode("Belt Buckles")).toBe("BE");
    expect(categoryCode("")).toBe("PR");
    expect(categoryCode(null)).toBe("PR");
  });

  it("gives the next free reference", () => {
    expect(nextSku("BR", [])).toBe("CV-BR-001");
    expect(nextSku("BR", ["CV-BR-014", "cv-br-003", "CV-BR-014-COPY-ab12", "CV-PD-099"])).toBe("CV-BR-015");
  });

  it("keeps URLs unique", () => {
    expect(uniqueSlug("Celtic Pendant", [])).toBe("celtic-pendant");
    expect(uniqueSlug("Celtic Pendant", ["celtic-pendant", "celtic-pendant-2"])).toBe("celtic-pendant-3");
    expect(uniqueSlug("", [])).toBe("product");
  });
});
