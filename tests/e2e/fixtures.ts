import { test as base } from "@playwright/test";

export { expect } from "@playwright/test";
export type { Locator, Page } from "@playwright/test";

export const FAKE_AI_QUESTION = "Fake e2e question: how would you cache a hot product page?";
export const FAKE_MODEL_ANSWER = "Fake e2e model answer: read-through cache, TTL with jitter, request coalescing.";
export const FAKE_AI_GRADE = {
  score: 7,
  justification: "Fake e2e grade: solid, but missed stampede protection.",
  modelAnswer: FAKE_MODEL_ANSWER,
};

/**
 * Every e2e test gets a fake /api/ai-question, so the suite never calls Gemini (cost, flakiness).
 * A test can override it with its own page.route; the latest route wins.
 */
export const test = base.extend<{ fakeAi: void }>({
  fakeAi: [
    async ({ page }, use) => {
      await page.route("**/api/ai-question", async (route) => {
        const body = route.request().postDataJSON() as { mode?: string } | null;
        const json =
          body?.mode === "grade"
            ? FAKE_AI_GRADE
            : body?.mode === "solve"
              ? { modelAnswer: FAKE_MODEL_ANSWER }
              : { question: FAKE_AI_QUESTION };
        await route.fulfill({ json });
      });
      await use();
    },
    { auto: true },
  ],
});
