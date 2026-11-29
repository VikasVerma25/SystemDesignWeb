import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ROUTES = [
  "/",
  "/roadmap",
  "/practice",
  "/revision",
  "/revision/session",
  "/progress",
  "/glossary",
  "/settings",
  "/learn/rate-limiter",
  "/learn/rate-limiter/token-bucket",
  "/learn/rate-limiter/distributed",
  "/learn/client-server/request-lifecycle",
  "/learn/what-is-system-design/what-it-means",
  "/practice/url-shortener",
];

for (const route of ROUTES) {
  test(`${route} renders with a heading and no a11y violations`, async ({ page }) => {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
    expect(results.violations).toEqual([]);
  });
}

test("skip link moves focus to main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});

test("navigation reaches every section", async ({ page, isMobile }) => {
  await page.goto("/");
  for (const label of ["Roadmap", "Practice", "Revision", "Progress", "Glossary", "Settings"]) {
    if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("navigation").getByRole("link", { name: label }).click();
    await expect(page.getByRole("heading", { level: 1, name: label })).toBeVisible();
  }
});

test("unknown pages show a helpful 404 with a way back", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "This page doesn't exist" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to the dashboard" })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
  expect(results.violations).toEqual([]);
});
