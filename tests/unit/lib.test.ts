import { describe, expect, it } from "vitest";
import { catalogHref, collectionPager, parseCatalogQuery } from "@/lib/catalog";
import { csvCell, toCsv } from "@/lib/admin/csv";
import { renderMarkdown, sanitizePlainText } from "@/lib/markdown";
import { isSafeLink, normalisePath, pagePath, safeRedirectPath } from "@/lib/urls";
import { clampInt, normaliseWhatsApp, slugify, SLUG_PATTERN, stripMarkdown, timeZoneOffsetMinutes } from "@/lib/utils";
import { inquirySchema, matchesMagicBytes, safeFilename, validateAttachment } from "@/lib/validation/inquiry";
import { isReservedPageSlug, pageSchema, productSchema, redirectSchema } from "@/lib/validation/admin";
import { COMPARE_MAX, compareRows, compareUrl, INQUIRY_LIST_MAX, inquiryListCsv, inquiryListMessage, withItemQuantity, inquiryListShareUrl, inquiryListSummary, parseInquiryList, parseSharedPieces } from "@/lib/inquiry-list";
import { cleanDraft, differsFrom } from "@/lib/inquiry-draft";
import { convertMeasurements, defaultUnits, hasMeasurement } from "@/lib/units";
import { QUESTION_STARTERS, toggleQuestion } from "@/lib/inquiry-starters";
import { collectionDescription, fillDescription, productDescription, systemPageTitle } from "@/lib/seo/descriptions";
import { braceletSizeFor, nearestRingSize, RING_SIZES, sizeGuideFor, withSizeLine } from "@/lib/size-guide";
import { backgroundVideoSrc, parseVideo, videoUrlProblem } from "@/lib/video";
import { announcementBootScript, announcementId } from "@/lib/announcement";

describe("slugify", () => {
  it("creates URL-safe slugs", () => {
    expect(slugify("Hand-Forged Iron Bracelet")).toBe("hand-forged-iron-bracelet");
    expect(slugify("  Ring — Size 9 / Twisted  ")).toMatch(SLUG_PATTERN);
    expect(slugify("Crème Brûlée Knife")).toBe("creme-brulee-knife");
  });
});

describe("link safety", () => {
  it.each(["/about", "/collections/rings?x=1", "https://instagram.com/forgedlore", "mailto:someone@example.com", "tel:+92 300 1234567"])("accepts %s", (u) => {
    expect(isSafeLink(u)).toBe(true);
  });
  it.each(["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,hi", "//evil.example", "http://insecure.example", "", "/path with space"])("rejects %s", (u) => {
    expect(isSafeLink(u)).toBe(false);
  });
  it("only allows same-site redirects after login", () => {
    expect(safeRedirectPath("/admin/products")).toBe("/admin/products");
    expect(safeRedirectPath("//evil.example")).toBe("/admin");
    expect(safeRedirectPath("/\\evil.example")).toBe("/admin");
    expect(safeRedirectPath("https://evil.example")).toBe("/admin");
    expect(safeRedirectPath("/a\r\nSet-Cookie: x")).toBe("/admin");
  });
  it("normalises paths for redirect matching", () => {
    expect(normalisePath("/Old-Page/?utm=1#x")).toBe("/old-page");
    expect(normalisePath("old")).toBe("/old");
    expect(normalisePath("/")).toBe("/");
  });
  it("maps system pages to their fixed routes", () => {
    expect(pagePath({ slug: "about-us", system_key: "about" })).toBe("/about");
    expect(pagePath({ slug: "guides/ring-sizes", system_key: null })).toBe("/guides/ring-sizes");
  });
});

describe("catalogue query parsing", () => {
  it("sanitises parameters and filters", () => {
    const q = parseCatalogQuery({ q: " ring ", page: "999999", sort: "drop table", f_material: "iron", "f_BAD-key": "x", other: "y" }, "featured");
    expect(q).toEqual({ query: "ring", sort: "relevance", page: 500, filters: { material: "iron" } });
  });
  it("round-trips to a canonical URL", () => {
    const q = parseCatalogQuery({ sort: "newest", f_ring_size: "9" }, "featured");
    expect(catalogHref("/collections/rings", q)).toBe("/collections/rings?sort=newest&f_ring_size=9");
    expect(catalogHref("/collections", q, { page: 2, filters: {} })).toBe("/collections?sort=newest&page=2");
  });
  it("clamps integers", () => {
    expect(clampInt("abc", 1, 10, 3)).toBe(3);
    expect(clampInt("-5", 1, 10, 3)).toBe(1);
  });
});

