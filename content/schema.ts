import { z } from "zod";

/** Stable kebab-case id. Never rename an id once published: progress is keyed on it. */
export const Id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids must be kebab-case");

const Text = z.string().min(1);

// ---------- Activities ----------

const activityBase = {
  id: Id,
  prompt: Text,
  /** Hint 1 points to the concept; hint 2 narrows the choice. */
  hints: z.tuple([Text, Text]),
  /** Step-by-step reasoning, shown on request or after answering. */
  solution: Text,
};

const Option = z.object({
  id: Id,
  text: Text,
  correct: z.boolean(),
  /** Why this option works or fails. Shown as feedback when chosen. */
  explanation: Text,
});

const exactlyOneCorrect = (opts: { correct: boolean }[]) => opts.filter((o) => o.correct).length === 1;
const atLeastOneCorrect = (opts: { correct: boolean }[]) => opts.some((o) => o.correct);

export const McqActivity = z.object({
  ...activityBase,
  type: z.literal("mcq"),
  options: z.array(Option).min(2).refine(exactlyOneCorrect, "mcq needs exactly one correct option"),
});

/** Same shape as mcq; rendered as "what's wrong with this design?". */
export const SpotTheFlawActivity = z.object({
  ...activityBase,
  type: z.literal("spot-the-flaw"),
  scenario: Text,
  options: z.array(Option).min(2).refine(exactlyOneCorrect, "spot-the-flaw needs exactly one correct option"),
});

export const MultiSelectActivity = z.object({
  ...activityBase,
  type: z.literal("multi-select"),
  options: z.array(Option).min(2).refine(atLeastOneCorrect, "multi-select needs at least one correct option"),
});

export const PredictRevealActivity = z.object({
  ...activityBase,
  type: z.literal("predict-reveal"),
  options: z.array(Option).min(2).refine(exactlyOneCorrect, "predict-reveal needs exactly one correct option"),
  /** What actually happens; shown after the learner commits to a prediction. */
  reveal: Text,
});

export const MatchActivity = z.object({
  ...activityBase,
  type: z.literal("match"),
  /** Correct pairs; the renderer shuffles the right-hand side. */
  pairs: z.array(z.object({ left: Text, right: Text })).min(2),
});

export const OrderStepsActivity = z.object({
  ...activityBase,
  type: z.literal("order-steps"),
  /** Steps in the CORRECT order; the renderer shuffles them. */
  steps: z.array(Text).min(3),
});

export const EstimateActivity = z.object({
  ...activityBase,
  type: z.literal("estimate"),
  answer: z.number().positive(),
  unit: Text,
  /** Accepted range as a fraction of the answer, e.g. 0.5 = within ±50%. */
  tolerance: z.number().positive().max(1),
  assumptions: z.array(Text).min(1),
});

/** Names of simulation components the lesson player knows how to render. */
export const SimulationName = z.enum(["token-bucket", "request-flow", "cache", "scaling"]);

/** Step-through diagrams (features/learning/visuals/diagrams.tsx), used in MDX as <Diagram id> and in revision. */
export const DiagramName = z.enum(["consistent-hashing", "replication", "sharding", "cap", "queue-spike", "load-balancing", "cdn", "fan-out", "chat-message", "crawl-loop"]);

export const SimulationActivity = z.object({
  ...activityBase,
  type: z.literal("simulation"),
  simulation: SimulationName,
  params: z.record(z.string(), z.number()).default({}),
  /** Question the learner answers after experimenting. */
  question: z.object({ options: z.array(Option).min(2).refine(exactlyOneCorrect, "needs one correct option") }),
});

export const ShortAnswerActivity = z.object({
  ...activityBase,
  type: z.literal("short-answer"),
  /** Self-assessment criteria; never keyword-graded. */
  rubric: z.array(Text).min(2),
  modelAnswer: Text,
});

export const Activity = z.discriminatedUnion("type", [
  McqActivity,
  SpotTheFlawActivity,
  MultiSelectActivity,
  PredictRevealActivity,
  MatchActivity,
  OrderStepsActivity,
  EstimateActivity,
  SimulationActivity,
  ShortAnswerActivity,
]);

