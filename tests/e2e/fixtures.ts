import { test as base } from "@playwright/test";

export { expect } from "@playwright/test";
export type { Locator, Page } from "@playwright/test";

export const FAKE_AI_QUESTION = "Fake e2e question: how would you cache a hot product page?";
export const FAKE_AI_GRADE = { score: 7, justification: "Fake e2e grade: solid, but missed stampede protection." };

/**
 * Every e2e test gets a fake /api/ai-question, so the suite never calls Gemini (cost, flakiness).
 * A test can override it with its own page.route; the latest route wins.
 */
export const test = base.extend<{ fakeAi: void }>({
  fakeAi: [
    async ({ page }, use) => {
      await page.route("**/api/ai-question", async (route) => {
        const body = route.request().postDataJSON() as { mode?: string } | null;
        await route.fulfill({ json: body?.mode === "grade" ? FAKE_AI_GRADE : { question: FAKE_AI_QUESTION } });
      });
      await use();
    },
    { auto: true },
  ],
});