describe("markdown sanitising", () => {
  it("removes scripts, event handlers and dangerous links", () => {
    const html = renderMarkdown('# Title\n\n<script>alert(1)</script>\n\nText <img src=x onerror="alert(1)"> and <a href="javascript:alert(1)">a</a>\n\n[x](javascript:alert(1)) **bold**');
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/<[^>]+\son\w+=/i); // no event-handler attributes on any element
    expect(html).not.toMatch(/<a[^>]*href="javascript:/i); // escaped text is fine; a real link is not
    expect(html).toContain("<a>x</a>");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).not.toContain("<h1"); // h1 is reserved for the page title
  });
  it("marks external links safely", () => {
    const html = renderMarkdown("[Instagram](https://instagram.com/x)");
    expect(html).toContain('rel="noopener noreferrer"');
  });
  it("strips markup from plain text", () => {
    expect(sanitizePlainText("<b>Hello</b>")).not.toContain("<b>");
  });
});

describe("inquiry validation", () => {
  const valid = { fullName: "Test Person", email: "TEST@Example.com", country: "Germany", inquiryType: "wholesale", message: "We would like a quote for 200 bracelets.", privacyConsent: true };
  it("accepts a complete inquiry and normalises email", () => {
    const r = inquirySchema.safeParse(valid);
    expect(r.success).toBe(true);
    expect(r.success && r.data.email).toBe("test@example.com");
  });
  it("requires consent, a message and a valid type", () => {
    expect(inquirySchema.safeParse({ ...valid, privacyConsent: false }).success).toBe(false);
    expect(inquirySchema.safeParse({ ...valid, message: "hi" }).success).toBe(false);
    expect(inquirySchema.safeParse({ ...valid, inquiryType: "order" }).success).toBe(false);
  });
  it("rejects a filled honeypot", () => {
    expect(inquirySchema.safeParse({ ...valid, website: "http://spam" }).success).toBe(false);
  });
  it("checks attachment magic bytes, type and size", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
    expect(matchesMagicBytes("image/png", png)).toBe(true);
    expect(matchesMagicBytes("image/png", pdf)).toBe(false);
    expect(validateAttachment({ type: "application/pdf", size: 1000, name: "a.pdf" }, pdf)).toBeNull();
    expect(validateAttachment({ type: "image/png", size: 1000, name: "fake.png" }, pdf)).toMatch(/valid file/);
    expect(validateAttachment({ type: "application/x-msdownload", size: 1000, name: "a.exe" }, pdf)).toMatch(/JPG, PNG/);
    expect(validateAttachment({ type: "application/pdf", size: 5 * 1024 * 1024, name: "a.pdf" }, pdf)).toMatch(/4 MB/);
  });
  it("produces safe storage filenames", () => {
    expect(safeFilename("../../etc/passwd")).toBe("passwd");
    expect(safeFilename("my photo (1).jpg")).toBe("my_photo_1_.jpg");
  });
});

describe("admin validation", () => {
  const product = { name: "Iron Ring", sku: "FL-RG-001", slug: "iron-ring" };
  it("validates product references and slugs", () => {
    expect(productSchema.safeParse(product).success).toBe(true);
    expect(productSchema.safeParse({ ...product, sku: "bad sku!" }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, slug: "Bad Slug" }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, canonical_url: "javascript:x" }).success).toBe(false);
  });
  it("rejects negative or non-numeric measurements", () => {
    const def = "7f0c6f5e-8a51-4a5e-9a49-3a5d8d0e7c11";
    expect(productSchema.safeParse({ ...product, specs: [{ definition_id: def, value_number: "-3", unit: "cm" }] }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, specs: [{ definition_id: def, value_number: "12.5", unit: "cm" }] }).success).toBe(true);
  });
  it("blocks reserved page addresses", () => {
    expect(isReservedPageSlug("admin")).toBe(true);
    expect(isReservedPageSlug("products/x")).toBe(true);
    expect(isReservedPageSlug("shipping-information")).toBe(false);
    expect(pageSchema.safeParse({ title: "Guide", slug: "guides/ring-sizes" }).success).toBe(true);
  });
  it("blocks redirects of admin/api paths and unsafe destinations", () => {
    expect(redirectSchema.safeParse({ source_path: "/admin", destination_path: "/", status_code: 301 }).success).toBe(false);
    expect(redirectSchema.safeParse({ source_path: "/old", destination_path: "//evil.example", status_code: 301 }).success).toBe(false);
    expect(redirectSchema.safeParse({ source_path: "/old", destination_path: "/new", status_code: 301 }).success).toBe(true);
  });
});

