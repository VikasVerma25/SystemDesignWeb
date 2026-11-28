import type { InterviewStep, RubricDimension } from "@/content/schema";

export const STEP_LABELS: Record<InterviewStep, { title: string; minutes: number }> = {
  requirements: { title: "Clarify requirements", minutes: 5 },
  estimation: { title: "Estimate scale", minutes: 5 },
  "api-data-model": { title: "API and data model", minutes: 5 },
  "high-level-design": { title: "High-level design", minutes: 8 },
  "data-flows": { title: "Walk through the flows", minutes: 5 },
  "deep-dive": { title: "Deep dive", minutes: 10 },
  "bottlenecks-tradeoffs": { title: "Bottlenecks and trade-offs", minutes: 5 },
  summary: { title: "Summarise", minutes: 2 },
};

/** Self-assessment rubric: 1 = missing, 4 = strong. Multiple designs can score well. */
export const RUBRIC: Record<RubricDimension, { title: string; levels: [string, string, string, string] }> = {
  communication: {
    title: "Communication",
    levels: [
      "Mostly silent or jumped around",
      "Explained some decisions",
      "Talked through decisions and checked in",
      "Drove a clear, structured conversation",
    ],
  },
  requirements: {
    title: "Requirements",
    levels: [
      "Didn't clarify",
      "Listed some features",
      "Clear functional and non-functional scope",
      "Prioritised scope and stated assumptions",
    ],
  },
  estimation: {
    title: "Estimation",
    levels: ["No numbers", "Some numbers, unclear assumptions", "Reasonable estimates with stated assumptions", "Used estimates to drive design choices"],
  },
  architecture: {
    title: "Architecture",
    levels: ["No coherent design", "Main components, gaps in flow", "Complete design meeting the requirements", "Simple, justified, and extensible"],
  },
  tradeoffs: {
    title: "Trade-offs",
    levels: ["None discussed", "Mentioned alternatives", "Compared options with reasons", "Chose deliberately, tied to requirements"],
  },
  "failure-handling": {
    title: "Failure handling",
    levels: ["Happy path only", "Mentioned a failure", "Handled key failures and bottlenecks", "Proactively covered failures, scaling, and monitoring"],
  },
};
