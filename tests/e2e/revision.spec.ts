import { expect, test, type Page } from "@playwright/test";
import { completeUnit, readState } from "./helpers";

/** Local noon on 2026-11-28 + n days (noon avoids any DST edge). */
const day = (n: number) => new Date(2026, 10, 28 + n, 12, 0, 0);

async function at(page: Page, n: number, path: string) {
  await page.clock.setFixedTime(day(n));
  await page.goto(path);
}

async function reviewCurrentTopic(page: Page, rating: "Got it" | "Need another review" | "Snooze to tomorrow") {
  await page.getByRole("button", { name: "Reveal answer" }).first().click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Common mistakes")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Show a strong answer" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: rating }).click();
}

test("review session works from the keyboard: Space advances, 2 rates Got it", async ({ page }) => {
  await page.clock.setFixedTime(day(0));
  for (const unit of ["clients-and-servers", "request-lifecycle"]) await completeUnit(page, "client-server", unit);
  await at(page, 3, "/revision/session");
  await expect(page.getByText("Card 1 of 1")).toBeVisible();
  await page.keyboard.press(" ");
  await expect(page.getByRole("button", { name: "Reveal answer" })).toHaveCount(2); // first of three revealed
  await page.keyboard.press(" ");
  await page.keyboard.press(" ");
  await page.keyboard.press(" "); // all revealed -> Check
  await expect(page.getByText("Common mistakes")).toBeVisible();
  await page.keyboard.press(" "); // -> Apply
  await page.keyboard.press(" "); // show strong answer
  await expect(page.getByRole("button", { name: "Show a strong answer" })).toHaveCount(0);
  await page.keyboard.press(" "); // -> Rate
  await page.keyboard.press("2");
  await expect(page.getByTestId("next-review")).toHaveText("Next review: Tue, 8 Dec 2026"); // D+3 (1 Dec) + 7
  await page.keyboard.press(" ");
  await expect(page.getByText("Session complete")).toBeVisible();
});

test("review schedule: D+3, late review pushes to D+19, then D+49, then mastered", async ({ page }) => {
  test.setTimeout(120_000);
  await page.clock.setFixedTime(day(0));
  for (const unit of ["clients-and-servers", "request-lifecycle"]) await completeUnit(page, "client-server", unit);

  // D+2: nothing due yet, upcoming review shown.
  await at(page, 2, "/");
  await expect(page.getByText("No reviews due.")).toBeVisible();
  await expect(page.getByText(/Next: Clients, servers and the request lifecycle on Tue, 1 Dec 2026/)).toBeVisible();

  // D+3: due, shown on the dashboard without any modal.
  await at(page, 3, "/");
  await expect(page.getByRole("heading", { name: "Due reviews" })).toBeVisible();
  await expect(page.getByText(/topic due for review/)).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Review late on D+12: next is 7 days after the day actually reviewed.
  await at(page, 12, "/revision/session");
  await reviewCurrentTopic(page, "Got it");
  await expect(page.getByTestId("next-review")).toHaveText("Next review: Thu, 17 Dec 2026"); // D+19
  await page.getByRole("button", { name: "Finish session" }).click();
  await expect(page.getByText("Session complete")).toBeVisible();

  await at(page, 19, "/revision/session");
  await reviewCurrentTopic(page, "Got it");
  await expect(page.getByTestId("next-review")).toHaveText("Next review: Sat, 16 Jan 2027"); // D+49

  await at(page, 49, "/revision/session");
  await reviewCurrentTopic(page, "Got it");
  await expect(page.getByTestId("next-review")).toContainText("Mastered");

  await page.goto("/revision");
  await expect(page.getByRole("heading", { name: /Mastered \(1\)/ })).toBeVisible();
  const state = await readState(page);
  expect(state.revisions["client-server"]).toMatchObject({ status: "mastered", dueDate: null });
  expect(state.revisions["client-server"].history.map((h: { date: string }) => h.date)).toEqual([
    "2026-12-10",
    "2026-12-17",
    "2027-01-16",
  ]);
});

test("'need another review' and snooze bring it back tomorrow, never dropped", async ({ page }) => {
  test.setTimeout(90_000);
  await page.clock.setFixedTime(day(0));
  for (const unit of ["clients-and-servers", "request-lifecycle"]) await completeUnit(page, "client-server", unit);

  await at(page, 3, "/revision/session");
  await reviewCurrentTopic(page, "Need another review");
  await expect(page.getByTestId("next-review")).toHaveText("Next review: Wed, 2 Dec 2026");

  // Snooze from the revision center list.
  await at(page, 4, "/revision");
  await expect(page.getByRole("heading", { name: /Due now \(1\)/ })).toBeVisible();
  await page.getByRole("button", { name: "Snooze to tomorrow" }).click();
  await expect(page.getByRole("heading", { name: /Due now \(0\)/ })).toBeVisible();
  await expect(page.getByText("Review 1 of 3 · Thu, 3 Dec 2026")).toBeVisible();

  await at(page, 5, "/");
  await expect(page.getByText(/topic due for review/)).toBeVisible();
  const state = await readState(page);
  expect(state.revisions["client-server"]).toMatchObject({ step: 0, dueDate: "2026-12-03", status: "scheduled" });
});

test("empty revision states explain what to do", async ({ page }) => {
  await page.goto("/revision");
  await expect(page.getByText("Nothing to review yet")).toBeVisible();
  await page.goto("/revision/session");
  await expect(page.getByText("No reviews are due")).toBeVisible();
});
