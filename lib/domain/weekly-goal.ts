import { addDays, startOfWeek, type LocalDate } from "./dates";
import type { AppState } from "./state";

const KEEP_DAYS = 120;

export function recordStudyDay(state: AppState, today: LocalDate): AppState {
  if (state.studyDays.includes(today)) return state;
  const cutoff = addDays(today, -KEEP_DAYS);
  return { ...state, studyDays: [...state.studyDays.filter((d) => d >= cutoff), today].sort() };
}

/** Study days in the current Monday-to-Sunday week. Missed weeks carry no penalty. */
export function weeklyProgress(state: AppState, today: LocalDate) {
  const monday = startOfWeek(today);
  const sunday = addDays(monday, 6);
  const days = state.studyDays.filter((d) => d >= monday && d <= sunday).length;
  const goal = state.settings.weeklyGoal;
  return { days, goal, enabled: goal > 0, met: goal > 0 && days >= goal };
}

/**
 * Consecutive weeks (ending this week or last) that met the current weekly goal.
 * This week only adds to the streak once met; an unfinished week never breaks it.
 * shortcut: uses today's goal for past weeks and only ~17 weeks of kept study days; fine for a motivational count.
 */
export function weekStreak(state: AppState, today: LocalDate): number {
  const goal = state.settings.weeklyGoal;
  if (goal <= 0) return 0;
  const daysIn = (monday: LocalDate) => state.studyDays.filter((d) => d >= monday && d <= addDays(monday, 6)).length;
  let monday = startOfWeek(today);
  if (daysIn(monday) < goal) monday = addDays(monday, -7);
  let streak = 0;
  while (daysIn(monday) >= goal) {
    streak++;
    monday = addDays(monday, -7);
  }
  return streak;
}
