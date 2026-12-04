import type { AppState } from "./state";

/** All XP rules in one place. XP is paid for finishing things, never per click or per correct answer. */
export const XP_RULES = {
  activityFirstCompletion: 5,
  unitCompletion: 20,
  topicCompletion: 50,
  reviewCompleted: 10,
  interviewSubmission: 50,
  /** Paid at a 10/10 score; scales linearly with the AI interviewer's score. */
  aiQuestionMax: 30,
} as const;

/** Idempotent: each award key pays out at most once. */
export function awardXp(state: AppState, key: string, amount: number): AppState {
  if (key in state.xp.awarded) return state;
  return { ...state, xp: { total: state.xp.total + amount, awarded: { ...state.xp.awarded, [key]: amount } } };
}
