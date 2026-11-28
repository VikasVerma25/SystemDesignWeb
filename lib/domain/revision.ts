import { addDays, type LocalDate } from "./dates";

/**
 * Review intervals in days. Review 1 is counted from topic completion; each later
 * review is counted from the day the previous one was actually done, so a late
 * review pushes the rest of the schedule forward. Append to extend the schedule.
 */
export const REVIEW_INTERVALS = [3, 7, 30] as const;

export type ReviewOutcome = "remembered" | "again" | "snooze";

export type ReviewHistoryEntry = { date: LocalDate; step: number; outcome: ReviewOutcome };

export type RevisionItem = {
  topicId: string;
  /** Index into REVIEW_INTERVALS of the review that is currently scheduled. */
  step: number;
  /** null once mastered. */
  dueDate: LocalDate | null;
  status: "scheduled" | "mastered";
  history: ReviewHistoryEntry[];
};

export function scheduleOnCompletion(topicId: string, completedOn: LocalDate): RevisionItem {
  return { topicId, step: 0, dueDate: addDays(completedOn, REVIEW_INTERVALS[0]), status: "scheduled", history: [] };
}

/**
 * - remembered: advance a step; the next review is due N days after today. Past the last step -> mastered.
 * - again / snooze: same step, due tomorrow. Nothing is ever dropped.
 */
export function applyOutcome(item: RevisionItem, outcome: ReviewOutcome, today: LocalDate): RevisionItem {
  if (item.status === "mastered") return item;
  const history = [...item.history, { date: today, step: item.step, outcome }];

  if (outcome !== "remembered") return { ...item, dueDate: addDays(today, 1), history };

  const next = item.step + 1;
  if (next >= REVIEW_INTERVALS.length) return { ...item, step: next, dueDate: null, status: "mastered", history };
  return { ...item, step: next, dueDate: addDays(today, REVIEW_INTERVALS[next]), history };
}

export function isDue(item: RevisionItem, today: LocalDate): boolean {
  return item.status === "scheduled" && item.dueDate !== null && item.dueDate <= today;
}

/** Due items, most overdue first. */
export function getDue(items: Iterable<RevisionItem>, today: LocalDate): RevisionItem[] {
  return [...items].filter((i) => isDue(i, today)).sort(byDueDate);
}

/** Scheduled but not yet due, soonest first. */
export function getUpcoming(items: Iterable<RevisionItem>, today: LocalDate): RevisionItem[] {
  return [...items].filter((i) => i.status === "scheduled" && !isDue(i, today)).sort(byDueDate);
}

export function getMastered(items: Iterable<RevisionItem>): RevisionItem[] {
  return [...items].filter((i) => i.status === "mastered");
}

const byDueDate = (a: RevisionItem, b: RevisionItem) => (a.dueDate ?? "").localeCompare(b.dueDate ?? "");
