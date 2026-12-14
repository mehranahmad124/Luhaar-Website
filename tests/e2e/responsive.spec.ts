import { expect, test } from "@playwright/test";

const WIDTHS = [360, 390, 768, 1024, 1440, 1920];
const PATHS = ["/", "/collections", "/contact", "/custom-forging", "/faq"];

test.describe("responsive layout", () => {
  test.skip(({ isMobile }) => !!isMobile, "widths are set explicitly; run once");
  for (const width of WIDTHS) {
    test(`no horizontal overflow and usable header at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of PATHS) {
        await page.goto(path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} overflows at ${width}px`).toBeLessThanOrEqual(1);
        const menuButton = page.getByRole("button", { name: "Open menu" });
        // The full menu shows from 1024px (laptops, tablets in landscape); below that the menu button is used.
        if (width < 1024) await expect(menuButton).toBeVisible();
        else await expect(page.getByRole("navigation", { name: /main/i })).toBeVisible();
      }
    });
  }

  test("product page image and inquiry action stay visible at 360px", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/collections");
    await page.locator('main a[href^="/products/"]').first().click();
    await expect(page.locator("main img").first()).toBeVisible();
    const tapTargets = await page.locator("main a, main button").evaluateAll((els) =>
      els.filter((e) => {
        const r = e.getBoundingClientRect();
        // Inline links inside running text are exempt (WCAG 2.5.8).
        return r.width > 0 && r.height > 0 && r.height < 24 && getComputedStyle(e).display !== "inline";
      }).map((e) => `${e.tagName} "${(e.textContent ?? "").trim().slice(0, 40)}" ${Math.round(e.getBoundingClientRect().height)}px`),
    );
    expect(tapTargets).toEqual([]);
  });
});
