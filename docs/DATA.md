# Learner data

**Your progress lives only in the browser you use.** There is no server, no account and no
sync. Vercel only hosts the static pages; it never sees or backs up your data. Clearing site
data, using a private window, or switching browser or device starts you from scratch, unless
you restore a backup.

## Where it's stored

| localStorage key | What |
| --- | --- |
| `sdp:state` | All progress, as one JSON object (schema below) |
| `sdp:corrupt:<ISO time>` | A copy of saved data that couldn't be read, kept so nothing is silently lost |
| `sdp:ai-draft` | The unsent answer to the open AI interviewer question (`{ id, text }`); removed once it is scored. Not included in export |

Code: `lib/storage/local-storage.ts` (read/write), `lib/storage/store.ts` (React store),
`lib/storage/migrations.ts`, `lib/storage/transfer.ts` (backup files).

## Schema (version 1)

Defined with Zod in `lib/domain/state.ts`; that file is the source of truth.

| Field | Meaning |
| --- | --- |
| `schemaVersion` | `1` |
| `units` | `"topicId/unitId"` → `{ completedOn }` |
| `activities` | `"topicId/unitId/activityId"` → attempts, first/last correctness |
| `topics` | `topicId` → `{ completedOn }`: a dated record, never recomputed from content |
| `revisions` | `topicId` → step, `dueDate`, status (`scheduled` / `mastered`), review history |
| `xp` | total plus the award keys already paid (so awards can't be earned twice) |
| `badges` | `badgeId` → `{ earnedOn }`; badges are never taken away |
| `studyDays` | local dates with any learning (last ~120 days kept), for the weekly goal and streak |
| `interview` | `problemId` → attempts: notes per step, architecture, timer, self-assessment |
| `settings` | `weeklyGoal` (0–7), `gamification`, `motion` (`full` by default; `system` or `reduce`) |
| `resume` | the last unit opened, for "Continue where you left off" |
| `levelSeen` | highest character level already celebrated (1–8, default 1); the level itself is derived from `topics` |
| `aiQuestion` | AI interviewer: `current` open question (or null) and `last` graded one (answer, score 0–10, justification, `modelAnswer`, `skipped`, `submittedAt`) |

All dates are local `YYYY-MM-DD` strings. Revision intervals are 3, 7 and 30 days, each counted
from the day the previous review was actually done.

## Reading, writing and safety

- **Reads** migrate older versions, then validate. Data that fails is copied to
  `sdp:corrupt:<time>`, the app starts fresh and shows a notice. Settings → *Unreadable saved
  data* lets you download or delete those copies.
- **Writes** re-read the latest saved state first (read-modify-write), so two open tabs don't
  overwrite each other. Other tabs pick up changes through the `storage` event.
- Data saved by a **newer** app version is never downgraded; it's treated as unreadable and kept.

## Backup, restore and reset (Settings)

- **Export backup** downloads `system-design-prep-backup-YYYY-MM-DD.json`:
  `{ "format": "system-design-prep-backup", "exportedAt": "...", "data": <state> }`.
- **Import** checks the file, shows a summary and asks before replacing. It downloads your
  current progress first, as a safety copy.
- **Reset everything** requires typing `RESET`.

Export now and then, and before clearing browser data or moving to another device.

## Changing the schema

- **Adding a field:** give it a `.default()` in `AppStateSchema`. Old saves still parse; no
  migration needed.
- **Breaking change:** bump `CURRENT_SCHEMA_VERSION`, add `MIGRATIONS[oldVersion]` in
  `lib/storage/migrations.ts` (it turns a version-n object into version n+1), and add a unit
  test with a real old save.
