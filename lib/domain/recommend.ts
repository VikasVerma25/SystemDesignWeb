import type { Catalog } from "@/content/catalog";
import type { Topic, Unit } from "@/content/schema";
import { isUnitComplete } from "./progress";
import type { AppState } from "./state";

/** Prerequisites not yet completed. A soft hint only: nothing is ever locked. */
export function missingPrerequisites(state: AppState, topic: Topic): string[] {
  return topic.prerequisites.filter((p) => !(p in state.topics));
}

/**
 * First incomplete topic in path order whose prerequisites are all complete.
 * Required topics are preferred over optional ones.
 */
export function recommendedNext(state: AppState, catalog: Catalog): Topic | null {
  const incomplete = catalog.topics.filter((t) => !(t.id in state.topics));
  const ready = incomplete.filter((t) => missingPrerequisites(state, t).length === 0);
  return ready.find((t) => !t.optional) ?? ready[0] ?? incomplete[0] ?? null;
}

export function firstIncompleteUnit(state: AppState, topic: Topic): Unit | null {
  return topic.units.find((u) => !isUnitComplete(state, topic.id, u.id)) ?? null;
}

export type NextStep = { kind: "resume" | "recommended"; topic: Topic; unit: Unit };

/** "Continue where you left off" if that unit is unfinished, otherwise the recommended next unit. */
export function nextStep(state: AppState, catalog: Catalog): NextStep | null {
  const resume = state.resume;
  if (resume) {
    const topic = catalog.topicsById.get(resume.topicId);
    const unit = topic?.units.find((u) => u.id === resume.unitId);
    if (topic && unit && !isUnitComplete(state, topic.id, unit.id)) return { kind: "resume", topic, unit };
  }
  const topic = recommendedNext(state, catalog);
  const unit = topic && firstIncompleteUnit(state, topic);
  return topic && unit ? { kind: "recommended", topic, unit } : null;
}