describe("CSV export", () => {
  it("neutralises spreadsheet formulas and escapes quotes", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvCell("+123")).toBe("'+123");
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(toCsv(["a"], [["x"]])).toBe("﻿a\r\nx\r\n");
  });
});

describe("WhatsApp numbers", () => {
  it("normalises to digits", () => {
    expect(normaliseWhatsApp("+92 (300) 123-4567")).toBe("923001234567");
    expect(normaliseWhatsApp("")).toBeNull();
  });
});

describe("inquiry list", () => {
  const item = (n: number) => ({ slug: `piece-${n}`, name: `Hand-Forged Piece Number ${n}`, sku: `CV-${String(n).padStart(3, "0")}` });

  it("ignores malformed or duplicate stored entries", () => {
    expect(parseInquiryList(null)).toEqual([]);
    expect(parseInquiryList("not json")).toEqual([]);
    expect(parseInquiryList('{"slug":"a"}')).toEqual([]);
    expect(parseInquiryList(JSON.stringify([item(1), { slug: 2 }, item(1), item(2)]))).toEqual([item(1), item(2)]);
    expect(parseInquiryList(JSON.stringify(Array.from({ length: 40 }, (_, i) => item(i))))).toHaveLength(INQUIRY_LIST_MAX);
  });

  it("fits the product name and reference fields of the inquiry form", () => {
    const one = inquiryListSummary([item(1)]);
    expect(one).toEqual({ productName: "Hand-Forged Piece Number 1", productReference: "CV-001" });
    const many = inquiryListSummary(Array.from({ length: 20 }, (_, i) => item(i + 1)));
    expect(many.productName.length).toBeLessThanOrEqual(160);
    expect(many.productReference.length).toBeLessThanOrEqual(60);
    expect(many.productReference).toMatch(/^CV-001, CV-002, .* \+\d+ more$/);
    const long = inquiryListSummary([{ slug: "x", name: "N".repeat(300), sku: "S".repeat(100) }, item(2)]);
    expect(long.productName.length).toBeLessThanOrEqual(160);
    expect(long.productName).toMatch(/… \+1 more$/);
    expect(long.productReference.length).toBeLessThanOrEqual(60);
  });

  it("lists every piece with its link in the message and passes inquiry validation", () => {
    const items = [item(1), item(2)];
    const message = inquiryListMessage(items, "https://www.craftvik.com");
    expect(message).toContain("1. Hand-Forged Piece Number 1 (Ref. CV-001)");
    expect(message).toContain("https://www.craftvik.com/products/piece-2");
    const parsed = inquirySchema.safeParse({ fullName: "Test Buyer", email: "buyer@example.com", country: "Germany", inquiryType: "wholesale", message, privacyConsent: true, ...inquiryListSummary(items) });
    expect(parsed.success).toBe(true);
  });
});

describe("shared inquiry list links", () => {
  it("round-trips the pieces through the link", () => {
    const url = inquiryListShareUrl([{ slug: "celtic-ring", name: "Ring", sku: "R1" }, { slug: "iron-cuff", name: "Cuff", sku: "C1" }], "https://www.craftvik.com");
    expect(url).toBe("https://www.craftvik.com/inquiry-list?pieces=celtic-ring,iron-cuff");
    expect(parseSharedPieces(new URL(url).searchParams.get("pieces") ?? undefined)).toEqual(["celtic-ring", "iron-cuff"]);
  });

  it("keeps only well-formed slugs, once each, up to the list limit", () => {
    expect(parseSharedPieces(undefined)).toEqual([]);
    expect(parseSharedPieces("a-ring, A-RING,,../admin,<script>,x y,ok-2")).toEqual(["a-ring", "ok-2"]);
    expect(parseSharedPieces(Array.from({ length: 60 }, (_, i) => `p-${i}`).join(","))).toHaveLength(INQUIRY_LIST_MAX);
    expect(parseSharedPieces(`${"a".repeat(121)},b`)).toEqual(["b"]);
  });
});

