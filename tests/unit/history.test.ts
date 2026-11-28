import { describe, expect, it } from "vitest";
import { completeUnit, recordActivityAttempt, recordReview, updateSettings } from "@/lib/domain/actions";
import { accuracyByStage, recentActivity } from "@/lib/domain/history";
import { createInitialState } from "@/lib/domain/state";
import { makeCatalog, makeTopic } from "../fixtures";

const catalog = makeCatalog([makeTopic("a", { stage: 1 })]);

describe("history", () => {
  it("lists events newest first, skipping snoozes", () => {
    let s = createInitialState();
    const ctx = (today: string) => ({ catalog, today });
    for (const [u, acts] of [["u1", ["q1"]], ["u2", ["q1", "q2"]]] as const) {
      for (const q of acts) s = recordActivityAttempt(s, ctx("2026-11-01"), { topicId: "a", unitId: u, activityId: q, correct: true });
      s = completeUnit(s, ctx("2026-11-01"), { topicId: "a", unitId: u });
    }
    s = recordReview(s, ctx("2026-11-04"), { topicId: "a", outcome: "snooze" });
    s = recordReview(s, ctx("2026-11-05"), { topicId: "a", outcome: "remembered" });
    const events = recentActivity(s, catalog, { "first-review": "Remembered" });
    expect(events[0]).toMatchObject({ date: "2026-11-05" });
    expect(events.filter((e) => e.kind === "review")).toHaveLength(1);
    expect(events.some((e) => e.kind === "topic")).toBe(true);
    expect(events.find((e) => e.kind === "badge" && e.text.includes("Remembered"))).toBeDefined();
  });

  it("computes accuracy, ignoring self-assessed activities", () => {
    let s = createInitialState();
    const ctx = { catalog, today: "2026-11-01" };
    s = recordActivityAttempt(s, ctx, { topicId: "a", unitId: "u1", activityId: "q1", correct: false });
    s = recordActivityAttempt(s, ctx, { topicId: "a", unitId: "u2", activityId: "q1", correct: true });
    s = recordActivityAttempt(s, ctx, { topicId: "a", unitId: "u2", activityId: "q2", correct: null });
    expect(accuracyByStage(s, catalog).get(1)).toEqual({ answered: 2, correct: 1 });
  });

  it("updates settings without touching progress", () => {
    const s = updateSettings(createInitialState(), { weeklyGoal: 5, gamification: false });
    expect(s.settings).toEqual({ weeklyGoal: 5, gamification: false, motion: "system" });
  });
});
