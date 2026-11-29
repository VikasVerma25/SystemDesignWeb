import { describe, expect, it } from "vitest";
import { completeUnit, recordActivityAttempt, recordReview } from "@/lib/domain/actions";
import { addDays } from "@/lib/domain/dates";
import { overallProgress, stageProgress, topicProgress, topicStatus } from "@/lib/domain/progress";
import { missingPrerequisites, nextStep, recommendedNext } from "@/lib/domain/recommend";
import { createInitialState, type AppState } from "@/lib/domain/state";
import { weekStreak, weeklyProgress } from "@/lib/domain/weekly-goal";
import { XP_RULES } from "@/lib/domain/xp";
import { makeCatalog, makeTopic } from "../fixtures";

const D = "2026-11-28";
const catalog = makeCatalog([
  makeTopic("basics", { stage: 1 }),
  makeTopic("caching", { stage: 1, prerequisites: ["basics"] }),
  makeTopic("extra", { stage: 1, optional: true }),
  makeTopic("rate-limiter", { stage: 2, prerequisites: ["caching"] }),
]);
const ctx = (today = D) => ({ catalog, today });

/** Answer every activity in every unit of a topic and complete the units. */
function finishTopic(state: AppState, topicId: string, today = D): AppState {
  const topic = catalog.topicsById.get(topicId)!;
  for (const unit of topic.units) {
    for (const a of unit.activities)
      state = recordActivityAttempt(state, ctx(today), { topicId, unitId: unit.id, activityId: a.id, correct: true });
    state = completeUnit(state, ctx(today), { topicId, unitId: unit.id });
  }
  return state;
}

describe("empty state", () => {
  const s = createInitialState();
  it("has sensible defaults", () => {
    expect(s.xp.total).toBe(0);
    expect(s.settings).toEqual({ weeklyGoal: 3, gamification: true, motion: "system" });
  });
  it("recommends the first topic and reports zero progress", () => {
    expect(recommendedNext(s, catalog)?.id).toBe("basics");
    expect(nextStep(s, catalog)).toMatchObject({ kind: "recommended", topic: { id: "basics" }, unit: { id: "u1" } });
    expect(overallProgress(s, catalog)).toEqual({ completed: 0, total: 3, percent: 0 });
    expect(topicStatus(s, catalog.topicsById.get("basics")!)).toBe("not-started");
  });
});

describe("unit and topic completion", () => {
  it("won't complete a unit until every activity is answered", () => {
    let s = createInitialState();
    s = completeUnit(s, ctx(), { topicId: "basics", unitId: "u2" });
    expect(s.units).toEqual({});
    s = recordActivityAttempt(s, ctx(), { topicId: "basics", unitId: "u2", activityId: "q1", correct: false });
    s = completeUnit(s, ctx(), { topicId: "basics", unitId: "u2" });
    expect(s.units).toEqual({});
  });

  it("completes a unit when all answered, even if some were wrong (retries allowed)", () => {
    let s = createInitialState();
    s = recordActivityAttempt(s, ctx(), { topicId: "basics", unitId: "u1", activityId: "q1", correct: false });
    s = recordActivityAttempt(s, ctx(), { topicId: "basics", unitId: "u1", activityId: "q1", correct: true });
    s = completeUnit(s, ctx(), { topicId: "basics", unitId: "u1" });
    expect(s.units["basics/u1"]).toEqual({ completedOn: D });
    expect(s.activities["basics/u1/q1"]).toMatchObject({ attempts: 2, firstCorrectOn: D, lastCorrect: true });
    expect(topicStatus(s, catalog.topicsById.get("basics")!)).toBe("in-progress");
    expect(nextStep(s, catalog)).toMatchObject({ topic: { id: "basics" }, unit: { id: "u2" } });
  });

  it("completing the last unit completes the topic and schedules review at D+3", () => {
    const s = finishTopic(createInitialState(), "basics");
    expect(s.topics.basics).toEqual({ completedOn: D });
    expect(s.revisions.basics).toMatchObject({ step: 0, dueDate: addDays(D, 3), status: "scheduled" });
    expect(topicProgress(s, catalog.topicsById.get("basics")!)).toMatchObject({ complete: true, remainingMinutes: 0 });
  });

  it("topic completion is permanent when content later adds a unit", () => {
    const s = finishTopic(createInitialState(), "basics");
    const t = makeTopic("basics", { stage: 1 });
    const grown = makeCatalog([
      { ...t, units: [...t.units, { ...t.units[0], id: "u3", estimatedMinutes: 4 }] },
    ]).topicsById.get("basics")!;
    expect(topicProgress(s, grown)).toMatchObject({ complete: true, newUnits: 1, remainingMinutes: 4 });
    expect(topicStatus(s, grown)).toBe("complete");
  });

  it("ignores unknown topics/units", () => {
    const s = createInitialState();
    expect(completeUnit(s, ctx(), { topicId: "nope", unitId: "u1" })).toBe(s);
  });
});

describe("XP is idempotent and only for finishing things", () => {
  it("pays once per activity, unit and topic", () => {
    let s = finishTopic(createInitialState(), "basics");
    // 3 activities (u1:q1, u2:q1, u2:q2), 2 units, 1 topic
    const expected = 3 * XP_RULES.activityFirstCompletion + 2 * XP_RULES.unitCompletion + XP_RULES.topicCompletion;
    expect(s.xp.total).toBe(expected);
    s = finishTopic(s, "basics"); // repeat everything
    expect(s.xp.total).toBe(expected);
  });

  it("retrying an activity gives no extra XP", () => {
    let s = createInitialState();
    for (let i = 0; i < 5; i++)
      s = recordActivityAttempt(s, ctx(), { topicId: "basics", unitId: "u1", activityId: "q1", correct: false });
    expect(s.xp.total).toBe(XP_RULES.activityFirstCompletion);
  });

  it("reviews pay XP; snoozes don't", () => {
    let s = finishTopic(createInitialState(), "basics");
    const base = s.xp.total;
    s = recordReview(s, ctx(addDays(D, 3)), { topicId: "basics", outcome: "snooze" });
    expect(s.xp.total).toBe(base);
    s = recordReview(s, ctx(addDays(D, 4)), { topicId: "basics", outcome: "remembered" });
    expect(s.xp.total).toBe(base + XP_RULES.reviewCompleted);
    expect(s.revisions.basics).toMatchObject({ step: 1, dueDate: addDays(D, 11) });
  });
});

