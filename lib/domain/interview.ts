import { RUBRIC_DIMENSIONS, type ArchitectureDiagram, type InterviewStep, type RubricDimension } from "@/content/schema";
import type { ActionContext } from "./actions";
import { evaluateBadges } from "./badges";
import type { LocalDate } from "./dates";
import type { AppState, InterviewAttempt } from "./state";
import { recordStudyDay } from "./weekly-goal";
import { awardXp, XP_RULES } from "./xp";

export const TIMED_MINUTES = 45;

export function getAttempts(state: AppState, problemId: string): InterviewAttempt[] {
  return state.interview[problemId]?.attempts ?? [];
}

/** The attempt being worked on: the latest one that isn't submitted. */
export function currentAttempt(state: AppState, problemId: string): InterviewAttempt | null {
  const last = getAttempts(state, problemId).at(-1);
  return last && !last.submittedOn ? last : null;
}

export function rubricTotal(a: InterviewAttempt): number | null {
  return a.rubric ? Object.values(a.rubric).reduce((s, n) => s + n, 0) : null;
}

/**
 * Skill areas from self-assessment: for each rubric dimension, the average score (1–4)
 * of the latest submitted, rated attempt on each problem. Null when nothing is rated.
 */
export function skillAreas(state: AppState): { dimension: RubricDimension; score: number | null; problems: number }[] {
  const latest = Object.values(state.interview)
    .map((p) => p.attempts.filter((a) => a.submittedOn && a.rubric).at(-1)?.rubric)
    .filter((r) => r !== undefined);
  return RUBRIC_DIMENSIONS.map((dimension) => {
    const scores = latest.map((r) => r[dimension]).filter((n) => typeof n === "number");
    return { dimension, score: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null, problems: scores.length };
  });
}

/** Has the learner made a real attempt at the steps that matter before seeing the answer? */
export function hasAttemptedCore(a: InterviewAttempt): boolean {
  const filled = (s: InterviewStep) => (a.notes[s] ?? "").trim().length >= 20;
  return filled("requirements") && (filled("high-level-design") || a.architecture.nodes.length >= 2);
}

function updateAttempt(
  state: AppState,
  problemId: string,
  attemptId: string,
  fn: (a: InterviewAttempt) => InterviewAttempt,
): AppState {
  const attempts = getAttempts(state, problemId);
  if (!attempts.some((a) => a.id === attemptId)) return state;
  return {
    ...state,
    interview: { ...state.interview, [problemId]: { attempts: attempts.map((a) => (a.id === attemptId ? fn(a) : a)) } },
  };
}

export function startAttempt(
  state: AppState,
  input: { problemId: string; attemptId: string; timed: boolean; today: LocalDate; now: string },
): AppState {
  if (currentAttempt(state, input.problemId)) return state; // one draft at a time
  const attempt: InterviewAttempt = {
    id: input.attemptId,
    startedOn: input.today,
    updatedAt: input.now,
    timed: input.timed,
    elapsedSec: 0,
    notes: {},
    architecture: { nodes: [], edges: [] },
    solutionRevealed: false,
  };
  return {
    ...state,
    interview: { ...state.interview, [input.problemId]: { attempts: [...getAttempts(state, input.problemId), attempt] } },
  };
}

export function saveNotes(
  state: AppState,
  input: { problemId: string; attemptId: string; step: InterviewStep; text: string; now: string },
): AppState {
  return updateAttempt(state, input.problemId, input.attemptId, (a) =>
    a.submittedOn ? a : { ...a, notes: { ...a.notes, [input.step]: input.text }, updatedAt: input.now },
  );
}

export function saveArchitecture(
  state: AppState,
  input: { problemId: string; attemptId: string; architecture: ArchitectureDiagram; now: string },
): AppState {
  // Drop edges pointing at removed nodes so the saved diagram is always valid.
  const ids = new Set(input.architecture.nodes.map((n) => n.id));
  const architecture = { ...input.architecture, edges: input.architecture.edges.filter((e) => ids.has(e.from) && ids.has(e.to)) };
  return updateAttempt(state, input.problemId, input.attemptId, (a) =>
    a.submittedOn ? a : { ...a, architecture, updatedAt: input.now },
  );
}

export function saveElapsed(state: AppState, input: { problemId: string; attemptId: string; elapsedSec: number }): AppState {
  return updateAttempt(state, input.problemId, input.attemptId, (a) => ({ ...a, elapsedSec: Math.max(a.elapsedSec, input.elapsedSec) }));
}

export function revealSolution(state: AppState, input: { problemId: string; attemptId: string }): AppState {
  return updateAttempt(state, input.problemId, input.attemptId, (a) => ({ ...a, solutionRevealed: true }));
}

/** Submit with a self-assessment (1–4 per dimension). Awards XP once and evaluates badges. */
export function submitAttempt(
  state: AppState,
  ctx: ActionContext,
  input: { problemId: string; attemptId: string; rubric: Record<RubricDimension, number>; now: string },
): AppState {
  const attempt = getAttempts(state, input.problemId).find((a) => a.id === input.attemptId);
  if (!attempt || attempt.submittedOn) return state;
  if (Object.values(input.rubric).some((n) => !Number.isInteger(n) || n < 1 || n > 4)) return state;

  let next = updateAttempt(state, input.problemId, input.attemptId, (a) => ({
    ...a,
    rubric: input.rubric,
    submittedOn: ctx.today,
    updatedAt: input.now,
  }));
  next = awardXp(next, `interview:${input.problemId}:${input.attemptId}`, XP_RULES.interviewSubmission);
  return evaluateBadges(recordStudyDay(next, ctx.today), ctx.catalog, ctx.today);
}
