import type { Catalog } from "@/content/catalog";
import type { ActionContext } from "./actions";
import { evaluateBadges } from "./badges";
import type { AppState } from "./state";
import { recordStudyDay } from "./weekly-goal";
import { awardXp, XP_RULES } from "./xp";

/** Minimum wait between submitting an answer and the next question. */
export const AI_QUESTION_GAP_MS = 30 * 60_000;

/** Orientation and interview-process topics: nothing technical to ask about. */
const NON_TECHNICAL = new Set(["what-is-system-design", "how-to-use", "interview-framework", "timed-mocks"]);

/**
 * Completed technical topics a new question may draw on, or [] when no question
 * should be prepared now: one is already open, the 30-minute gap hasn't passed,
 * or the only completed topics were used by the last question.
 */
export function eligibleTopics(state: AppState, catalog: Catalog, now: Date): string[] {
  const { current, last } = state.aiQuestion;
  if (current) return [];
  if (last && now.getTime() - Date.parse(last.submittedAt) < AI_QUESTION_GAP_MS) return [];
  const used = new Set(last?.topicIds ?? []);
  return Object.keys(state.topics).filter((id) => catalog.topicsById.has(id) && !NON_TECHNICAL.has(id) && !used.has(id));
}

/** One topic, or two mixed into one question about half the time. */
export function pickTopics(ids: string[], rand: () => number = Math.random): string[] {
  const pool = [...ids];
  const first = pool.splice(Math.floor(rand() * pool.length), 1);
  return pool.length && rand() < 0.5 ? [...first, pool[Math.floor(rand() * pool.length)]] : first;
}

export const aiQuestionXp = (score: number) => Math.round((score / 10) * XP_RULES.aiQuestionMax);

/** No-op if a question is already open (e.g. another tab prepared one first). */
export function askAiQuestion(
  state: AppState,
  input: { id: string; question: string; topicIds: string[]; now: string },
): AppState {
  if (state.aiQuestion.current) return state;
  const current = { id: input.id, question: input.question, topicIds: input.topicIds, askedAt: input.now };
  return { ...state, aiQuestion: { ...state.aiQuestion, current } };
}

export function submitAiAnswer(
  state: AppState,
  ctx: ActionContext,
  input: { id: string; answer: string; score: number; justification: string; modelAnswer: string; now: string },
): AppState {
  const current = state.aiQuestion.current;
  if (!current || current.id !== input.id) return state;
  const score = Math.min(10, Math.max(0, Math.round(input.score)));
  const { answer, justification, modelAnswer, now } = input;
  let next: AppState = {
    ...state,
    aiQuestion: {
      current: null,
      last: { ...current, answer, score, justification, modelAnswer, skipped: false, submittedAt: now },
    },
  };
  next = awardXp(next, `ai-question:${current.id}`, aiQuestionXp(score));
  return evaluateBadges(recordStudyDay(next, ctx.today), ctx.catalog, ctx.today);
}

/**
 * "I don't know": closes the question with the model answer, ungraded and 0 XP.
 * Counts like an answer for the 30-minute gap and the "not the same topics" rule.
 */
export function skipAiQuestion(state: AppState, input: { id: string; modelAnswer: string; now: string }): AppState {
  const current = state.aiQuestion.current;
  if (!current || current.id !== input.id) return state;
  const last = { ...current, answer: "", score: 0, justification: "", modelAnswer: input.modelAnswer, skipped: true, submittedAt: input.now };
  return { ...state, aiQuestion: { current: null, last } };
}
