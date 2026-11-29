import { z } from "zod";
import { Architecture } from "@/content/schema";
import { isLocalDate } from "@/lib/domain/dates";
import type { RevisionItem } from "@/lib/domain/revision";

export const CURRENT_SCHEMA_VERSION = 1;

const LocalDate = z.string().refine(isLocalDate, "expected YYYY-MM-DD");

const RevisionItemSchema = z.object({
  topicId: z.string(),
  step: z.number().int().min(0),
  dueDate: LocalDate.nullable(),
  status: z.enum(["scheduled", "mastered"]),
  history: z.array(
    z.object({ date: LocalDate, step: z.number().int().min(0), outcome: z.enum(["remembered", "again", "snooze"]) }),
  ),
}) satisfies z.ZodType<RevisionItem>;

const InterviewAttempt = z.object({
  id: z.string(),
  startedOn: LocalDate,
  /** ISO timestamp of the last autosave (ordering only, not scheduling). */
  updatedAt: z.string(),
  timed: z.boolean().default(false),
  /** Seconds spent so far in timed mode (saved periodically, survives refresh). */
  elapsedSec: z.number().min(0).default(0),
  notes: z.record(z.string(), z.string()).default({}),
  architecture: Architecture.default({ nodes: [], edges: [] }),
  /** Self-assessment, 1–4 per rubric dimension. */
  rubric: z.record(z.string(), z.number().int().min(1).max(4)).optional(),
  submittedOn: LocalDate.optional(),
  solutionRevealed: z.boolean().default(false),
});

/**
 * Persisted learner state. Additive optional fields use `.default()` so older
 * saves still parse without a migration; breaking changes bump the version and
 * add a migration in migrations.ts.
 */
export const AppStateSchema = z.object({
  schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
  /** key: "topicId/unitId" */
  units: z.record(z.string(), z.object({ completedOn: LocalDate })).default({}),
  /** key: "topicId/unitId/activityId" */
  activities: z
    .record(
      z.string(),
      z.object({
        attempts: z.number().int().min(1),
        completedOn: LocalDate,
        /** null = activity has no right answer (e.g. short answer); undefined = never correct yet. */
        firstCorrectOn: LocalDate.nullable().optional(),
        lastCorrect: z.boolean().nullable(),
      }),
    )
    .default({}),
  /** key: topicId. Completion is a dated record, never recomputed from content. */
  topics: z.record(z.string(), z.object({ completedOn: LocalDate })).default({}),
  /** key: topicId */
  revisions: z.record(z.string(), RevisionItemSchema).default({}),
  xp: z
    .object({
      total: z.number().int().min(0),
      /** Award keys already paid out; makes every award idempotent. */
      awarded: z.record(z.string(), z.number().int().min(0)),
    })
    .default({ total: 0, awarded: {} }),
  /** key: badgeId */
  badges: z.record(z.string(), z.object({ earnedOn: LocalDate })).default({}),
  /** Distinct local dates with any learning activity (for the weekly goal). */
  studyDays: z.array(LocalDate).default([]),
  /** key: problemId */
  interview: z.record(z.string(), z.object({ attempts: z.array(InterviewAttempt) })).default({}),
  settings: z
    .object({
      /** Study days per week; 0 turns the goal off. */
      weeklyGoal: z.number().int().min(0).max(7).default(3),
      gamification: z.boolean().default(true),
      motion: z.enum(["system", "reduce", "full"]).default("system"),
    })
    .default({ weeklyGoal: 3, gamification: true, motion: "system" }),
  resume: z.object({ topicId: z.string(), unitId: z.string() }).nullable().default(null),
  /** Highest character stage already celebrated (see character.ts). */
  levelSeen: z.number().int().min(1).max(8).default(1),
});

export type AppState = z.infer<typeof AppStateSchema>;
export type InterviewAttempt = z.infer<typeof InterviewAttempt>;
export type Settings = AppState["settings"];

export function createInitialState(): AppState {
  return AppStateSchema.parse({ schemaVersion: CURRENT_SCHEMA_VERSION });
}
