import { expect, test } from "@playwright/test";

const PAGES = ["/", "/about", "/collections", "/craftsmanship", "/custom-forging", "/faq", "/contact", "/search?q=ring", "/privacy-policy"];

test.describe("public pages", () => {
  for (const path of PAGES) {
    test(`${path} renders with one h1, a title and no horizontal overflow`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(await page.title()).not.toBe("");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
    });
  }

  test("no e-commerce vocabulary or prices appear", async ({ page }) => {
    for (const path of ["/", "/collections"]) {
      await page.goto(path);
      const text = (await page.locator("main").innerText()).toLowerCase();
      for (const word of ["add to cart", "checkout", "buy now", "basket", "price"]) expect(text).not.toContain(word);
      expect(text).not.toMatch(/[$€£]\s?\d/);
    }
  });

  test("placeholder content is clearly labelled", async ({ page }) => {
    await page.goto("/collections");
    await expect(page.getByText(/placeholder/i).first()).toBeVisible();
  });

  test("unknown pages return the custom 404", async ({ page }) => {
    const res = await page.goto("/this-page-does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /could not be found/i })).toBeVisible();
  });

  test("product page links to an inquiry, not a purchase", async ({ page }) => {
    await page.goto("/collections");
    await page.locator('main a[href^="/products/"]').first().click();
    await expect(page).toHaveURL(/\/products\//);
    await expect(page.getByRole("link", { name: /inquir/i }).first()).toBeVisible();
  });

  test("robots and sitemap are served; placeholder preview is never indexed", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    // In placeholder-preview mode the whole site is blocked; with a database, /admin, /api and /search are.
    expect(robots).toMatch(/Disallow: \/(\s|$)/);
    expect((await request.get("/sitemap.xml")).status()).toBe(200);
  });

  test("security headers are set", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'self'");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBeTruthy();
  });
});

test.describe("contact form", () => {
  test("shows accessible validation errors", async ({ page }) => {
    await page.goto("/contact");
    await page.getByRole("button", { name: /send inquiry/i }).click();
    await expect(page.getByText("Please enter your full name")).toBeVisible();
    await expect(page.getByText("Please enter a valid email address")).toBeVisible();
    await expect(page.getByLabel(/full name/i)).toHaveAttribute("aria-invalid", "true");
  });

  test("reports honestly when the database is not connected (no false success)", async ({ page }) => {
    await page.goto("/contact");
    await page.getByLabel(/full name/i).fill("E2E Test Person");
    await page.getByLabel(/^email/i).fill("e2e-test@example.invalid");
    await page.getByLabel(/country/i).fill("Testland");
    await page.getByLabel(/inquiry type/i).selectOption("general");
    await page.getByLabel(/message/i).fill("Automated test message — please ignore.");
    await page.getByLabel(/privacy/i).check();
    // Wait past the anti-bot minimum fill time.
    await page.waitForTimeout(3500);
    await page.getByRole("button", { name: /send inquiry/i }).click();
    await expect(page.locator("form [role=alert]")).toContainText(/not connected|email us directly/i);
    await expect(page.getByText(/thank you/i)).toHaveCount(0);
  });
});

test.describe("navigation", () => {
  test("mobile menu opens, traps nothing and closes with Escape", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile only");
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const dialog = page.getByRole("dialog", { name: "Site menu" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("skip link is the first focusable element", async ({ page, isMobile }) => {
    test.skip(!!isMobile, "keyboard test on desktop");
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  });
});

test.describe("admin without a database", () => {
  test("admin routes explain that setup is required and are not indexed", async ({ page }) => {
    const res = await page.goto("/admin");
    expect(res?.headers()["x-robots-tag"] ?? "").toContain("noindex");
    await expect(page).toHaveURL(/setup-required/);
  });
});
