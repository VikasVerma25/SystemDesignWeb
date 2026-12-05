import type { Catalog } from "@/content/catalog";
import { evaluateBadges } from "./badges";
import type { LocalDate } from "./dates";
import { activityKey, unitKey } from "./keys";
import { areAllUnitsComplete, areUnitActivitiesAnswered } from "./progress";
import { applyOutcome, scheduleOnCompletion, type ReviewOutcome } from "./revision";
import type { AppState } from "./state";
import { recordStudyDay } from "./weekly-goal";
import { awardXp, XP_RULES } from "./xp";

/**
 * Every learner action is a pure (state, ctx, input) -> state function. XP, badges,
 * revision scheduling and study days are applied here so the UI never has to.
 */
export type ActionContext = { catalog: Catalog; today: LocalDate };

const finish = (state: AppState, ctx: ActionContext) =>
  evaluateBadges(recordStudyDay(state, ctx.today), ctx.catalog, ctx.today);

/** `correct` is null for activities without a right answer (short answer, self-assessed). */
export function recordActivityAttempt(
  state: AppState,
  ctx: ActionContext,
  input: { topicId: string; unitId: string; activityId: string; correct: boolean | null },
): AppState {
  const key = activityKey(input.topicId, input.unitId, input.activityId);
  const prev = state.activities[key];
  // Done = answered correctly, or answered at all when there is no right answer (firstCorrectOn null).
  const done = prev !== undefined && prev.firstCorrectOn !== undefined;
  const firstCorrectOn =
    input.correct === null ? null : (prev?.firstCorrectOn ?? (input.correct ? ctx.today : undefined));

  let next: AppState = {
    ...state,
    activities: {
      ...state.activities,
      [key]: {
        attempts: (prev?.attempts ?? 0) + (done ? 0 : 1),
        completedOn: prev?.completedOn ?? ctx.today,
        firstCorrectOn,
        lastCorrect: input.correct,
      },
    },
    resume: { topicId: input.topicId, unitId: input.unitId },
  };
  next = awardXp(next, `activity:${key}`, XP_RULES.activityFirstCompletion);
  return finish(next, ctx);
}

/**
 * Marks a unit complete (only if every activity has been answered). Completing the
 * last unit completes the topic and schedules its first review.
 */
export function completeUnit(state: AppState, ctx: ActionContext, input: { topicId: string; unitId: string }) {
  const topic = ctx.catalog.topicsById.get(input.topicId);
  const unit = topic?.units.find((u) => u.id === input.unitId);
  if (!topic || !unit || !areUnitActivitiesAnswered(state, topic.id, unit)) return state;

  const key = unitKey(topic.id, unit.id);
  let next: AppState = state.units[key] ? state : { ...state, units: { ...state.units, [key]: { completedOn: ctx.today } } };
  next = awardXp(next, `unit:${key}`, XP_RULES.unitCompletion);

  if (!(topic.id in next.topics) && areAllUnitsComplete(next, topic)) {
    next = {
      ...next,
      topics: { ...next.topics, [topic.id]: { completedOn: ctx.today } },
      revisions: next.revisions[topic.id]
        ? next.revisions
        : { ...next.revisions, [topic.id]: scheduleOnCompletion(topic.id, ctx.today) },
    };
    next = awardXp(next, `topic:${topic.id}`, XP_RULES.topicCompletion);
  }
  return finish(next, ctx);
}

export function recordReview(
  state: AppState,
  ctx: ActionContext,
  input: { topicId: string; outcome: ReviewOutcome },
): AppState {
  const item = state.revisions[input.topicId];
  if (!item || item.status === "mastered") return state;

  const updated = applyOutcome(item, input.outcome, ctx.today);
  let next: AppState = { ...state, revisions: { ...state.revisions, [input.topicId]: updated } };
  // Snoozing is not a review; remembered/again both are real recall effort.
  if (input.outcome !== "snooze")
    next = awardXp(next, `review:${input.topicId}:${updated.history.length}`, XP_RULES.reviewCompleted);
  return input.outcome === "snooze" ? next : finish(next, ctx);
}

export function setResume(state: AppState, input: { topicId: string; unitId: string }): AppState {
  const r = state.resume;
  return r?.topicId === input.topicId && r.unitId === input.unitId ? state : { ...state, resume: input };
}

export function updateSettings(state: AppState, patch: Partial<AppState["settings"]>): AppState {
  return { ...state, settings: { ...state.settings, ...patch } };
}
