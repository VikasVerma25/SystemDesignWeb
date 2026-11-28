import { buildCatalog, type CatalogInput } from "@/content/catalog";
import type { TopicInput } from "@/content/schema";
import { stages } from "@/content/stages";

const opt = (id: string, correct: boolean) => ({ id, text: `Option ${id}`, correct, explanation: `Why ${id}` });

export function mcq(id: string) {
  return {
    id,
    type: "mcq" as const,
    prompt: "Pick one",
    hints: ["Hint one", "Hint two"] as [string, string],
    solution: "Because.",
    options: [opt("a", true), opt("b", false)],
  };
}

export function makeTopic(id: string, overrides: Partial<TopicInput> = {}): TopicInput {
  return {
    id,
    title: `Topic ${id}`,
    stage: 1,
    summary: "Summary",
    level: "beginner",
    objectives: ["Learn it"],
    units: [
      { id: "u1", title: "Unit 1", estimatedMinutes: 5, activities: [mcq("q1")], takeaways: ["T"], interviewRelevance: "R" },
      { id: "u2", title: "Unit 2", estimatedMinutes: 7, activities: [mcq("q1"), mcq("q2")], takeaways: ["T"], interviewRelevance: "R" },
    ],
    revision: {
      recallQuestions: [{ question: "Q?", answer: "A." }],
      summary: "S",
      commonMistakes: ["M"],
      applicationQuestion: { question: "Apply?", answer: "Like this." },
    },
    status: "reviewed",
    ...overrides,
  };
}

export function makeCatalog(topics: TopicInput[], extra: Partial<CatalogInput> = {}) {
  return buildCatalog({ stages, topics, glossary: [], problems: [], ...extra });
}
