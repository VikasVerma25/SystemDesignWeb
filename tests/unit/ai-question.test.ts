import { describe, expect, it } from "vitest";
import {
  AI_QUESTION_GAP_MS,
  aiQuestionXp,
  askAiQuestion,
  eligibleTopics,
  pickTopics,
  skipAiQuestion,
  submitAiAnswer,
} from "@/lib/domain/ai-question";
import { createInitialState, type AppState } from "@/lib/domain/state";
import { XP_RULES } from "@/lib/domain/xp";
import { makeCatalog, makeTopic } from "../fixtures";

const D = "2026-12-04";
const T0 = new Date("2026-12-04T10:00:00.000Z");
const catalog = makeCatalog(["a", "b", "how-to-use"].map((id) => makeTopic(id)));
const ctx = { catalog, today: D };
const withTopics = (...ids: string[]): AppState => ({
  ...createInitialState(),
  topics: Object.fromEntries(ids.map((id) => [id, { completedOn: D }])),
});
const ask = (s: AppState, topicIds: string[], id = "q1") =>
  askAiQuestion(s, { id, question: "Design X?", topicIds, now: T0.toISOString() });
const answer = (s: AppState, score: number, id = "q1") =>
  submitAiAnswer(s, ctx, { id, answer: "My answer", score, justification: "Because", modelAnswer: "Model", now: T0.toISOString() });

describe("AI interview question", () => {
  it("asks nothing until a technical topic is completed", () => {
    expect(eligibleTopics(createInitialState(), catalog, T0)).toEqual([]);
    expect(eligibleTopics(withTopics("how-to-use"), catalog, T0)).toEqual([]);
    expect(eligibleTopics(withTopics("a", "how-to-use"), catalog, T0)).toEqual(["a"]);
  });

  it("keeps one question open until it is answered", () => {
    let s = ask(withTopics("a", "b"), ["a"]);
    expect(eligibleTopics(s, catalog, T0)).toEqual([]);
    s = ask(s, ["b"], "q2");
    expect(s.aiQuestion.current?.id).toBe("q1");
  });

  it("waits 30 minutes after an answer and skips the last question's topics", () => {
    const s = answer(ask(withTopics("a", "b"), ["a"]), 7);
    expect(s.aiQuestion.current).toBeNull();
    expect(eligibleTopics(s, catalog, new Date(T0.getTime() + AI_QUESTION_GAP_MS - 1))).toEqual([]);
    expect(eligibleTopics(s, catalog, new Date(T0.getTime() + AI_QUESTION_GAP_MS))).toEqual(["b"]);
  });

  it("does not ask again when the only completed topic was the last one", () => {
    const s = answer(ask(withTopics("a"), ["a"]), 5);
    expect(eligibleTopics(s, catalog, new Date(T0.getTime() + 2 * AI_QUESTION_GAP_MS))).toEqual([]);
  });

  it("awards XP once, scaled by score", () => {
    let s = answer(ask(withTopics("a"), ["a"]), 10);
    expect(s.xp.total).toBe(XP_RULES.aiQuestionMax);
    s = answer(s, 10);
    expect(s.xp.total).toBe(XP_RULES.aiQuestionMax);
    expect(aiQuestionXp(5)).toBe(15);
    expect(aiQuestionXp(0)).toBe(0);
  });

  it("ignores answers to a question that isn't open and clamps scores", () => {
    const open = ask(withTopics("a"), ["a"]);
    expect(answer(open, 7, "other")).toBe(open);
    expect(answer(open, 42).aiQuestion.last?.score).toBe(10);
  });

  it("skipping shows the model answer for 0 XP and still starts the gap", () => {
    const open = ask(withTopics("a", "b"), ["a"]);
    const s = skipAiQuestion(open, { id: "q1", modelAnswer: "Model", now: T0.toISOString() });
    expect(s.aiQuestion.current).toBeNull();
    expect(s.aiQuestion.last).toMatchObject({ skipped: true, score: 0, modelAnswer: "Model" });
    expect(s.xp.total).toBe(0);
    expect(eligibleTopics(s, catalog, new Date(T0.getTime() + 1))).toEqual([]);
    expect(eligibleTopics(s, catalog, new Date(T0.getTime() + AI_QUESTION_GAP_MS))).toEqual(["b"]);
    expect(skipAiQuestion(open, { id: "other", modelAnswer: "M", now: T0.toISOString() })).toBe(open);
  });

  it("picks one or two distinct topics", () => {
    expect(pickTopics(["a", "b", "c"], () => 0.9)).toEqual(["c"]);
    expect(pickTopics(["a", "b", "c"], () => 0)).toEqual(["a", "b"]);
    expect(pickTopics(["a"], () => 0)).toEqual(["a"]);
  });
});
