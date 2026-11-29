import type { Catalog } from "@/content/catalog";
import type { Topic, Unit } from "@/content/schema";
import { activityKey, unitKey } from "./keys";
import type { AppState } from "./state";

export type TopicStatus = "not-started" | "in-progress" | "complete";

export function isUnitComplete(state: AppState, topicId: string, unitId: string) {
  return unitKey(topicId, unitId) in state.units;
}

/** A unit can be completed once every activity in it has been answered at least once. */
export function areUnitActivitiesAnswered(state: AppState, topicId: string, unit: Unit) {
  return unit.activities.every((a) => activityKey(topicId, unit.id, a.id) in state.activities);
}

export function areAllUnitsComplete(state: AppState, topic: Topic) {
  return topic.units.every((u) => isUnitComplete(state, topic.id, u.id));
}

export function topicProgress(state: AppState, topic: Topic) {
  const incomplete = topic.units.filter((u) => !isUnitComplete(state, topic.id, u.id));
  const complete = topic.id in state.topics;
  return {
    completedUnits: topic.units.length - incomplete.length,
    totalUnits: topic.units.length,
    complete,
    /** Units added to content after the topic was completed. */
    newUnits: complete ? incomplete.length : 0,
    remainingMinutes: incomplete.reduce((sum, u) => sum + u.estimatedMinutes, 0),
    totalMinutes: topic.units.reduce((sum, u) => sum + u.estimatedMinutes, 0),
  };
}

export function topicStatus(state: AppState, topic: Topic): TopicStatus {
  if (topic.id in state.topics) return "complete";
  const started = topic.units.some((u) => isUnitComplete(state, topic.id, u.id));
  return started ? "in-progress" : "not-started";
}

/** Stage completion counts required topics only; optional topics never block it. */
export function stageProgress(state: AppState, catalog: Catalog, stageId: number) {
  const topics = catalog.topics.filter((t) => t.stage === stageId);
  const required = topics.filter((t) => !t.optional);
  const completed = required.filter((t) => t.id in state.topics).length;
  const optionalCompleted = topics.filter((t) => t.optional && t.id in state.topics).length;
  const optionalTotal = topics.length - required.length;
  return {
    completed,
    total: required.length,
    optionalCompleted,
    optionalTotal,
    complete: required.length > 0 && completed === required.length,
    /** What to show: required topics, or the optional ones for an all-optional stage (never "0/0"). */
    display: required.length
      ? { done: completed, of: required.length, optional: false }
      : { done: optionalCompleted, of: optionalTotal, optional: true },
  };
}

export function overallProgress(state: AppState, catalog: Catalog) {
  const required = catalog.topics.filter((t) => !t.optional);
  const completed = required.filter((t) => t.id in state.topics).length;
  return {
    completed,
    total: required.length,
    percent: required.length ? Math.round((completed / required.length) * 100) : 0,
  };
}
