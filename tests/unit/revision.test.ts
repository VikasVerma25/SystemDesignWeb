import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/domain/dates";
import {
  applyOutcome,
  getDue,
  getMastered,
  getUpcoming,
  isDue,
  REVIEW_INTERVALS,
  scheduleOnCompletion,
} from "@/lib/domain/revision";

const D = "2026-11-28";

describe("revision schedule", () => {
  it("uses 3, 7, 30 day intervals", () => {
    expect(REVIEW_INTERVALS).toEqual([3, 7, 30]);
  });

  it("schedules the first review 3 days after completion", () => {
    const item = scheduleOnCompletion("rate-limiter", D);
    expect(item).toMatchObject({ step: 0, dueDate: "2026-12-01", status: "scheduled" });
    expect(isDue(item, addDays(D, 2))).toBe(false);
    expect(isDue(item, addDays(D, 3))).toBe(true);
    expect(isDue(item, addDays(D, 40))).toBe(true); // overdue stays due
  });

  it("on-time path: D+3, then +7, then +30, then mastered", () => {
    let item = scheduleOnCompletion("t", D);
    item = applyOutcome(item, "remembered", addDays(D, 3));
    expect(item).toMatchObject({ step: 1, dueDate: addDays(D, 10) });
    item = applyOutcome(item, "remembered", addDays(D, 10));
    expect(item).toMatchObject({ step: 2, dueDate: addDays(D, 40) });
    item = applyOutcome(item, "remembered", addDays(D, 40));
    expect(item).toMatchObject({ status: "mastered", dueDate: null });
    expect(item.history).toHaveLength(3);
  });

  it("late reviews push the schedule from the day actually reviewed", () => {
    let item = scheduleOnCompletion("t", D);
    item = applyOutcome(item, "remembered", addDays(D, 12)); // 9 days late
    expect(item.dueDate).toBe(addDays(D, 19));
    item = applyOutcome(item, "remembered", addDays(D, 19));
    expect(item.dueDate).toBe(addDays(D, 49));
  });

  it("'need another review' keeps the step and is due tomorrow", () => {
    let item = scheduleOnCompletion("t", D);
    item = applyOutcome(item, "again", addDays(D, 3));
    expect(item).toMatchObject({ step: 0, dueDate: addDays(D, 4), status: "scheduled" });
    item = applyOutcome(item, "remembered", addDays(D, 4));
    expect(item).toMatchObject({ step: 1, dueDate: addDays(D, 11) });
  });

  it("snooze keeps the step, is due tomorrow, and never drops the review", () => {
    let item = scheduleOnCompletion("t", D);
    for (let i = 0; i < 5; i++) item = applyOutcome(item, "snooze", addDays(D, 3 + i));
    expect(item).toMatchObject({ step: 0, dueDate: addDays(D, 8), status: "scheduled" });
    expect(item.history.map((h) => h.outcome)).toEqual(Array(5).fill("snooze"));
  });

  it("ignores outcomes on mastered items", () => {
    let item = scheduleOnCompletion("t", D);
    for (const day of [3, 10, 40]) item = applyOutcome(item, "remembered", addDays(D, day));
    expect(applyOutcome(item, "again", addDays(D, 50))).toBe(item);
  });

  it("schedules across a year boundary", () => {
    const item = scheduleOnCompletion("t", "2026-12-30");
    expect(item.dueDate).toBe("2027-01-02");
  });

  it("groups due, upcoming and mastered", () => {
    const a = { ...scheduleOnCompletion("a", D), dueDate: "2026-11-20" };
    const b = { ...scheduleOnCompletion("b", D), dueDate: "2026-11-28" };
    const c = scheduleOnCompletion("c", D);
    const m = { ...scheduleOnCompletion("m", D), status: "mastered" as const, dueDate: null };
    expect(getDue([b, c, a, m], D).map((i) => i.topicId)).toEqual(["a", "b"]);
    expect(getUpcoming([b, c, a, m], D).map((i) => i.topicId)).toEqual(["c"]);
    expect(getMastered([b, c, a, m]).map((i) => i.topicId)).toEqual(["m"]);
  });
});