describe("comparison", () => {
  const spec = (key: string, value: string) => ({ key, label: key[0]!.toUpperCase() + key.slice(1), value });

  it("merges every specification in first-seen order and marks rows that agree", () => {
    const rows = compareRows([
      { specs: [spec("material", "Iron"), spec("finish", "Waxed")] },
      { specs: [spec("material", "iron "), spec("length", "30 cm")] },
    ]);
    expect(rows.map((r) => r.key)).toEqual(["material", "finish", "length"]);
    expect(rows[0]).toMatchObject({ values: ["Iron", "iron"], same: true });
    expect(rows[1]).toMatchObject({ values: ["Waxed", ""], same: false });
  });

  it("links at most the comparison limit", () => {
    expect(compareUrl(["a", "b"])).toBe("/compare?pieces=a,b");
    expect(compareUrl(["a", "b", "c", "d", "e", "f"]).split(",")).toHaveLength(COMPARE_MAX);
  });
});

describe("inquiry drafts", () => {
  it("keeps only known text fields, never consent or the honeypot", () => {
    expect(cleanDraft({ fullName: "Ana", email: " ", privacyConsent: true, website: "spam", message: 5, quantity: "50" })).toEqual({ fullName: "Ana", quantity: "50" });
  });

  it("only counts as a draft when the visitor changed what the page pre-filled", () => {
    const defaults = { inquiryType: "product" as const, productName: "Iron Ring", productReference: "R1", message: "" };
    expect(differsFrom({ inquiryType: "product", productName: "Iron Ring", productReference: "R1" }, defaults)).toBe(false);
    expect(differsFrom({ inquiryType: "product", productName: "Iron Ring", productReference: "R1", fullName: "Ana" }, defaults)).toBe(true);
  });
});

describe("measurement units", () => {
  it("converts metric sizes and weights to imperial", () => {
    expect(convertMeasurements("45 cm", "imperial")).toBe("17.7 in");
    expect(convertMeasurements("30 × 20 cm", "imperial")).toBe("11.8 × 7.9 in");
    expect(convertMeasurements("12mm bar", "imperial")).toBe("0.47 in bar");
    expect(convertMeasurements("1.2 kg", "imperial")).toBe("2.6 lb");
    expect(convertMeasurements("250 g", "imperial")).toBe("8.8 oz");
    expect(convertMeasurements("900 g", "imperial")).toBe("2 lb");
  });
  it("converts imperial values to metric", () => {
    expect(convertMeasurements('18"', "metric")).toBe("45.7 cm");
    expect(convertMeasurements("10 x 4 inches", "metric")).toBe("25.4 × 10.2 cm");
    expect(convertMeasurements("3 lb", "metric")).toBe("1.4 kg");
  });
  it("leaves text and values already in the chosen system alone", () => {
    expect(convertMeasurements("45 cm", "metric")).toBe("45 cm");
    expect(convertMeasurements("Hand-forged mild steel", "imperial")).toBe("Hand-forged mild steel");
    expect(convertMeasurements("Ready in 10 mins", "imperial")).toBe("Ready in 10 mins");
    expect(hasMeasurement("Black wax finish")).toBe(false);
    expect(hasMeasurement("Height 40 cm")).toBe(true);
  });
});

describe("collection pager", () => {
  const items = [{ id: "a" }, { id: "b" }, { id: "c" }];
  it("gives the pieces either side and the position", () => {
    expect(collectionPager(items, "b")).toEqual({ previous: { id: "a" }, next: { id: "c" }, position: 2, total: 3 });
    expect(collectionPager(items, "a")).toMatchObject({ previous: null, next: { id: "b" }, position: 1 });
    expect(collectionPager(items, "c")).toMatchObject({ previous: { id: "b" }, next: null, position: 3 });
  });
  it("is empty for a lone piece or one not in the list", () => {
    expect(collectionPager([{ id: "a" }], "a")).toBeNull();
    expect(collectionPager(items, "z")).toBeNull();
  });
});

