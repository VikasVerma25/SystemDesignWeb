import { describe, expect, it } from "vitest";
import type { RubricDimension } from "@/content/schema";
import {
  currentAttempt,
  getAttempts,
  hasAttemptedCore,
  revealSolution,
  rubricTotal,
  saveArchitecture,
  saveElapsed,
  saveNotes,
  skillAreas,
  startAttempt,
  submitAttempt,
} from "@/lib/domain/interview";
import { createInitialState, type AppState } from "@/lib/domain/state";
import { XP_RULES } from "@/lib/domain/xp";
import { makeCatalog, makeTopic } from "../fixtures";

const D = "2026-11-28";
const NOW = "2026-11-28T10:00:00.000Z";
const P = "url-shortener";
const ctx = { catalog: makeCatalog([makeTopic("a")]), today: D };
const rubric = (n: number) =>
  Object.fromEntries(
    ["communication", "requirements", "estimation", "architecture", "tradeoffs", "failure-handling"].map((d) => [d, n]),
  ) as Record<RubricDimension, number>;

const start = (s: AppState, id = "a1", timed = false) => startAttempt(s, { problemId: P, attemptId: id, timed, today: D, now: NOW });

describe("interview attempts", () => {
  it("starts one draft at a time", () => {
    let s = start(createInitialState());
    s = start(s, "a2");
    expect(getAttempts(s, P).map((a) => a.id)).toEqual(["a1"]);
    expect(currentAttempt(s, P)?.id).toBe("a1");
  });

  it("saves notes per step and records the update time", () => {
    let s = start(createInitialState());
    s = saveNotes(s, { problemId: P, attemptId: "a1", step: "requirements", text: "Shorten and redirect", now: "2026-11-28T10:05:00.000Z" });
    expect(currentAttempt(s, P)).toMatchObject({ notes: { requirements: "Shorten and redirect" }, updatedAt: "2026-11-28T10:05:00.000Z" });
  });

  it("drops edges to removed nodes when saving the architecture", () => {
    let s = start(createInitialState());
    s = saveArchitecture(s, {
      problemId: P,
      attemptId: "a1",
      now: NOW,
      architecture: {
        nodes: [{ id: "c", kind: "client", label: "Client" }],
        edges: [{ from: "c", to: "gone", label: "" }],
      },
    });
    expect(currentAttempt(s, P)?.architecture.edges).toEqual([]);
  });

  it("only counts as a real attempt with requirements and a design", () => {
    let s = start(createInitialState());
    expect(hasAttemptedCore(currentAttempt(s, P)!)).toBe(false);
    s = saveNotes(s, { problemId: P, attemptId: "a1", step: "requirements", text: "Users shorten URLs; redirects are fast.", now: NOW });
    expect(hasAttemptedCore(currentAttempt(s, P)!)).toBe(false);
    s = saveArchitecture(s, {
      problemId: P,
      attemptId: "a1",
      now: NOW,
      architecture: {
        nodes: [
          { id: "c", kind: "client", label: "Client" },
          { id: "w", kind: "service", label: "Web" },
        ],
        edges: [],
      },
    });
    expect(hasAttemptedCore(currentAttempt(s, P)!)).toBe(true);
  });

  it("submits once, awards XP once, and freezes the attempt", () => {
    let s = start(createInitialState());
    s = submitAttempt(s, ctx, { problemId: P, attemptId: "a1", rubric: rubric(2), now: NOW });
    const a = getAttempts(s, P)[0];
    expect(a).toMatchObject({ submittedOn: D });
    expect(rubricTotal(a)).toBe(12);
    expect(s.xp.total).toBe(XP_RULES.interviewSubmission);
    expect(s.badges["first-interview"]).toBeDefined();
    expect(currentAttempt(s, P)).toBeNull();

    const again = submitAttempt(s, ctx, { problemId: P, attemptId: "a1", rubric: rubric(4), now: NOW });
    expect(again).toBe(s);
    expect(saveNotes(s, { problemId: P, attemptId: "a1", step: "summary", text: "late edit", now: NOW })).toEqual(s);
  });

  it("rejects out-of-range rubric scores", () => {
    const s = start(createInitialState());
    expect(submitAttempt(s, ctx, { problemId: P, attemptId: "a1", rubric: rubric(5), now: NOW })).toBe(s);
  });

  it("earns 'improved-score' when beating a previous best", () => {
    let s = start(createInitialState());
    s = submitAttempt(s, ctx, { problemId: P, attemptId: "a1", rubric: rubric(2), now: NOW });
    s = start(s, "a2");
    s = submitAttempt(s, ctx, { problemId: P, attemptId: "a2", rubric: rubric(2), now: NOW });
    expect(s.badges["improved-score"]).toBeUndefined();
    s = start(s, "a3");
    s = submitAttempt(s, ctx, { problemId: P, attemptId: "a3", rubric: rubric(3), now: NOW });
    expect(s.badges["improved-score"]).toBeDefined();
    expect(s.xp.total).toBe(3 * XP_RULES.interviewSubmission);
  });

  it("keeps the largest elapsed time and remembers solution reveal", () => {
    let s = start(createInitialState(), "a1", true);
    s = saveElapsed(s, { problemId: P, attemptId: "a1", elapsedSec: 120 });
    s = saveElapsed(s, { problemId: P, attemptId: "a1", elapsedSec: 60 });
    s = revealSolution(s, { problemId: P, attemptId: "a1" });
    expect(currentAttempt(s, P)).toMatchObject({ elapsedSec: 120, solutionRevealed: true, timed: true });
  });
});

describe("skill areas", () => {
  it("averages each dimension over the latest rated attempt per problem", () => {
    let s = start(createInitialState());
    s = submitAttempt(s, ctx, { problemId: P, attemptId: "a1", rubric: rubric(1), now: NOW });
    s = start(s, "a2");
    s = submitAttempt(s, ctx, { problemId: P, attemptId: "a2", rubric: rubric(3), now: NOW });
    s = startAttempt(s, { problemId: "chat", attemptId: "c1", timed: false, today: D, now: NOW });
    s = submitAttempt(s, ctx, { problemId: "chat", attemptId: "c1", rubric: { ...rubric(2), estimation: 4 }, now: NOW });
    const areas = Object.fromEntries(skillAreas(s).map((a) => [a.dimension, a]));
    expect(areas.communication).toEqual({ dimension: "communication", score: 2.5, problems: 2 });
    expect(areas.estimation.score).toBe(3.5);
  });

  it("has no score before anything is rated", () => {
    expect(skillAreas(createInitialState()).every((a) => a.score === null && a.problems === 0)).toBe(true);
  });
});
