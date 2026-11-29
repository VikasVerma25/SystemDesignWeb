import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { catalog } from "../../content";

// Every lesson, topic and problem page renders cleanly and passes axe. Desktop only: the content is the same on mobile.
test.describe("all content pages", () => {
  test.skip(({ isMobile }) => isMobile, "covered by desktop");

  const pages = [
    ...catalog.topics.flatMap((t) => [`/learn/${t.id}`, ...t.units.map((u) => `/learn/${t.id}/${u.id}`)]),
    ...catalog.problems.map((p) => `/practice/${p.id}`),
  ];

  for (const path of pages) {
    test(path, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      // Activities become interactive once hydrated.
      if (path.split("/").length === 4) await expect(page.locator("[data-activity-type] fieldset").first()).toBeEnabled();
      // Buttons fade in from the disabled style. Let the transition start (two frames), then let it finish.
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
});
