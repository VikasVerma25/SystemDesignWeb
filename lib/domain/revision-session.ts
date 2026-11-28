import type { Catalog } from "@/content/catalog";
import type { LocalDate } from "./dates";
import { getDue, getMastered, getUpcoming, type RevisionItem } from "./revision";
import type { AppState } from "./state";

/** Keep sessions short; anything beyond stays due for next time (never dropped). */
export const SESSION_SIZE = 5;
/** Rough time per topic review, for the dashboard estimate. */
export const MINUTES_PER_REVIEW = 3;

/** Only items whose topic still exists in the course content. */
function known(state: AppState, catalog: Catalog): RevisionItem[] {
  return Object.values(state.revisions).filter((r) => catalog.topicsById.has(r.topicId));
}

export function revisionOverview(state: AppState, catalog: Catalog, today: LocalDate) {
  const items = known(state, catalog);
  return { due: getDue(items, today), upcoming: getUpcoming(items, today), mastered: getMastered(items) };
}

/**
 * Topic ids for a review session: one requested topic (if it has an active review),
 * otherwise the most overdue due items, capped at SESSION_SIZE.
 */
export function buildSessionQueue(state: AppState, catalog: Catalog, today: LocalDate, topicId?: string | null): string[] {
  if (topicId) {
    const item = state.revisions[topicId];
    return item && item.status === "scheduled" && catalog.topicsById.has(topicId) ? [topicId] : [];
  }
  return revisionOverview(state, catalog, today)
    .due.slice(0, SESSION_SIZE)
    .map((i) => i.topicId);
}
