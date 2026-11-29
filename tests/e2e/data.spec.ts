import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { completeUnit, readState } from "./helpers";

test("export -> reset -> import restores everything", async ({ page }) => {
  test.setTimeout(90_000);
  await page.clock.setFixedTime(new Date(2026, 10, 28, 12));
  for (const u of ["what-it-means", "interview-expectations"]) await completeUnit(page, "what-is-system-design", u);
  const before = await readState(page);
  expect(before.topics["what-is-system-design"]).toBeDefined();

  await page.goto("/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  expect(download.suggestedFilename()).toBe("system-design-prep-backup-2026-11-28.json");
  const backupPath = test.info().outputPath("backup.json");
  await download.saveAs(backupPath);
  expect(JSON.parse(await readFile(backupPath, "utf8")).format).toBe("system-design-prep-backup");

  // Reset requires typing RESET.
  const reset = page.getByRole("button", { name: "Reset everything" });
  await expect(reset).toBeDisabled();
  await page.getByLabel("Type RESET to confirm").fill("reset");
  await expect(reset).toBeDisabled();
  await page.getByLabel("Type RESET to confirm").fill("RESET");
  await reset.click();
  await expect(page.getByText("All progress was reset.")).toBeVisible();
  expect(await readState(page)).toBeNull();

  // Import shows a summary and asks before replacing; current data is downloaded first.
  await page.getByLabel("Choose a backup file").setInputFiles(backupPath);
  await expect(page.getByText("Replace your progress with this backup?")).toBeVisible();
  await expect(page.getByText(/The backup has 1 topics, 2 units/)).toBeVisible();
  const [safety] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Replace my progress" }).click()]);
  expect(safety.suggestedFilename()).toMatch(/backup/);
  await expect(page.getByText(/Progress restored/)).toBeVisible();

  expect(await readState(page)).toEqual(before);
  await page.goto("/learn/what-is-system-design");
  await expect(page.getByText("2 of 2 units · complete")).toBeVisible();
});

test("import rejects a file that isn't a backup, without touching progress", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("Choose a backup file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from('{"hello":1}') });
  await expect(page.getByText(/doesn't look like a System Design Prep backup/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Replace my progress" })).toHaveCount(0);
});

test("corrupted storage: non-blocking notice, fresh start, copy kept and downloadable", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Start here")).toBeVisible(); // hydrated: the store has done its first read
  await page.evaluate(() => localStorage.setItem("sdp:state", "{definitely not json"));
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "couldn't be read" })).toBeVisible();
  await expect(page.getByText("Start here")).toBeVisible(); // app still usable
  await page.getByRole("link", { name: "Manage your data" }).click();
  await expect(page.getByRole("heading", { name: "Unreadable saved data" })).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  const path = test.info().outputPath("corrupt.txt");
  await download.saveAs(path);
  expect(await readFile(path, "utf8")).toBe("{definitely not json");
});

test("settings: gamification off hides XP; motion and weekly goal apply", async ({ page }) => {
  await completeUnit(page, "what-is-system-design", "what-it-means");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Rewards" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Curious Learner" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Weekly goal" })).toBeVisible();
  await expect(page.getByText("1 of 3 days")).toBeVisible();

  await page.goto("/settings");
  await page.getByLabel("Show XP, badges and celebrations").uncheck();
  await page.getByLabel("Weekly goal").selectOption("5");
  await page.getByLabel("Reduce motion").check();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Curious Learner" })).toHaveCount(0);
  await expect(page.getByText("1 of 5 days")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Rewards" })).toHaveCount(0);
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Badges" })).toHaveCount(0);
});

test("earning a badge shows a dismissible notice", async ({ page }) => {
  await completeUnit(page, "what-is-system-design", "what-it-means");
  await expect(page.getByText("Badge earned: First step")).toBeVisible();
  await page.getByRole("button", { name: "Dismiss" }).click();
  await expect(page.getByText("Badge earned: First step")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Badge earned: First step")).toHaveCount(0); // not re-shown on load
});

test("a character level-up shows once, and the card shows the level", async ({ page }) => {
  await page.goto("/");
  // Wait until the app has read storage, or a slow first load would see (and acknowledge) the seed itself.
  await expect(page.getByRole("heading", { name: "Curious Learner" })).toBeVisible();
  // Two of ~34 required topics clears the 5% threshold; level 1 was already seen.
  await page.evaluate(() =>
    localStorage.setItem(
      "sdp:state",
      JSON.stringify({
        schemaVersion: 1,
        levelSeen: 1,
        topics: { "apis-http": { completedOn: "2026-11-28" }, caching: { completedOn: "2026-11-28" } },
      }),
    ),
  );
  await page.reload();
  await expect(page.getByText("Level up! Level 2 of 8")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Junior Builder" })).toBeVisible();
  expect((await readState(page)).levelSeen).toBe(2);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Junior Builder" })).toBeVisible();
  await expect(page.getByText("Level up!")).toHaveCount(0); // not re-shown on load
  await page.getByRole("button", { name: "Replay the level-up for Junior Builder" }).click();
  await expect(page.getByText("Level up! Level 2 of 8")).toBeVisible();
  expect((await readState(page)).levelSeen).toBe(2);
});

test("progress page shows history, stages and badges", async ({ page }) => {
  await completeUnit(page, "what-is-system-design", "what-it-means");
  await page.goto("/progress");
  await expect(page.getByText('Completed "What system design means"')).toBeVisible();
  await expect(page.getByText(/Earned the "First step" badge/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Stages and skill areas" })).toBeVisible();
  await expect(page.getByTestId("week-recap")).toContainText("This week: 1 unit done · weekly goal 1 of 3 days.");
  await expect(page.getByText("1 this week")).toBeVisible(); // units stat
});

for (const route of ["/", "/learn/rate-limiter/token-bucket", "/practice/url-shortener", "/settings", "/progress"]) {
  test(`dark mode has no a11y violations: ${route}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("theme", "dark")); // light is the default
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("html")).toHaveClass(/dark/);
    // Colours fade when the theme class lands; scanning mid-fade measures in-between colours.
    await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished)));
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
    expect(results.violations).toEqual([]);
  });
}

test.describe("small phones (360px)", () => {
  test.use({ viewport: { width: 360, height: 740 } });
  for (const route of ["/", "/roadmap", "/learn/rate-limiter/token-bucket", "/learn/client-server/request-lifecycle", "/revision", "/settings", "/progress"]) {
    test(`no sideways scrolling: ${route}`, async ({ page }) => {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

for (const scheme of ["light", "dark"] as const) {
  test(`with progress (${scheme}): dashboard ring and progress page pass a11y`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), scheme);
    await completeUnit(page, "what-is-system-design", "what-it-means");
    await page.goto("/");
    await expect(page.getByRole("progressbar", { name: "What is system design?: units complete" })).toBeVisible();
    // The ring repeats the bar, so it's hidden on phones.
    if ((page.viewportSize()?.width ?? 0) >= 640)
      await expect(page.getByRole("img", { name: /What is system design\? progress: 50%/ })).toBeVisible();
    for (const route of ["/", "/progress"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
      expect(results.violations.map((v) => `${route} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    }
    await expect(page.getByText("Stage 0: 0 of 2")).toBeVisible(); // badge progress
  });
}