// ---------- Topics ----------

export const Unit = z.object({
  id: Id,
  title: Text,
  estimatedMinutes: z.number().int().min(1).max(30),
  /** Every activity must be answered (retries allowed) for the unit to count as complete. */
  activities: z.array(Activity).min(1),
  takeaways: z.array(Text).min(1),
  interviewRelevance: Text,
});

const QA = z.object({ question: Text, answer: Text });

export const Topic = z.object({
  id: Id,
  title: Text,
  stage: z.number().int().min(0).max(6),
  summary: Text,
  level: z.enum(["beginner", "intermediate", "advanced"]),
  optional: z.boolean().default(false),
  prerequisites: z.array(Id).default([]),
  objectives: z.array(Text).min(1),
  glossary: z.array(Id).default([]),
  units: z.array(Unit).min(1),
  interviewProblemId: Id.optional(),
  revision: z.object({
    recallQuestions: z.array(QA).min(1),
    summary: Text,
    commonMistakes: z.array(Text).min(1),
    applicationQuestion: QA,
    /** Optional diagram/simulation shown with the summary during review. */
    visual: z.union([SimulationName, DiagramName]).optional(),
  }),
  sources: z.array(z.object({ title: Text, url: z.url() })).default([]),
  status: z.enum(["draft", "reviewed"]),
});

export const Stage = z.object({
  id: z.number().int().min(0).max(6),
  title: Text,
  description: Text,
  /** Titles of topics not yet written; shown as "coming soon" so the course looks finite. */
  planned: z.array(Text).default([]),
});

export const GlossaryTerm = z.object({
  id: Id,
  term: Text,
  definition: Text,
  note: z.string().optional(),
});

// ---------- Interview problems ----------

export const INTERVIEW_STEPS = [
  "requirements",
  "estimation",
  "api-data-model",
  "high-level-design",
  "data-flows",
  "deep-dive",
  "bottlenecks-tradeoffs",
  "summary",
] as const;

export const RUBRIC_DIMENSIONS = [
  "communication",
  "requirements",
  "estimation",
  "architecture",
  "tradeoffs",
  "failure-handling",
] as const;

export const ComponentKind = z.enum([
  "client",
  "dns",
  "cdn",
  "load-balancer",
  "api-gateway",
  "service",
  "cache",
  "database",
  "object-storage",
  "queue",
  "worker",
  "search-index",
]);

export const Architecture = z.object({
  nodes: z.array(z.object({ id: z.string().min(1), kind: ComponentKind, label: z.string() })),
  edges: z.array(z.object({ from: z.string().min(1), to: z.string().min(1), label: z.string().default("") })),
});

export const InterviewProblem = z.object({
  id: Id,
  title: Text,
  prompt: Text,
  context: Text,
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  relatedTopics: z.array(Id).default([]),
  clarifyingQuestions: z.array(QA).min(1),
  // Enum-keyed record is exhaustive in Zod 4: every step must be present.
  steps: z.record(
    z.enum(INTERVIEW_STEPS),
    z.object({ guidance: Text, hints: z.tuple([Text, Text]), reference: Text }),
  ),
  referenceArchitecture: Architecture,
  alternatives: z.array(Text).default([]),
  commonMistakes: z.array(Text).min(1),
  followUpQuestions: z.array(Text).min(1),
  status: z.enum(["draft", "reviewed"]),
});

export type Activity = z.infer<typeof Activity>;
export type ActivityType = Activity["type"];
export type Unit = z.infer<typeof Unit>;
export type Topic = z.infer<typeof Topic>;
export type TopicInput = z.input<typeof Topic>;
export type Stage = z.infer<typeof Stage>;
export type GlossaryTerm = z.infer<typeof GlossaryTerm>;
export type InterviewProblem = z.infer<typeof InterviewProblem>;
export type InterviewProblemInput = z.input<typeof InterviewProblem>;
export type ArchitectureDiagram = z.infer<typeof Architecture>;
export type InterviewStep = (typeof INTERVIEW_STEPS)[number];
export type RubricDimension = (typeof RUBRIC_DIMENSIONS)[number];
