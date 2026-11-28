import { z } from "zod";
import {
  GlossaryTerm,
  InterviewProblem,
  Stage,
  Topic,
  type GlossaryTerm as GlossaryTermT,
  type InterviewProblem as InterviewProblemT,
  type InterviewProblemInput,
  type Stage as StageT,
  type Topic as TopicT,
  type TopicInput,
} from "./schema";

export type Catalog = {
  stages: StageT[];
  /** Path order: by stage, then authoring order within the stage. */
  topics: TopicT[];
  topicsById: Map<string, TopicT>;
  glossary: GlossaryTermT[];
  glossaryById: Map<string, GlossaryTermT>;
  problems: InterviewProblemT[];
  problemsById: Map<string, InterviewProblemT>;
};

export type CatalogInput = {
  stages: StageT[];
  topics: TopicInput[];
  glossary: GlossaryTermT[];
  problems: InterviewProblemInput[];
};

/** Parse + cross-check all content. Throws one error listing every problem found. */
export function buildCatalog(input: CatalogInput): Catalog {
  const errors: string[] = [];

  const parse = <T>(schema: z.ZodType<T>, value: unknown, label: string): T | null => {
    const r = schema.safeParse(value);
    if (r.success) return r.data;
    for (const issue of r.error.issues) errors.push(`${label}: ${issue.path.join(".") || "(root)"} — ${issue.message}`);
    return null;
  };
  const dupes = (ids: string[], label: string) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) errors.push(`duplicate ${label} id "${id}"`);
      seen.add(id);
    }
  };

  const stages = input.stages.map((s, i) => parse(Stage, s, `stage[${i}]`)).filter((s) => s !== null);
  const glossary = input.glossary
    .map((g, i) => parse(GlossaryTerm, g, `glossary[${g.id ?? i}]`))
    .filter((g) => g !== null);
  const topics = input.topics.map((t, i) => parse(Topic, t, `topic[${t.id ?? i}]`)).filter((t) => t !== null);
  const problems = input.problems
    .map((p, i) => parse(InterviewProblem, p, `problem[${p.id ?? i}]`))
    .filter((p) => p !== null);

  dupes(topics.map((t) => t.id), "topic");
  dupes(glossary.map((g) => g.id), "glossary");
  dupes(problems.map((p) => p.id), "problem");

  const stageIds = new Set(stages.map((s) => s.id));
  const topicIds = new Set(topics.map((t) => t.id));
  const glossaryIds = new Set(glossary.map((g) => g.id));
  const problemIds = new Set(problems.map((p) => p.id));

  for (const t of topics) {
    if (!stageIds.has(t.stage)) errors.push(`topic "${t.id}": unknown stage ${t.stage}`);
    dupes(t.units.map((u) => u.id), `unit in "${t.id}"`);
    for (const u of t.units) dupes(u.activities.map((a) => a.id), `activity in "${t.id}/${u.id}"`);
    for (const p of t.prerequisites) {
      if (p === t.id) errors.push(`topic "${t.id}" lists itself as a prerequisite`);
      else if (!topicIds.has(p)) errors.push(`topic "${t.id}": unknown prerequisite "${p}"`);
    }
    for (const g of t.glossary) if (!glossaryIds.has(g)) errors.push(`topic "${t.id}": unknown glossary term "${g}"`);
    if (t.interviewProblemId && !problemIds.has(t.interviewProblemId))
      errors.push(`topic "${t.id}": unknown interview problem "${t.interviewProblemId}"`);
  }

  for (const p of problems) {
    for (const t of p.relatedTopics) if (!topicIds.has(t)) errors.push(`problem "${p.id}": unknown related topic "${t}"`);
    const nodeIds = new Set(p.referenceArchitecture.nodes.map((n) => n.id));
    for (const e of p.referenceArchitecture.edges)
      if (!nodeIds.has(e.from) || !nodeIds.has(e.to))
        errors.push(`problem "${p.id}": edge ${e.from}->${e.to} references a missing node`);
  }

  const cycle = findPrerequisiteCycle(topics);
  if (cycle) errors.push(`prerequisite cycle: ${cycle.join(" -> ")}`);

  if (errors.length) throw new Error(`Invalid course content:\n- ${errors.join("\n- ")}`);

  // Stable sort keeps authoring order within a stage.
  const ordered = [...topics].sort((a, b) => a.stage - b.stage);
  return {
    stages: [...stages].sort((a, b) => a.id - b.id),
    topics: ordered,
    topicsById: new Map(ordered.map((t) => [t.id, t])),
    glossary,
    glossaryById: new Map(glossary.map((g) => [g.id, g])),
    problems,
    problemsById: new Map(problems.map((p) => [p.id, p])),
  };
}

function findPrerequisiteCycle(topics: TopicT[]): string[] | null {
  const prereqs = new Map(topics.map((t) => [t.id, t.prerequisites]));
  const state = new Map<string, "visiting" | "done">();
  const path: string[] = [];

  const visit = (id: string): string[] | null => {
    if (state.get(id) === "done") return null;
    if (state.get(id) === "visiting") return [...path.slice(path.indexOf(id)), id];
    state.set(id, "visiting");
    path.push(id);
    for (const p of prereqs.get(id) ?? []) {
      const c = visit(p);
      if (c) return c;
    }
    path.pop();
    state.set(id, "done");
    return null;
  };

  for (const t of topics) {
    const c = visit(t.id);
    if (c) return c;
  }
  return null;
}