describe("time zone offsets", () => {
  it("knows fixed and daylight-saving zones", () => {
    expect(timeZoneOffsetMinutes("Asia/Karachi", new Date("2026-07-01T12:00:00Z"))).toBe(300);
    expect(timeZoneOffsetMinutes("Asia/Kolkata", new Date("2026-01-01T00:00:00Z"))).toBe(330);
    expect(timeZoneOffsetMinutes("America/New_York", new Date("2026-01-15T12:00:00Z"))).toBe(-300);
    expect(timeZoneOffsetMinutes("America/New_York", new Date("2026-07-15T12:00:00Z"))).toBe(-240);
    expect(timeZoneOffsetMinutes("UTC", new Date("2026-03-01T23:59:30Z"))).toBe(0);
  });
  it("returns null for an unknown zone", () => {
    expect(timeZoneOffsetMinutes("Not/AZone")).toBeNull();
  });
});

describe("inquiry question starters", () => {
  const q = "Is it possible to order a sample?";
  it("adds a question on its own line", () => {
    expect(toggleQuestion("", q)).toBe(q);
    expect(toggleQuestion("Hello,\n\n", q)).toBe(`Hello,\n${q}`);
  });
  it("takes it out again and tidies the gap", () => {
    expect(toggleQuestion(`Hello,\n${q}`, q)).toBe("Hello,");
    expect(toggleQuestion(`Hello,\n${q}\nThanks`, q)).toBe("Hello,\n\nThanks");
    expect(toggleQuestion(q, q)).toBe("");
  });
  it("has distinct starters", () => {
    expect(new Set(QUESTION_STARTERS.map((s) => s.text)).size).toBe(QUESTION_STARTERS.length);
  });
});

describe("default measurement units", () => {
  it("uses inches only for US, Liberian and Myanmar time zones", () => {
    expect(defaultUnits("America/New_York")).toBe("imperial");
    expect(defaultUnits("America/Indiana/Indianapolis")).toBe("imperial");
    expect(defaultUnits("Pacific/Honolulu")).toBe("imperial");
    expect(defaultUnits("Asia/Karachi")).toBe("metric");
    expect(defaultUnits("America/Toronto")).toBe("metric");
    expect(defaultUnits("Europe/London")).toBe("metric");
    expect(defaultUnits(undefined)).toBe("metric");
  });
});

describe("SEO descriptions and titles", () => {
  it("tops up a short description with whole sentences up to 160 characters", () => {
    const d = productDescription({ shortDescription: "A sturdy fixed-blade knife", description: "", sku: "KN-01" }, "Sialkot, Pakistan");
    expect(d).toBe("A sturdy fixed-blade knife. Hand-forged in Sialkot, Pakistan. Ref. KN-01. Ask us about wholesale orders, custom sizes and shipping.");
    expect(d.length).toBeLessThanOrEqual(160);
  });
  it("adds nothing that would run past the limit", () => {
    const long = "x".repeat(150);
    expect(fillDescription(long, ["Too long to fit here."])).toBe(`${long}.`);
  });
  it("uses the first paragraph when there is no short description", () => {
    expect(productDescription({ shortDescription: "", description: "First part.\n\nSecond part.", sku: "A" }, "")).toMatch(/^First part\. Ref\. A\./);
  });
  it("describes collections", () => {
    expect(collectionDescription({ name: "Rings", description: "Iron rings formed and finished by hand." }, "Craftvik", "Sialkot, Pakistan")).toBe(
      "Iron rings formed and finished by hand. Browse Craftvik's rings, made by hand in Sialkot, Pakistan. Wholesale, custom and international orders welcome.",
    );
  });
  it("gives main pages descriptive titles", () => {
    expect(systemPageTitle("about", "About Us", "Sialkot, Pakistan")).toBe("About Us — Hand-Forged Iron Makers in Sialkot");
    expect(systemPageTitle("contact", "Contact Us", "")).toBe("Contact Us — Wholesale & Custom Inquiries");
    expect(systemPageTitle("privacy_policy", "Privacy Policy", "Sialkot")).toBe("Privacy Policy");
  });
});

describe("stripMarkdown", () => {
  it("keeps hyphens and underscores inside words", () => {
    expect(stripMarkdown("A fixed-blade, hand-forged knife")).toBe("A fixed-blade, hand-forged knife");
    expect(stripMarkdown("file_name stays")).toBe("file_name stays");
  });
  it("removes markdown syntax", () => {
    expect(stripMarkdown("## Heading\n\n- **Bold** and *italic* and _under_\n- [a link](https://x.y) ![img](a.png)\n> quote\n\n---\n`code`")).toBe(
      "Heading Bold and italic and under a link quote code",
    );
  });
});

