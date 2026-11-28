import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { catalog } from "@/content";
import { makeCatalog, makeTopic, mcq } from "../fixtures";

describe("course content", () => {
  it("the real catalog is valid", () => {
    // Importing `catalog` already validated it; this keeps `npm run validate-content` meaningful.
    expect(catalog.stages).toHaveLength(7);
  });

  for (const topic of catalog.topics) {
    for (const unit of topic.units) {
      const file = join("content", "topics", topic.id, `${unit.id}.mdx`);

      it(`${topic.id}/${unit.id}: lesson file exists and places every activity exactly once`, () => {
        expect(existsSync(file), `missing ${file}`).toBe(true);
        const mdx = readFileSync(file, "utf8");
        const placed = [...mdx.matchAll(/<Activity\s+id="([^"]+)"\s*\/>/g)].map((m) => m[1]);
        const defined = unit.activities.map((a) => a.id);
        expect([...placed].sort(), "activities placed in MDX vs defined in topic.ts").toEqual([...defined].sort());
      });

      it(`${topic.id}/${unit.id}: every <Term> exists in the glossary`, () => {
        const mdx = readFileSync(file, "utf8");
        const unknown = [...mdx.matchAll(/<Term\s+id="([^"]+)"/g)].map((m) => m[1]).filter((id) => !catalog.glossaryById.has(id));
        expect(unknown).toEqual([]);
      });
    }
  }

  it("no stage still lists an already-written topic as planned", () => {
    const titles = new Set(catalog.topics.map((t) => t.title.toLowerCase()));
    for (const s of catalog.stages) for (const p of s.planned) expect(titles.has(p.toLowerCase()), p).toBe(false);
  });
});

describe("buildCatalog validation", () => {
  it("accepts valid topics and orders them by stage, keeping authoring order", () => {
    const c = makeCatalog([
      makeTopic("b", { stage: 2 }),
      makeTopic("a", { stage: 1 }),
      makeTopic("c", { stage: 2 }),
    ]);
    expect(c.topics.map((t) => t.id)).toEqual(["a", "b", "c"]);
  });

  it("applies defaults", () => {
    const t = makeCatalog([makeTopic("a")]).topicsById.get("a")!;
    expect(t.optional).toBe(false);
    expect(t.prerequisites).toEqual([]);
  });

  const invalid: [string, () => unknown, RegExp][] = [
    ["non-kebab id", () => makeCatalog([makeTopic("Rate_Limiter")]), /kebab-case/],
    ["duplicate topic", () => makeCatalog([makeTopic("a"), makeTopic("a")]), /duplicate topic id "a"/],
    ["unknown prerequisite", () => makeCatalog([makeTopic("a", { prerequisites: ["zzz"] })]), /unknown prerequisite "zzz"/],
    ["self prerequisite", () => makeCatalog([makeTopic("a", { prerequisites: ["a"] })]), /itself/],
    [
      "prerequisite cycle",
      () => makeCatalog([makeTopic("a", { prerequisites: ["b"] }), makeTopic("b", { prerequisites: ["a"] })]),
      /cycle: a -> b -> a/,
    ],
    ["unknown glossary term", () => makeCatalog([makeTopic("a", { glossary: ["latency"] })]), /unknown glossary term/],
    ["unknown interview problem", () => makeCatalog([makeTopic("a", { interviewProblemId: "x" })]), /unknown interview problem/],
    [
      "duplicate unit",
      () => {
        const t = makeTopic("a");
        return makeCatalog([{ ...t, units: [t.units[0], t.units[0]] }]);
      },
      /duplicate unit/,
    ],
    [
      "mcq with two correct answers",
      () => {
        const t = makeTopic("a");
        const bad = { ...mcq("q1"), options: mcq("q1").options.map((o) => ({ ...o, correct: true })) };
        return makeCatalog([{ ...t, units: [{ ...t.units[0], activities: [bad] }] }]);
      },
      /exactly one correct/,
    ],
  ];

  for (const [name, build, message] of invalid) {
    it(`rejects ${name}`, () => expect(build).toThrow(message));
  }

  it("reports every problem at once", () => {
    try {
      makeCatalog([makeTopic("a", { prerequisites: ["x"], glossary: ["y"] })]);
      expect.unreachable();
    } catch (e) {
      expect(String(e)).toMatch(/prerequisite "x"/);
      expect(String(e)).toMatch(/glossary term "y"/);
    }
  });
});
