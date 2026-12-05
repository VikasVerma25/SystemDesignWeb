import { describe, expect, it } from "vitest";
import { completeUnit, recordActivityAttempt, recordReview, updateSettings } from "@/lib/domain/actions";
import { accuracyByStage, recentActivity, weakTopics, weekRecap } from "@/lib/domain/history";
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
    // Week of Sun 1 Nov: the topic and both units; week of Thu 5 Nov (from Mon 2 Nov): one review, snooze ignored.
    expect(weekRecap(s, "2026-11-01")).toEqual({ topics: 1, units: 2, reviews: 0 });
    expect(weekRecap(s, "2026-11-05")).toEqual({ topics: 0, units: 0, reviews: 1 });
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
    expect(s.settings).toEqual({ weeklyGoal: 5, gamification: false, motion: "full" });
  });
});

describe("weak topics", () => {
  const cat = makeCatalog([makeTopic("a", { stage: 1 }), makeTopic("b", { stage: 1 })]);
  const ctx = { catalog: cat, today: "2026-11-01" };
  const attempt = (s: ReturnType<typeof createInitialState>, topicId: string, unitId: string, activityId: string, correct: boolean | null) =>
    recordActivityAttempt(s, ctx, { topicId, unitId, activityId, correct });

  it("flags topics needing retries, ignores first-try successes and self-assessed answers", () => {
    let s = createInitialState();
    s = attempt(s, "a", "u1", "q1", false);
    s = attempt(s, "a", "u1", "q1", true); // needed a retry
    s = attempt(s, "a", "u2", "q1", true);
    s = attempt(s, "b", "u1", "q1", true);
    s = attempt(s, "b", "u2", "q1", true);
    s = attempt(s, "b", "u2", "q2", null);
    expect(weakTopics(s, cat)).toEqual([{ topicId: "a", shaky: 1, answered: 2, again: 0 }]);
  });

  it("flags a topic with a single retry among many first-try successes", () => {
    let s = createInitialState();
    s = attempt(s, "a", "u1", "q1", false);
    s = attempt(s, "a", "u1", "q1", true);
    for (const q of ["q2", "q3", "q4", "q5"]) s = attempt(s, "a", "u1", q, true);
    expect(weakTopics(s, cat)).toEqual([{ topicId: "a", shaky: 1, answered: 5, again: 0 }]);
  });

  it("doesn't count attempts made after an activity is done", () => {
    let s = createInitialState();
    s = attempt(s, "a", "u1", "q1", true);
    s = attempt(s, "a", "u1", "q1", false);
    s = attempt(s, "a", "u1", "q2", null);
    s = attempt(s, "a", "u1", "q2", null);
    s = attempt(s, "a", "u1", "q3", false);
    s = attempt(s, "a", "u1", "q3", true);
    s = attempt(s, "a", "u1", "q3", true);
    expect(s.activities["a/u1/q1"].attempts).toBe(1);
    expect(s.activities["a/u1/q2"].attempts).toBe(1);
    expect(s.activities["a/u1/q3"].attempts).toBe(2);
    expect(weakTopics(s, cat)).toEqual([{ topicId: "a", shaky: 1, answered: 2, again: 0 }]);
  });

  it("ranks 'need another review' first", () => {
    let s = createInitialState();
    s = attempt(s, "a", "u1", "q1", false);
    s = attempt(s, "a", "u2", "q1", false);
    s = { ...s, revisions: { b: { topicId: "b", step: 0, dueDate: "2026-11-02", status: "scheduled", history: [{ date: "2026-11-01", step: 0, outcome: "again" }] } } };
    expect(weakTopics(s, cat).map((w) => w.topicId)).toEqual(["b", "a"]);
  });
});
