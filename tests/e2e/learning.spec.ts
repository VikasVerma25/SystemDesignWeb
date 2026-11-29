import { expect, test } from "@playwright/test";
import { answerActivity, completeUnit, readState } from "./helpers";

// Fixed local time so the review date is predictable: 28 Nov 2026 -> first review 1 Dec 2026.
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 10, 28, 10, 0, 0));
});

test("new learner sees where to start", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Start here")).toBeVisible();
  await expect(page.getByRole("heading", { name: "What system design means" })).toBeVisible();
  await page.getByRole("link", { name: "Start" }).click();
  await expect(page).toHaveURL(/\/learn\/what-is-system-design\/what-it-means$/);
});

test("complete the rate limiter topic, schedule review, and keep progress after reload", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/learn/rate-limiter");
  // Soft hint, not a lock.
  await expect(page.getByText("Prerequisite not done:")).toBeVisible();

  for (const unit of ["why-rate-limit", "token-bucket", "algorithms", "distributed"]) {
    await completeUnit(page, "rate-limiter", unit);
  }

  await expect(page.getByText("Topic complete: Rate limiter")).toBeVisible();
  await expect(page.getByTestId("review-date")).toHaveText("Tue, 1 Dec 2026");

  const state = await readState(page);
  expect(state.topics["rate-limiter"]).toEqual({ completedOn: "2026-11-28" });
  expect(state.revisions["rate-limiter"]).toMatchObject({ step: 0, dueDate: "2026-12-01", status: "scheduled" });
  expect(state.xp.total).toBeGreaterThan(0);
  expect(state.badges["first-topic"]).toBeDefined();

  await page.reload();
  await expect(page.getByText("Topic complete: Rate limiter")).toBeVisible();

  await page.goto("/roadmap");
  const card = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: "Rate limiter", exact: true }) });
  await expect(card.getByText("Complete")).toBeVisible();

  await page.goto("/learn/rate-limiter");
  await expect(page.getByText("4 of 4 units · complete")).toBeVisible();
  await expect(page.getByText("Next review: Tue, 1 Dec 2026.")).toBeVisible();
});

test("activity gives feedback, hints and allows retry", async ({ page }) => {
  await page.goto("/learn/client-server/clients-and-servers");
  const q = page.locator('[data-activity-id="status-codes"]');
  await q.getByLabel("500 Internal Server Error").check();
  await q.getByRole("button", { name: "Check answer" }).click();
  await expect(q.getByText("Not quite")).toBeVisible();
  await expect(q.getByText(/the server itself failed/)).toBeVisible();

  await q.getByRole("button", { name: "Show hint" }).click();
  await expect(q.getByText(/Hint 1:/)).toBeVisible();
  await q.getByRole("button", { name: "Another hint" }).click();
  await expect(q.getByText(/Hint 2:/)).toBeVisible();

  await q.getByRole("button", { name: "Try again" }).click();
  await q.getByLabel("404 Not Found").check();
  await q.getByRole("button", { name: "Check answer" }).click();
  await expect(q.getByText("Correct", { exact: true })).toBeVisible();
  await expect(q.getByText("Done · 2 attempts")).toBeVisible();
});

test("dashboard offers to continue where you left off", async ({ page }) => {
  await page.goto("/learn/client-server/request-lifecycle");
  await answerActivity(page.locator('[data-activity-id="lifecycle-order"]'));
  await page.goto("/");
  await expect(page.getByText("Continue where you left off")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Following a request end to end" })).toBeVisible();
  // The roadmap marks that topic's stage.
  await page.goto("/roadmap");
  await expect(page.getByRole("navigation", { name: "Stages" }).locator('[aria-current="step"]')).toContainText("Foundations");
  await expect(page.getByText("You are here")).toBeVisible();
});

test("complete unit is disabled until every activity is answered", async ({ page }) => {
  await page.goto("/learn/what-is-system-design/what-it-means");
  const button = page.getByRole("button", { name: "Complete unit" });
  await expect(button).toBeDisabled();
  await expect(page.getByText("0 of 2 answered")).toBeVisible();
  await answerActivity(page.locator('[data-activity-id="nfr-pick"]'));
  await expect(page.getByText("1 of 2 answered")).toBeVisible();
  await expect(button).toBeDisabled();
});

test("a fresh dashboard shows every panel, not just the weekly goal", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Due reviews", "Weekly goal", "Rewards", "Your progress", "Recent activity"])
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(page.getByText("No reviews yet.")).toBeVisible();
  await expect(page.getByRole("progressbar", { name: /: units complete$/ })).toBeVisible();
});

test("a diagram asks for a prediction before revealing the next step", async ({ page }) => {
  await page.goto("/learn/consistent-hashing/hash-ring");
  const fig = page.getByRole("figure", { name: "Consistent hashing ring" });
  const next = fig.getByRole("button", { name: "Next" });
  for (let i = 0; i < 3; i++) await next.click();
  await expect(fig.getByText("Predict: Which keys change servers")).toBeVisible();
  await expect(next).toBeDisabled();
  await fig.getByRole("button", { name: "All of S2's keys: k1, k2 and k3" }).click();
  await expect(fig.getByText("Not quite.")).toBeVisible();
  await next.click();
  await expect(fig.getByText("Step 5 of 6, Only those keys move")).toBeVisible();
  // Reset clears the answer so the question can be tried again.
  await fig.getByRole("button", { name: "Reset" }).click();
  for (let i = 0; i < 3; i++) await next.click();
  await expect(next).toBeDisabled();
});