describe("size guide", () => {
  it("picks the guide from the collection or name", () => {
    expect(sizeGuideFor(["rings"], "Rustic Forged Band")).toBe("ring");
    expect(sizeGuideFor(["bracelets"], "Hammered Iron Cuff")).toBe("bracelet");
    expect(sizeGuideFor(["hand-forged-knives"], "Hunting Knife")).toBeNull();
    expect(sizeGuideFor(["pendants-and-amulets"], "Forged Sphere Pendant")).toBeNull();
    expect(sizeGuideFor(["brooches-and-fibulae"], "Spiral Shawl Pin")).toBeNull();
  });
  it("converts ring sizes", () => {
    const us8 = RING_SIZES.find((s) => s.us === "8")!;
    expect(us8).toMatchObject({ uk: "P½", eu: 57, diameter: 18.1 });
  });
  it("finds the nearest ring size from a diameter or circumference", () => {
    expect(nearestRingSize(18.1)?.us).toBe("8");
    expect(nearestRingSize(57)?.us).toBe("8");
    expect(nearestRingSize(5)).toBeNull();
    expect(nearestRingSize(Number.NaN)).toBeNull();
  });
  it("finds bracelet sizes from a wrist measurement", () => {
    expect(braceletSizeFor(17)?.label).toBe("M");
    expect(braceletSizeFor(16.45)?.label).toBe("S");
    expect(braceletSizeFor(25)).toBeNull();
  });
  it("replaces an earlier size line in the message", () => {
    const once = withSizeLine("Hello", "Ring size: US 7.");
    expect(withSizeLine(once, "Ring size: US 8.")).toBe("Hello\nRing size: US 8.");
    expect(withSizeLine("", "Bracelet size: M.")).toBe("Bracelet size: M.");
  });
});

describe("inquiry list spreadsheet", () => {
  it("writes quoted rows and neutralises formulas", () => {
    const csv = inquiryListCsv([{ slug: "a-ring", name: 'Ring, "wide"', sku: "=HACK()" }], "https://x.y");
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"1","Ring, ""wide""","\'=HACK()","","","https://x.y/products/a-ring"');
  });
});

describe("ring size chart order", () => {
  it("lists sizes from smallest to largest", () => {
    const d = RING_SIZES.map((s) => s.diameter);
    expect([...d].sort((a, b) => a - b)).toEqual(d);
    expect(RING_SIZES.map((s) => s.us).slice(0, 3)).toEqual(["4", "4.5", "5"]);
  });
});

