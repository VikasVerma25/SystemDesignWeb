import type { Catalog } from "@/content/catalog";
import type { LocalDate } from "./dates";
import { stageProgress } from "./progress";
import type { AppState } from "./state";

type Badge = {
  id: string;
  title: string;
  description: string;
  earned: (state: AppState, catalog: Catalog) => boolean;
  /** How close the learner is, for badges where that's more than yes/no. */
  progress?: (state: AppState, catalog: Catalog) => { value: number; max: number; label: string };
};

const rubricTotal = (r: Record<string, number> | undefined) => Object.values(r ?? {}).reduce((a, b) => a + b, 0);

export const BADGES: Badge[] = [
  {
    id: "first-lesson",
    title: "First step",
    description: "Completed your first lesson unit.",
    earned: (s) => Object.keys(s.units).length > 0,
  },
  {
    id: "first-topic",
    title: "Topic complete",
    description: "Finished every unit of a topic.",
    earned: (s) => Object.keys(s.topics).length > 0,
  },
  {
    id: "first-review",
    title: "Remembered",
    description: "Completed your first revision.",
    earned: (s) => Object.values(s.revisions).some((r) => r.history.some((h) => h.outcome !== "snooze")),
  },
  {
    id: "first-interview",
    title: "First design",
    description: "Submitted your first interview practice attempt.",
    earned: (s) => Object.values(s.interview).some((p) => p.attempts.some((a) => a.submittedOn)),
  },
  {
    id: "stage-complete",
    title: "Stage cleared",
    description: "Completed every required topic in a stage.",
    earned: (s, c) => c.stages.some((st) => stageProgress(s, c, st.id).complete),
    progress: (s, c) => {
      const best = c.stages
        .map((st) => ({ id: st.id, ...stageProgress(s, c, st.id) }))
        .filter((p) => p.total > 0)
        .sort((a, b) => b.completed / b.total - a.completed / a.total)[0];
      return best ? { value: best.completed, max: best.total, label: `Stage ${best.id}` } : { value: 0, max: 1, label: "" };
    },
  },
  {
    id: "improved-score",
    title: "Getting better",
    description: "Beat your previous best self-assessment on an interview problem.",
    earned: (s) =>
      Object.values(s.interview).some((p) => {
        const totals = p.attempts.filter((a) => a.submittedOn && a.rubric).map((a) => rubricTotal(a.rubric));
        return totals.some((t, i) => i > 0 && t > Math.max(...totals.slice(0, i)));
      }),
  },
];

/** Grant any newly earned badges. Badges are never revoked. */
export function evaluateBadges(state: AppState, catalog: Catalog, today: LocalDate): AppState {
  const newly = BADGES.filter((b) => !(b.id in state.badges) && b.earned(state, catalog));
  if (!newly.length) return state;
  const badges = { ...state.badges };
  for (const b of newly) badges[b.id] = { earnedOn: today };
  return { ...state, badges };
}
