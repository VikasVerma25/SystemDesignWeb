# Content authoring guide

Course content lives in `content/`, separate from UI code. Everything is validated
when tests run and when the site builds; invalid content fails the build.

## Where things go

```
content/
  manifest.ts              planned topics: id, title, stage, prerequisites, optional
  schema.ts                Zod schemas: the source of truth for every field
  glossary.ts              shared glossary terms
  stages.ts                the 7 stages (+ "coming soon" titles)
  topics/<topic-id>/
    topic.ts               export const <camelCaseId>: TopicInput = { ... }
    <unit-id>.mdx          one lesson file per unit
    terms.ts   (optional)  export const terms: GlossaryTerm[] = [...]  (new terms only)
    problem.ts (optional)  export const problem: InterviewProblemInput = { ... }
  topics/index.ts          generated: registers topics in path order (npm run register-topics)
  problems/index.ts        generated: registers interview problems
```

Good examples to copy: `content/topics/rate-limiter/` (topic, 4 units, every activity
type that's needed) and `content/problems/url-shortener.ts` (interview problem).

## Topic template (`topic.ts`)

- `id`, `title`, `stage`, `prerequisites`, `optional`: **must match `content/manifest.ts`**.
- `summary`: one sentence. `level`: beginner | intermediate | advanced.
- `objectives`: 3–4 "you will be able to" statements.
- `glossary`: ids of the key terms (existing or from your `terms.ts`).
- `units`: usually 2 (3 for big system designs), each 6–10 minutes:
  - `id` (kebab-case, matches the `.mdx` file name), `title`, `estimatedMinutes`
  - `activities`: 2–3, each answered in the lesson (see below)
  - `takeaways`: 3 bullets. `interviewRelevance`: 1–2 sentences.
- `revision`: `recallQuestions` (3 Q/A), `summary` (2–3 sentences),
  `commonMistakes` (3), `applicationQuestion` (Q/A), optional `visual`.
- `sources`: link the matching folder in https://github.com/liquidslr/system-design-notes
  when one exists (URL-encode spaces as `%20`, branch `main`).
- `status: "draft"` until the owner has reviewed it; then `"reviewed"`.
- `interviewProblemId`: set when the folder has a `problem.ts`.

## Activities

Types: `mcq`, `spot-the-flaw` (adds `scenario`), `multi-select`, `predict-reveal`
(adds `reveal`), `match` (`pairs`), `order-steps` (`steps` in the correct order),
`estimate` (`answer`, `unit`, `tolerance` 0–1, `assumptions`), `simulation`
(`simulation` name + `params` + `question.options`), `short-answer` (`rubric`, `modelAnswer`).

Every activity has `prompt`, `hints: [hint1, hint2]` (concept, then narrower) and a
step-by-step `solution`. Every option has an `explanation` saying **why** it is right
or wrong. MCQ-like types need exactly one correct option. Vary which option is correct.

Simulations available: `token-bucket` (capacity, refillPerSec, requestsPerSec),
`request-flow` (no params), `cache` (hitRatio 0–1, cacheMs, dbMs, qps),
`scaling` (traffic, servers). Don't invent new names.

## Lesson files (`<unit-id>.mdx`)

Suggested order: a `<Callout type="scenario">` → plain explanation → technical detail
(long or optional detail in `<Deeper title="...">`) → visual/activity → example →
more activities. Takeaways and interview relevance are rendered from `topic.ts`;
don't repeat them in the MDX.

Allowed components only:

| Component | Use |
| --- | --- |
| `<Callout type="scenario\|analogy\|tip\|warning">…</Callout>` | framed asides (`warning` = common mistake) |
| `<Deeper title="…">…</Deeper>` | optional depth, collapsed by default |
| `<Term id="…">text</Term>` | glossary popover. Self-closing `<Term id="dns" />` shows the glossary heading; use children mid-sentence (lowercase) |
| `<Activity id="…" />` | places an activity; every activity in the unit exactly once |
| `<RequestFlow />`, `<TokenBucketSim />`, `<CacheSim />`, `<ScalingSim />` | visuals (props as numbers) |
| `<Diagram id="…" />` | step-through animation; ids are the keys of `DIAGRAMS` in `features/learning/visuals/diagrams.tsx` |

MDX rules: no raw `<` or `{` `}` in prose (write "less than", or put it in backticks);
leave a blank line around components; GitHub tables are supported.

## Writing quality checklist

- [ ] Jargon defined at first use (or via `<Term>`); no unexplained acronyms
- [ ] Plain explanation before technical detail; short paragraphs
- [ ] Numbers state their assumptions; arithmetic double-checked
- [ ] At least one failure case, not just the happy path
- [ ] Trade-offs, not "the one right answer"; say when each option fits
- [ ] Distinguish guarantees from typical behaviour
- [ ] Every activity has explanations, two hints and a solution
- [ ] Original wording (the reference repo is a topic map, not text to copy)

## Glossary

Reuse existing ids from `content/glossary.ts` first. New terms go in the topic's
`terms.ts`; the id must not already exist. One or two plain sentences per definition.

## Validate

```bash
npx vitest run tests/unit/topic-folders.test.ts -t "<topic-id>"   # one folder
npm run validate-content                                         # registered content
npm run build                                                    # full check
```

## Registering a new topic

1. Add it to `content/manifest.ts`, create the folder, and make the folder test pass.
2. Run `npm run register-topics`: it regenerates `content/topics/index.ts` (path order,
   glossary terms) and `content/problems/index.ts` from the folders.
3. Remove its title from that stage's `planned` list in `content/stages.ts` (if listed).
4. `npm run check`, then `npm run test:e2e` (includes an accessibility sweep of every page).
5. When the owner has reviewed it, change `status` to `"reviewed"`.
