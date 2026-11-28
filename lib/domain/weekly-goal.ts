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
