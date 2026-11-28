import { expect, type Locator, type Page } from "@playwright/test";

/** Answer any activity once (right or wrong): completion only needs every activity answered. */
export async function answerActivity(section: Locator) {
  const type = await section.getAttribute("data-activity-type");
  switch (type) {
    case "mcq":
    case "spot-the-flaw":
    case "predict-reveal":
    case "simulation":
      // Scope to the answer group: simulations can contain their own radios (e.g. cache hit/miss).
      await section.getByRole("group", { name: "Choose one answer" }).getByRole("radio").first().check();
      await section.getByRole("button", { name: /Check answer|Lock in prediction/ }).click();
      break;
    case "multi-select":
      await section.getByRole("checkbox").first().check();
      await section.getByRole("button", { name: "Check answer" }).click();
      break;
    case "match":
      for (const select of await section.getByRole("combobox").all()) await select.selectOption({ index: 1 });
      await section.getByRole("button", { name: "Check matches" }).click();
      break;
    case "order-steps":
      await section.getByRole("button", { name: "Check order" }).click();
      break;
    case "estimate":
      await section.getByLabel(/Your estimate/).fill("100");
      await section.getByRole("button", { name: "Check estimate" }).click();
      break;
    case "short-answer":
      await section.getByRole("textbox").fill("Fail open keeps availability; fail closed protects backends.");
      await section.getByRole("button", { name: "Compare with a strong answer" }).click();
      break;
    default:
      throw new Error(`Unknown activity type ${type}`);
  }
  await expect(section.getByText(/attempts?$/)).toBeVisible();
}

export async function completeUnit(page: Page, topicId: string, unitId: string) {
  await page.goto(`/learn/${topicId}/${unitId}`);
  const activities = page.locator("[data-activity-type]");
  const count = await activities.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) await answerActivity(activities.nth(i));
  await page.getByRole("button", { name: "Complete unit" }).click();
  await expect(page.getByText(/^(Unit complete|Topic complete:)/)).toBeVisible();
}

export async function readState(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem("sdp:state") ?? "null"));
}
