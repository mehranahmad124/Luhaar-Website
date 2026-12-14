import { expect, test } from "@playwright/test";

test.describe("inquiry list", () => {
  test("pieces saved from cards and product pages fill one inquiry", async ({ page }) => {
    await page.goto("/collections");
    const toggles = page.getByRole("button", { name: /^Add .* to inquiry list$/ });
    await toggles.nth(0).click();
    await toggles.nth(0).click(); // the first button is now "Remove …", so this adds the next piece
    await expect(page.getByRole("link", { name: "Inquiry list, 2 items" })).toBeVisible();

    // Survives a reload (stored in the browser).
    await page.reload();
    await expect(page.getByRole("link", { name: "Inquiry list, 2 items" })).toBeVisible();

    await page.getByRole("link", { name: "Inquiry list, 2 items" }).click();
    await expect(page).toHaveURL(/\/inquiry-list$/);
    await expect(page.getByRole("heading", { name: "2 pieces" })).toBeVisible();
    const message = page.getByLabel(/^Message/);
    await expect(message).toHaveValue(/1\. .*\(Ref\. .*\)[\s\S]*2\. /);

    await page.getByRole("button", { name: /^Remove .* from inquiry list$/ }).first().click();
    await expect(page.getByRole("heading", { name: "1 piece" })).toBeVisible();
    // What the visitor may already have typed is kept.
    await expect(message).toHaveValue(/2\. /);

    await page.getByRole("button", { name: "Clear list" }).click();
    await expect(page.getByRole("heading", { name: "Your inquiry list is empty" })).toBeVisible();
  });

  test("product page adds and removes the piece", async ({ page }) => {
    await page.goto("/collections");
    await page.locator('main a[href^="/products/"]').first().click();
    const add = page.getByRole("button", { name: "Add to inquiry list" });
    await add.click();
    await expect(page.getByRole("button", { name: "In inquiry list" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("link", { name: "View list (1)" })).toBeVisible();
    await page.getByRole("button", { name: "In inquiry list" }).click();
    await expect(add).toHaveAttribute("aria-pressed", "false");
  });

  test("is not indexed", async ({ page }) => {
    await page.goto("/inquiry-list");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});

test.describe("404 title", () => {
  test("keeps the Page not found title after hydration", async ({ page }) => {
    await page.goto("/this-page-does-not-exist", { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    await expect(page).toHaveTitle(/Page not found/);
  });
});