describe("badges", () => {
  it("earns first-lesson, first-topic, first-review, stage-complete at the right moments", () => {
    let s = createInitialState();
    s = recordActivityAttempt(s, ctx(), { topicId: "basics", unitId: "u1", activityId: "q1", correct: true });
    expect(s.badges).toEqual({});
    s = completeUnit(s, ctx(), { topicId: "basics", unitId: "u1" });
    expect(Object.keys(s.badges)).toEqual(["first-lesson"]);
    s = finishTopic(s, "basics");
    expect(s.badges["first-topic"]).toBeDefined();
    expect(s.badges["stage-complete"]).toBeUndefined();
    s = finishTopic(s, "caching");
    // Stage 1 complete without the optional "extra" topic.
    expect(s.badges["stage-complete"]).toEqual({ earnedOn: D });
    expect(stageProgress(s, catalog, 1)).toMatchObject({ completed: 2, total: 2, optionalTotal: 1, complete: true });
    expect(stageProgress(s, catalog, 1).display).toEqual({ done: 2, of: 2, optional: false });
    s = recordReview(s, ctx(addDays(D, 3)), { topicId: "basics", outcome: "snooze" });
    expect(s.badges["first-review"]).toBeUndefined();
    s = recordReview(s, ctx(addDays(D, 4)), { topicId: "basics", outcome: "again" });
    expect(s.badges["first-review"]).toBeDefined();
  });
});

describe("recommendations", () => {
  it("flags missing prerequisites without locking", () => {
    const s = createInitialState();
    expect(missingPrerequisites(s, catalog.topicsById.get("rate-limiter")!)).toEqual(["caching"]);
  });

  it("recommends the next required topic whose prerequisites are done, before optional ones", () => {
    let s = finishTopic(createInitialState(), "basics");
    expect(recommendedNext(s, catalog)?.id).toBe("caching");
    s = finishTopic(s, "caching");
    expect(recommendedNext(s, catalog)?.id).toBe("rate-limiter");
    s = finishTopic(s, "rate-limiter");
    expect(recommendedNext(s, catalog)?.id).toBe("extra");
    s = finishTopic(s, "extra");
    expect(recommendedNext(s, catalog)).toBeNull();
    expect(nextStep(s, catalog)).toBeNull();
  });

  it("resumes an unfinished unit the learner was in, even out of path order", () => {
    let s = createInitialState();
    s = recordActivityAttempt(s, ctx(), { topicId: "rate-limiter", unitId: "u2", activityId: "q1", correct: true });
    expect(nextStep(s, catalog)).toMatchObject({ kind: "resume", topic: { id: "rate-limiter" }, unit: { id: "u2" } });
  });
});

describe("weekly goal", () => {
  it("counts distinct study days in the current Mon–Sun week", () => {
    let s = createInitialState();
    for (const day of ["2026-11-22", "2026-11-23", "2026-11-23", "2026-11-25"]) s = finishTopic(s, "basics", day);
    // 22nd is the previous Sunday; 23rd counted once.
    expect(weeklyProgress(s, "2026-11-28")).toEqual({ days: 2, goal: 3, enabled: true, met: false });
  });

  it("can be turned off", () => {
    const s = { ...createInitialState(), settings: { weeklyGoal: 0, gamification: true, motion: "system" as const } };
    expect(weeklyProgress(s, D)).toMatchObject({ enabled: false, met: false });
  });
});

describe("weekly streak", () => {
  // 2026-11-28 is a Saturday; its week starts Monday 2026-11-23.
  const withDays = (days: string[], goal = 2): AppState => {
    const s = createInitialState();
    return { ...s, studyDays: days, settings: { ...s.settings, weeklyGoal: goal } };
  };

  it("counts consecutive met weeks; an unfinished current week doesn't break it", () => {
    const s = withDays(["2026-11-09", "2026-11-10", "2026-11-16", "2026-11-18", "2026-11-24"]);
    expect(weekStreak(s, "2026-11-28")).toBe(2);
  });

  it("includes the current week once it's met, and stops at a missed week", () => {
    const s = withDays(["2026-11-02", "2026-11-03", "2026-11-17", "2026-11-18", "2026-11-23", "2026-11-25"]);
    expect(weekStreak(s, "2026-11-28")).toBe(2);
  });

  it("is zero with no goal or no met weeks", () => {
    expect(weekStreak(withDays(["2026-11-23", "2026-11-24"], 0), "2026-11-28")).toBe(0);
    expect(weekStreak(withDays(["2026-11-23"]), "2026-11-28")).toBe(0);
  });
});

describe("stage display", () => {
  it("shows optional topics for an all-optional stage instead of 0/0", () => {
    const c = makeCatalog([{ ...makeTopic("deep"), stage: 5, optional: true }, { ...makeTopic("deeper"), stage: 5, optional: true }]);
    const s: AppState = { ...createInitialState(), topics: { deep: { completedOn: "2026-11-28" } } };
    expect(stageProgress(s, c, 5)).toMatchObject({ total: 0, complete: false, display: { done: 1, of: 2, optional: true } });
  });
});
