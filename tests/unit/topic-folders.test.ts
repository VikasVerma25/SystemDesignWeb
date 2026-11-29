import { compile } from "@mdx-js/mdx";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import remarkGfm from "remark-gfm";
import { describe, expect, it } from "vitest";
import { buildCatalog } from "@/content/catalog";
import { glossary } from "@/content/glossary";
import { MANIFEST } from "@/content/manifest";
import { problemInputs } from "@/content/problems";
import type {
  GlossaryTerm,
  InterviewProblemInput,
  TopicInput,
} from "@/content/schema";
import { stages } from "@/content/stages";
import { topicInputs } from "@/content/topics";
import { slugify } from "@/lib/format";
import { makeTopic } from "../fixtures";

/**
 * Validates every topic folder on its own, so a half-written folder elsewhere can't
 * break it. Run one: npx vitest run tests/unit/topic-folders.test.ts -t "<topic-id>"
 */
const topicMods = import.meta.glob("../../content/topics/*/topic.ts");
const termMods = import.meta.glob("../../content/topics/*/terms.ts");
const problemMods = import.meta.glob("../../content/topics/*/problem.ts");

const ALLOWED_COMPONENTS = new Set([
  "Callout",
  "Deeper",
  "Term",
  "Activity",
  "RequestFlow",
  "TokenBucketSim",
  "CacheSim",
  "ScalingSim",
]);
const folderOf = (path: string) => path.split("/").at(-2)!;
const firstExport = async <T>(
  load: (() => Promise<unknown>) | undefined,
  key: string,
): Promise<T | undefined> =>
  load
    ? (Object.values((await load()) as Record<string, unknown>).find(
        (v) => v && typeof v === "object" && key in v,
      ) as T)
    : undefined;

/** Terms from every folder that loads (others may be mid-edit); first definition of an id wins. */
async function folderTerms(): Promise<GlossaryTerm[]> {
  const seen = new Set(glossary.map((g) => g.id));
  const out: GlossaryTerm[] = [];
  for (const load of Object.values(termMods)) {
    const terms = await load()
      .then(
        (m) =>
          Object.values(m as Record<string, unknown>).find(
            Array.isArray,
          ) as GlossaryTerm[],
      )
      .catch(() => []);
    for (const t of terms ?? []) {
      if (glossary.includes(t) || seen.has(t.id)) continue;
      seen.add(t.id);
      out.push(t);
    }
  }
  return out;
}

describe("topic folders", () => {
  for (const [path, load] of Object.entries(topicMods)) {
    const id = folderOf(path);
    const dir = join("content", "topics", id);

    it(`${id}: matches the manifest, builds into the catalog, MDX compiles`, async () => {
      const topic = await firstExport<TopicInput>(load, "units");
      expect(topic, "topic.ts must export the topic object").toBeDefined();
      const plan = MANIFEST[id];
      expect(plan, `"${id}" is not in content/manifest.ts`).toBeDefined();
      expect(topic!.id).toBe(id);
      expect(topic!.title).toBe(plan.title);
      expect(topic!.stage).toBe(plan.stage);
      expect([...(topic!.prerequisites ?? [])].sort()).toEqual(
        [...plan.prerequisites].sort(),
      );
      expect(topic!.optional ?? false).toBe(plan.optional ?? false);

      const ownTermsLoader = termMods[path.replace("topic.ts", "terms.ts")];
      const ownTerms = ownTermsLoader
        ? (Object.values(
            (await ownTermsLoader()) as Record<string, unknown>,
          ).find(Array.isArray) as GlossaryTerm[])
        : [];
      for (const t of ownTerms)
        expect(
          glossary.some((g) => g.id === t.id && g !== t),
          `term "${t.id}" already exists in content/glossary.ts; reuse it`,
        ).toBe(false);
      const terms = await folderTerms();
      const problem = await firstExport<InterviewProblemInput>(
        problemMods[path.replace("topic.ts", "problem.ts")],
        "steps",
      );
      if (plan.problem)
        expect(problem, "this topic needs a problem.ts").toBeDefined();
      if (problem) expect(topic!.interviewProblemId).toBe(problem.id);

      // Registered course + this topic + stand-ins for planned topics it references.
      const others = topicInputs.filter((t) => t.id !== id);
      const present = new Set([id, ...others.map((t) => t.id)]);
      const referenced = [
        ...new Set([
          ...(topic!.prerequisites ?? []),
          ...(problem?.relatedTopics ?? []),
        ]),
      ];
      const stubs = referenced
        .filter((r) => !present.has(r) && MANIFEST[r])
        .map((r) => makeTopic(r, { stage: MANIFEST[r].stage }));
      buildCatalog({
        stages,
        topics: [...others, ...stubs, topic!],
        glossary: [...glossary, ...terms],
        problems: [
          ...problemInputs.filter((p) => p.id !== problem?.id),
          ...(problem ? [problem] : []),
        ],
      });

      const termIds = new Set([...glossary, ...terms].map((t) => t.id));
      for (const unit of topic!.units) {
        const file = join(dir, `${unit.id}.mdx`);
        expect(existsSync(file), `missing ${file}`).toBe(true);
        const mdx = readFileSync(file, "utf8");
        await compile(mdx, { remarkPlugins: [remarkGfm] }).catch((e: Error) => {
          throw new Error(`${file} does not compile: ${e.message}`);
        });
        const placed = [...mdx.matchAll(/<Activity\s+id="([^"]+)"\s*\/>/g)]
          .map((m) => m[1])
          .sort();
        expect(placed, `${file}: activities placed vs defined`).toEqual(
          unit.activities.map((a) => a.id).sort(),
        );
        const unknownTerms = [...mdx.matchAll(/<Term\s+id="([^"]+)"/g)]
          .map((m) => m[1])
          .filter((t) => !termIds.has(t));
        expect(unknownTerms, `${file}: unknown <Term> ids`).toEqual([]);
        const components = [...mdx.matchAll(/<([A-Z][A-Za-z]*)/g)]
          .map((m) => m[1])
          .filter((c) => !ALLOWED_COMPONENTS.has(c));
        expect(components, `${file}: unknown components`).toEqual([]);
        // "On this page" links need unique, non-empty ids that don't clash with the page's own.
        const ids = [...mdx.matchAll(/^## (.+)$/gm)].map((m) => slugify(m[1]));
        expect(
          ids.filter(
            (id, i) =>
              !id ||
              ids.indexOf(id) !== i ||
              ["takeaways", "on-this-page", "topic-progress"].includes(id),
          ),
          `${file}: bad heading ids`,
        ).toEqual([]);
      }
    });
  }

  it("every topic folder is registered in content/topics/index.ts", () => {
    const registered = new Set(topicInputs.map((t) => t.id));
    const unregistered = Object.keys(topicMods)
      .map(folderOf)
      .filter((id) => !registered.has(id));
    // Run: node scripts/register-topics.mjs
    expect(unregistered).toEqual([]);
  });
});
