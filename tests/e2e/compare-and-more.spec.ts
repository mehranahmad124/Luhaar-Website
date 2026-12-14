import { expect, test } from "@playwright/test";

async function firstProductSlugs(page: import("@playwright/test").Page, n: number) {
  await page.goto("/collections");
  const hrefs = await page.locator('main a[href^="/products/"]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute("href")!))]);
  return hrefs.slice(0, n).map((h) => h.split("/").pop()!);
}

test.describe("compare pieces", () => {
  test("opens from the inquiry list and compares side by side", async ({ page }) => {
    await page.goto("/collections");
    const toggles = page.getByRole("button", { name: /^Add .* to inquiry list$/ });
    await toggles.nth(0).click();
    await toggles.nth(0).click();
    await page.goto("/inquiry-list");
    await page.getByRole("link", { name: "Compare specifications" }).click();
    await expect(page).toHaveURL(/\/compare\?pieces=[\w-]+,[\w-]+$/);
    const table = page.getByRole("table");
    await expect(table.getByRole("columnheader")).toHaveCount(2);
    await expect(table.getByRole("rowheader", { name: "Summary" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("removing a piece and unknown pieces behave sensibly", async ({ page }) => {
    const slugs = await firstProductSlugs(page, 3);
    await page.goto(`/compare?pieces=${slugs.join(",")},not-a-piece`);
    await expect(page.getByRole("table").getByRole("columnheader")).toHaveCount(3);
    await page.getByRole("link", { name: /Remove .* from the comparison/ }).first().click();
    await expect(page.getByRole("table").getByRole("columnheader")).toHaveCount(2);
    await page.goto(`/compare?pieces=${slugs[0]}`);
    await expect(page.getByRole("heading", { name: "Choose at least two pieces to compare" })).toBeVisible();
  });

  test("differences-only hides rows where every piece agrees", async ({ page }) => {
    const slugs = await firstProductSlugs(page, 2);
    await page.goto(`/compare?pieces=${slugs.join(",")}`);
    const same = page.locator("tr[data-same]");
    const count = await same.count();
    await page.getByLabel("Show differences only").check();
    if (count) await expect(same.first()).toBeHidden();
    await expect(page.getByRole("rowheader", { name: "Summary" })).toBeVisible();
  });
});

test.describe("FAQ search", () => {
  test("filters questions as you type and says when nothing matches", async ({ page }) => {
    await page.goto("/faq");
    const box = page.getByRole("searchbox", { name: "Search the questions" });
    const questions = page.locator("#faq-list > details");
    const total = await questions.count();
    await box.fill("wholesale");
    await expect(page.getByText(new RegExp(`^\\d+ of ${total} questions$`))).toBeVisible();
    await expect(questions.filter({ visible: true }).first()).toHaveAttribute("open", "");
    await box.fill("zzqxw");
    await expect(page.getByText(/No questions match/)).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(questions.filter({ visible: true })).toHaveCount(total);
  });
});

test.describe("inquiry form drafts", () => {
  test("keeps unsent text in the tab and can start over", async ({ page }) => {
    await page.goto("/contact");
    await page.getByLabel(/^Full name/).fill("Draft Tester");
    await page.getByLabel(/^Message/).fill("Interested in fifty cuffs for our shop.");
    await page.goto("/faq");
    await page.goto("/contact");
    await expect(page.getByText("We kept what you typed earlier.")).toBeVisible();
    await expect(page.getByLabel(/^Full name/)).toHaveValue("Draft Tester");
    await expect(page.getByLabel(/^Message/)).toHaveValue("Interested in fifty cuffs for our shop.");
    await expect(page.getByRole("checkbox")).not.toBeChecked();

    await page.getByRole("button", { name: "Start over" }).click();
    await expect(page.getByLabel(/^Full name/)).toHaveValue("");
    await page.reload();
    await expect(page.getByText("We kept what you typed earlier.")).toHaveCount(0);
  });
});

test.describe("product gallery", () => {
  test("swipes between photos on touch screens", async ({ page, isMobile }) => {
    test.skip(!isMobile, "touch only");
    await page.goto("/collections");
    await page.locator('main a[href^="/products/"]').first().click();
    const main = page.getByRole("button", { name: /^Enlarge image 1 of (\d+)$/ });
    await expect(main).toBeVisible();
    const box = (await main.boundingBox())!;
    const y = box.y + box.height / 2;
    await main.dispatchEvent("touchstart", { touches: [{ identifier: 1, clientX: box.x + box.width * 0.8, clientY: y }], changedTouches: [{ identifier: 1, clientX: box.x + box.width * 0.8, clientY: y }] });
    await main.dispatchEvent("touchend", { touches: [], changedTouches: [{ identifier: 1, clientX: box.x + box.width * 0.2, clientY: y }] });
    await expect(page.getByRole("button", { name: /^Enlarge image 2 of \d+$/ })).toBeVisible();
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});
