import { expect, test } from "@playwright/test";

test.describe("instant search", () => {
  test("shows matching pieces as you type and opens one", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Search the catalogue" }).click();
    const box = page.getByRole("combobox", { name: "Search the catalogue" });
    await expect(box).toBeFocused();
    await box.fill("ring");
    const options = page.getByRole("option");
    await expect(options.first()).toBeVisible();
    await expect(page.getByRole("link", { name: /See all \d+ results? for “ring”/ })).toBeVisible();

    await box.press("ArrowDown");
    await expect(options.first()).toHaveAttribute("aria-selected", "true");
    await box.press("Enter");
    await expect(page).toHaveURL(/\/products\//);
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("Enter without a highlighted piece opens the full results", async ({ page }) => {
    await page.goto("/collections");
    await page.keyboard.press("/");
    const box = page.getByRole("combobox", { name: "Search the catalogue" });
    await box.fill("bracelet");
    await expect(page.getByRole("option").first()).toBeVisible();
    await box.press("Enter");
    await expect(page).toHaveURL(/\/search\?q=bracelet$/);
  });

  test("says so when nothing matches, and closes with Escape", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Search the catalogue" }).click();
    await page.getByRole("combobox", { name: "Search the catalogue" }).fill("zzqxw");
    await expect(page.getByText(/No pieces match “zzqxw”/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("search API rejects too-short queries and returns public fields only", async ({ request }) => {
    expect(await (await request.get("/api/search?q=r")).json()).toEqual({ items: [], total: 0 });
    const body = await (await request.get("/api/search?q=ring")).json();
    expect(body.total).toBeGreaterThan(0);
    expect(Object.keys(body.items[0]).sort()).toEqual(["category", "image", "name", "sku", "slug"]);
  });
});

test.describe("recently viewed", () => {
  test("lists other pieces the visitor opened, newest first", async ({ page }) => {
    await page.goto("/collections");
    const links = page.locator('main a[href^="/products/"]');
    const [a, b] = [await links.nth(0).getAttribute("href"), await links.nth(1).getAttribute("href")];
    await page.goto(a!);
    await expect(page.getByRole("heading", { name: "Recently viewed" })).toHaveCount(0);
    await page.goto(b!);
    const recent = page.getByRole("region", { name: "Recently viewed" });
    await expect(recent.locator(`a[href="${a}"]`)).toBeVisible();
    await expect(recent.locator(`a[href="${b}"]`)).toHaveCount(0);

    await recent.getByRole("button", { name: "Clear" }).click();
    await expect(page.getByRole("heading", { name: "Recently viewed" })).toHaveCount(0);
  });
});

test.describe("shared inquiry list", () => {
  test("a shared link shows real pieces and adds them on request", async ({ page }) => {
    await page.goto("/collections");
    const hrefs = await page.locator('main a[href^="/products/"]').evaluateAll((els) => els.slice(0, 2).map((e) => e.getAttribute("href")!.split("/").pop()));
    await page.goto(`/inquiry-list?pieces=${hrefs.join(",")},no-such-piece,<b>bad</b>`);
    const shared = page.getByRole("region", { name: /A list of 2 pieces/ });
    await expect(shared).toBeVisible();
    await shared.getByRole("button", { name: "Add all to my inquiry list" }).click();
    await expect(page).toHaveURL(/\/inquiry-list$/);
    await expect(page.getByRole("heading", { name: "2 pieces" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Share this list" })).toBeVisible();
  });

  test("a link to pieces that no longer exist says so", async ({ page }) => {
    await page.goto("/inquiry-list?pieces=gone-piece");
    await expect(page.getByText("no longer in our catalogue")).toBeVisible();
  });
});

test.describe("printable spec sheet", () => {
  test("print layout keeps the product and drops the site chrome", async ({ page }) => {
    await page.goto("/collections");
    await page.locator('main a[href^="/products/"]').first().click();
    await expect(page.getByRole("button", { name: "Print spec sheet" })).toBeVisible();
    await page.emulateMedia({ media: "print" });
    await expect(page.getByText("Product specification sheet")).toBeVisible();
    await expect(page.locator("h1")).toBeVisible();
    for (const hidden of [page.locator("header").first(), page.locator("footer"), page.locator("#inquire"), page.locator("#product-actions")]) await expect(hidden).toBeHidden();
  });
});
