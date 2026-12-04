import { expect, FAKE_AI_GRADE, FAKE_AI_QUESTION, FAKE_MODEL_ANSWER, test, type Page } from "./fixtures";
import { readState } from "./helpers";

async function addComponent(page: Page, type: string, name: string) {
  await page.getByLabel("Type").selectOption({ label: type });
  await page.getByLabel("Name (optional)").fill(name);
  await page.getByLabel("Name (optional)").press("Enter"); // keyboard submit
}

async function rateAll(page: Page, level: number) {
  for (const group of await page.getByRole("group").filter({ has: page.getByRole("radio") }).all()) {
    await group.getByRole("radio").nth(level - 1).check();
  }
}

test("interview attempt: notes autosave, architecture, gated reference, self-assessment", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/practice");
  await page.getByRole("link", { name: "Design a URL shortener" }).click();
  await page.getByRole("button", { name: "Start attempt" }).click();

  // Reference is gated before a real attempt.
  await expect(page.getByText(/unlocks once you've written requirements/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Compare with reference" })).toBeDisabled();

  // Clarifying questions reveal the interviewer's answers.
  await page.getByRole("button", { name: "Ask" }).first().click();
  await expect(page.getByText(/Interviewer: Create a short URL/)).toBeVisible();

  await page.getByLabel("Your notes").fill("Functional: shorten URLs and redirect. Non-functional: fast redirects, highly available.");
  await expect(page.getByText("Saved in this browser")).toBeVisible();

  // Draft survives a reload.
  await page.reload();
  await expect(page.getByLabel("Your notes")).toHaveValue(/shorten URLs and redirect/);
  await page.getByRole("button", { name: "Compare with reference" }).click();
  await expect(page.getByText(/^Reference:/)).toBeVisible();

  // High-level design: build a diagram with the keyboard-friendly builder.
  await page.getByRole("button", { name: /High-level design/ }).click();
  await addComponent(page, "Client", "Browser");
  await addComponent(page, "Service", "Web servers");
  await addComponent(page, "Database", "URL DB");
  await page.getByRole("combobox", { name: /^From/ }).selectOption({ label: "Browser" });
  await page.getByRole("combobox", { name: /^To\b/ }).selectOption({ label: "Web servers" });
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(page.getByText("Browser → Web servers")).toBeVisible();
  await page.getByRole("button", { name: "Remove URL DB" }).click();
  await expect(page.getByText("Components (2)")).toBeVisible();

  // Now the full reference unlocks without confirmation.
  await page.getByRole("button", { name: "Show full reference solution" }).click();
  await expect(page.getByRole("heading", { name: "Reference solution" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Reference architecture" })).toBeVisible();

  // Self-assess and submit.
  await page.getByRole("button", { name: "Self-assess" }).first().click();
  const submit = page.getByRole("button", { name: "Submit attempt" });
  await expect(submit).toBeDisabled();
  await rateAll(page, 2);
  await submit.click();
  await expect(page.getByTestId("attempt-score")).toHaveText("12 / 24");
  await expect(page.getByRole("button", { name: "Start attempt" })).toBeVisible();

  const state = await readState(page);
  const attempt = state.interview["url-shortener"].attempts[0];
  expect(attempt.architecture.nodes).toHaveLength(2);
  expect(attempt.architecture.edges).toEqual([{ from: "browser", to: "web-servers", label: "" }]);
  expect(attempt.rubric.communication).toBe(2);
  expect(state.badges["first-interview"]).toBeDefined();

  // Second attempt with a better score shows improvement.
  await page.getByRole("button", { name: "Start attempt" }).click();
  await page.getByRole("button", { name: "Self-assess" }).first().click();
  await rateAll(page, 3);
  await page.getByRole("button", { name: "Submit attempt" }).click();
  await expect(page.getByText("New best")).toBeVisible();
  expect((await readState(page)).badges["improved-score"]).toBeDefined();
});

test("revealing the reference early asks for confirmation", async ({ page }) => {
  await page.goto("/practice/url-shortener");
  await page.getByRole("button", { name: "Start attempt" }).click();
  await page.getByRole("button", { name: "Reveal now" }).click();
  await expect(page.getByText(/Seeing the answer first/)).toBeVisible();
  await page.getByRole("button", { name: "Reveal anyway" }).click();
  await expect(page.getByRole("heading", { name: "Reference solution" })).toBeVisible();
});

test("timed mode shows a pausable countdown", async ({ page }) => {
  await page.goto("/practice/url-shortener");
  await page.getByLabel(/Timed mock/).check();
  await page.getByRole("button", { name: "Start timed mock" }).click();
  await expect(page.getByLabel(/remaining/)).toBeVisible();
  await expect(page.getByText(/suggested 5 min/)).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
});

test("workspace never scrolls sideways on a phone", async ({ page }) => {
  await page.goto("/practice/url-shortener");
  await page.getByRole("button", { name: "Start attempt" }).click();
  await page.getByRole("button", { name: /High-level design/ }).click();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

/** Caching completed (so a question is due), seeded once so reloads keep later progress. */
async function seed(page: Page, aiQuestion?: object) {
  const state = JSON.stringify({ schemaVersion: 1, topics: { caching: { completedOn: "2026-12-04" } }, ...(aiQuestion && { aiQuestion }) });
  await page.addInitScript((s) => {
    if (!localStorage.getItem("sdp:state")) localStorage.setItem("sdp:state", s);
  }, state);
}

test("AI interviewer prepares a question from any page and scores the answer", async ({ page }) => {
  await seed(page);
  await page.goto("/");
  await expect(page.getByText("(question waiting)").first()).toBeAttached();

  await page.goto("/practice");
  await expect(page.getByText(FAKE_AI_QUESTION)).toBeVisible();
  await page.getByLabel("Your answer").fill("Too short");
  await expect(page.getByText("Write at least 20 characters to submit (9/20).")).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit answer" })).toBeDisabled();
  await page.getByLabel("Your answer").fill("Read-through cache with TTL, plus request coalescing for hot keys.");
  await expect(page.getByText(/Write at least 20 characters/)).toBeHidden();
  await page.getByRole("button", { name: "Submit answer" }).click();
  await expect(page.getByText(`Score ${FAKE_AI_GRADE.score}/10`)).toBeVisible();
  await expect(page.getByText(FAKE_MODEL_ANSWER)).toBeVisible();
  await expect(page.getByText(/Next question in about 30 min/)).toBeVisible();
  expect((await readState(page)).aiQuestion.current).toBeNull();
});

test("AI interviewer keeps the answer when scoring fails", async ({ page }) => {
  const current = { id: "q1", question: "How would you cache X?", topicIds: ["caching"], askedAt: "2026-12-04T10:00:00Z" };
  await seed(page, { current, last: null });
  await page.route("**/api/ai-question", (r) => r.fulfill({ status: 503, json: { error: "The AI interviewer is busy right now." } }));
  await page.goto("/practice");
  await page.getByLabel("Your answer").fill("Use a read-through cache with TTL and request coalescing.");
  await page.getByRole("button", { name: "Submit answer" }).click();
  await expect(page.getByText(/Your answer is saved on this device/)).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Your answer")).toHaveValue(/request coalescing/);
});

test("AI interviewer: \"I don't know\" shows a strong answer for 0 XP", async ({ page }) => {
  await seed(page);
  await page.goto("/practice");
  await expect(page.getByText(FAKE_AI_QUESTION)).toBeVisible();
  await page.getByRole("button", { name: "I don't know, show the answer" }).click();
  await page.getByRole("button", { name: "Keep trying" }).click();
  await expect(page.getByLabel("Your answer")).toBeVisible();

  await page.getByRole("button", { name: "I don't know, show the answer" }).click();
  await page.getByRole("button", { name: "Show the answer" }).click();
  await expect(page.getByText("Skipped")).toBeVisible();
  await expect(page.getByText(FAKE_MODEL_ANSWER)).toBeVisible();
  await expect(page.getByText(/Next question in about 30 min/)).toBeVisible();
  const { aiQuestion, xp } = await readState(page);
  expect(aiQuestion.last.skipped).toBe(true);
  expect(xp.total).toBe(0);
});