describe("video links", () => {
  const kind = (url: string) => parseVideo(url)?.provider ?? null;
  it("recognises YouTube links and Shorts", () => {
    const v = parseVideo("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s");
    expect(v).toMatchObject({ kind: "embed", provider: "youtube", poster: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg", vertical: false });
    expect(v?.kind === "embed" && v.embedUrl).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ?");
    expect(v?.kind === "embed" && v.embedUrl).toContain("start=90");
    expect(kind("https://youtu.be/dQw4w9WgXcQ")).toBe("youtube");
    expect(parseVideo("https://youtube.com/shorts/dQw4w9WgXcQ")?.vertical).toBe(true);
    expect(kind("https://www.youtube.com/watch?v=short")).toBeNull();
  });
  it("recognises Vimeo, including unlisted links", () => {
    const v = parseVideo("https://vimeo.com/123456789/abcdef1234");
    expect(v?.kind === "embed" && v.embedUrl).toBe("https://player.vimeo.com/video/123456789?autoplay=1&dnt=1&h=abcdef1234");
  });
  it("recognises social media videos", () => {
    expect(kind("https://www.facebook.com/craftvik/videos/1234567890/")).toBe("facebook");
    expect(kind("https://fb.watch/abcDEF123/")).toBe("facebook");
    expect(parseVideo("https://www.facebook.com/reel/1234567890")?.vertical).toBe(true);
    expect(kind("https://www.facebook.com/craftvik")).toBeNull();
    const ig = parseVideo("https://www.instagram.com/reel/C1a2b3c4d5/?igsh=xyz");
    expect(ig?.kind === "embed" && ig.embedUrl).toBe("https://www.instagram.com/reel/C1a2b3c4d5/embed/");
    const tt = parseVideo("https://www.tiktok.com/@craftvik/video/7301234567890123456?lang=en");
    expect(tt?.kind === "embed" && tt.embedUrl).toBe("https://www.tiktok.com/embed/v2/7301234567890123456");
  });
  it("recognises Dailymotion and Google Drive", () => {
    expect(kind("https://www.dailymotion.com/video/x8abc12")).toBe("dailymotion");
    const d = parseVideo("https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view?usp=sharing");
    expect(d?.kind === "embed" && d.embedUrl).toBe("https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/preview");
  });
  it("plays Cloudinary videos and direct files in the browser", () => {
    const c = parseVideo("https://res.cloudinary.com/demo/video/upload/v1/forge.mov");
    expect(c).toMatchObject({ kind: "file", provider: "cloudinary", src: "https://res.cloudinary.com/demo/video/upload/f_auto,q_auto,c_limit,w_1920/v1/forge.mov", poster: "https://res.cloudinary.com/demo/video/upload/so_0,f_jpg,q_auto,c_limit,w_1600/v1/forge.jpg" });
    expect(backgroundVideoSrc(c!)).toBe("https://res.cloudinary.com/demo/video/upload/f_auto,q_auto:low,ac_none,c_limit,w_1600/v1/forge.mov");
    const f = parseVideo("https://cdn.example.com/films/forge.mp4");
    expect(f).toMatchObject({ kind: "file", provider: "file", src: "https://cdn.example.com/films/forge.mp4" });
    expect(backgroundVideoSrc(parseVideo("https://youtu.be/dQw4w9WgXcQ")!)).toBeNull();
  });
  it("explains links it cannot use", () => {
    expect(videoUrlProblem("")).toBeNull();
    expect(videoUrlProblem("https://youtu.be/dQw4w9WgXcQ")).toBeNull();
    expect(videoUrlProblem("http://example.com/a.mp4")).toMatch(/https/);
    expect(videoUrlProblem("https://vm.tiktok.com/ZMabc/")).toMatch(/full address/);
    expect(videoUrlProblem("https://x.com/a/status/1")).toMatch(/cannot be embedded/);
    expect(videoUrlProblem("https://example.com/page")).toMatch(/YouTube/);
    expect(parseVideo("javascript:alert(1)")).toBeNull();
  });
});

describe("announcement bar", () => {
  it("gives a new id when the message or link changes", () => {
    const a = announcementId("Wholesale orders open", "/contact");
    expect(announcementId("Wholesale orders open", "/contact")).toBe(a);
    expect(announcementId("Wholesale orders open!", "/contact")).not.toBe(a);
    expect(announcementId("Wholesale orders open", "/about")).not.toBe(a);
  });
  it("boot script only reads storage and sets an attribute", () => {
    const s = announcementBootScript("abc");
    expect(s).toContain('localStorage.getItem("craftvik.announcement.v1")==="abc"');
    expect(s).toContain("data-announcement-closed");
  });
});

describe("inquiry list quantities", () => {
  const items = [
    { slug: "a", name: "Iron Ring", sku: "RG-1", qty: " 50  pieces " },
    { slug: "b", name: "Cuff", sku: "BR.2" },
  ];
  it("puts quantities in the message and spreadsheet", () => {
    const m = inquiryListMessage(items, "https://x.y");
    expect(m).toContain("1. Iron Ring (Ref. RG-1) — quantity: 50 pieces\n");
    expect(m).toContain("2. Cuff (Ref. BR.2) — quantity: \n");
    expect(inquiryListCsv(items, "https://x.y")).toContain('"1","Iron Ring","RG-1","50 pieces"');
  });
  it("updates one piece's line and leaves the rest of the message alone", () => {
    const m = `Hello\n${inquiryListMessage(items, "https://x.y")}Thanks`;
    const next = withItemQuantity(m, "BR.2", "100+");
    expect(next).toContain("(Ref. BR.2) — quantity: 100+\n");
    expect(next).toContain("(Ref. RG-1) — quantity: 50 pieces\n");
    expect(next.startsWith("Hello\n") && next.endsWith("Thanks")).toBe(true);
    expect(withItemQuantity(next, "BR.2", "")).toContain("(Ref. BR.2) — quantity:\n");
    // A reference that looks like a pattern only matches itself.
    expect(withItemQuantity(m, "BR-2", "9")).toBe(m);
    expect(withItemQuantity("no list here", "RG-1", "5")).toBe("no list here");
  });
});
