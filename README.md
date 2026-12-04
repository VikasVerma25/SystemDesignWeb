# System Design Prep

An interactive, browser-only learning platform for system design interviews:
bite-sized lessons, simulations, interview practice, and spaced revision (3 → 7 → 30 days).

**Live: https://system-design-notes-web.vercel.app/** (deployed on Vercel from `main`)

- Product brief: [`project-brief.txt`](project-brief.txt)
- Build plan & final decisions: [`project-build.txt`](project-build.txt) (wins where they differ)

## Features

- **Roadmap**: 43 topics across 7 stages, from foundations (APIs, databases, caching) to full designs (chat, news feed, payments, maps).
- **Lessons**: short units with glossary popovers and optional "Deeper" sections, plus 2–3 activities per unit (MCQ, spot the flaw, predict and reveal, ordering, estimation) with hints and worked solutions.
- **Animated diagrams**: step-through walkthroughs (consistent hashing, replication failover, CAP partitions, queues, CDN, fan-out and more) that pause to ask you to predict what happens next.
- **Simulations**: token bucket, cache hit ratio, vertical vs horizontal scaling, request lifecycle.
- **Interview practice**: 6 problems (URL shortener, chat, news feed, notifications, autocomplete, web crawler) with a guided 8-step flow, timed mode, a reference design and self-assessment.
- **Spaced revision**: topics come back after 3, 7 and 30 days, with recall questions, common mistakes and an application question.
- **Progress**: streaks, XP, badges, a weekly recap and stage-by-stage stats.
- **Character**: an engineer who evolves through 8 levels as you complete required topics, with a one-time level-up notice.
- **AI interviewer**: on the Practice page, one industry-level question at a time from your completed technical topics (never the same topics twice in a row, at least 30 minutes after your last answer), scored 0–10 with feedback and up to 30 XP.
- **Private by design**: no accounts or database; progress stays in your browser, with export and import for backups. Only the AI interviewer's question and your answer are sent to the server (and on to Gemini).

## Stack

Next.js 16 (App Router, prerendered pages + one API route) · TypeScript (strict) · Tailwind CSS v4 ·
shadcn/ui (Base UI primitives) · Vitest · Playwright + axe.

No accounts or database. All progress lives in the browser's localStorage —
export it from Settings to back it up. The AI interviewer needs `GOOGLE_API_KEY`
(Gemini) in `.env.local` locally and in the Vercel project settings; `GOOGLE_MODEL`
optionally overrides the default `gemini-3.5-flash`. Without a key the rest of the app works.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server at http://localhost:3000 |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit/component tests (Vitest) |
| `npm run test:e2e` | Builds, then runs end-to-end + accessibility tests against the production build |
| `npm run validate-content` | Validate course content (schema + cross-references) |
| `npm run register-topics` | Regenerate topic/problem registries from `content/topics/` folders |
| `npm run check` | lint + typecheck + unit tests + build |

To run the end-to-end suite against a deployment instead of the local export:
`BASE_URL=https://system-design-notes-web.vercel.app npx playwright test`

First-time e2e setup: `npx playwright install chromium`.

## Project structure

```
app/              routes
components/       shared UI (components/ui = shadcn)
features/learning lesson player, activities, visuals (token bucket, request flow)
features/practice interview workspace, architecture builder, rubric
features/revision review card, revision center, review session
features/progress dashboard
hooks/            React hooks
content/          course content + Zod schemas (validated at build)
lib/domain        pure rules: dates, revision, progress, XP, badges, actions
lib/storage       localStorage service, migrations, export/import
lib/              nav, utils
tests/unit        Vitest
tests/e2e         Playwright
```

## Status

- [x] Phase 1 — Project setup
- [x] Phase 2 — Content schema and domain logic
- [x] Phase 3 — Vertical slice
- [x] Phase 4 — Revision center
- [x] Phase 5 — Interview practice
- [x] Phase 6 — Data, gamification, polish
- [x] Phase 7 — Curriculum expansion (43 topics, 6 interview problems; new topics are drafts pending review)
- [x] Phase 8 — QA and Vercel deployment (full e2e suite passes against production; manual Safari/Firefox and real-phone checks still to do)

## Deployment

Hosted on Vercel, imported from this GitHub repo. Vercel detects Next.js and builds it; set
`GOOGLE_API_KEY` in the project's environment variables for the AI interviewer. Pushes to `main` deploy to production, and pull
requests get preview URLs. After a deploy, run the e2e suite against it with `BASE_URL` (see
Scripts).

## Data

Progress is stored only in your browser's localStorage. Vercel does not back it up. See
[`docs/DATA.md`](docs/DATA.md) for the schema, migrations, and backup/reset. Content authoring is
in [`docs/CONTENT_GUIDE.md`](docs/CONTENT_GUIDE.md).

## Character art

The character's 8 levels live in one list, `CHARACTER_STAGES` in
[`lib/domain/character.ts`](lib/domain/character.ts): name, threshold (share of required topics
complete: 0, 5, 15, 30, 45, 60, 80, 100%), the description used as alt text, and the image path. The
level is always derived from completed topics; only the highest level already celebrated (`levelSeen`)
is saved.

Images are `public/character/stage-1.webp` … `stage-8.webp`. To replace one, keep:

- **Size** 512 × 544 px (or exactly 2×), transparent background, WebP or PNG.
- **Framing**: same scale for every level, feet on a baseline 12 px above the bottom, body centred
  horizontally, facing the same way. Props and auras may spread sideways but must stay inside the canvas.

The current set is cut from `design/Tech Engineer Evolution_ Beginner to Master.png` (AI-generated
by the author) with `node scripts/slice-character.mjs`; adjust its crop boxes for a new sheet. A
missing image shows a labelled placeholder instead of a broken image.

## Known limitations

- No sync between devices or browsers; use Export/Import in Settings to move progress.
- 40 topics and 5 interview problems are drafts (shown with a "Draft" badge) until reviewed.
- Reviews are only shown when you open the app; there are no notifications or emails.
- Automated tests run in Chromium only.
- Self-assessment is self-reported; there's no automatic grading of interview answers.

Possible future work: account-based sync, more interview problems, a free-form diagram canvas.
