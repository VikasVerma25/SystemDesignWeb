import type { Catalog } from "@/content/catalog";
import { overallProgress } from "./progress";
import type { AppState } from "./state";

/**
 * The learner's character. The stage is always derived from completed required
 * topics (overallProgress); the only stored value is `levelSeen`, the highest
 * stage already celebrated. Art lives in public/character (see README).
 */
export const CHARACTER_STAGES = [
  {
    stage: 1,
    name: "Curious Learner",
    minRatio: 0,
    look: "holding a notebook, thinking",
  },
  {
    stage: 2,
    name: "Junior Builder",
    minRatio: 0.05,
    look: "with a laptop and a tool pouch",
  },
  {
    stage: 3,
    name: "Rising Engineer",
    minRatio: 0.15,
    look: "raising a fist, holding a tablet",
  },
  {
    stage: 4,
    name: "Systems Thinker",
    minRatio: 0.3,
    look: "surrounded by floating diagrams",
  },
  {
    stage: 5,
    name: "Reliability Engineer",
    minRatio: 0.45,
    look: "arms crossed, with a gear backpack",
  },
  {
    stage: 6,
    name: "Cloud Operator",
    minRatio: 0.6,
    look: "sitting on a server rack with a coffee",
  },
  {
    stage: 7,
    name: "Architect",
    minRatio: 0.8,
    look: "in a long coat, presenting a cloud diagram",
  },
  {
    stage: 8,
    name: "Principal Architect",
    minRatio: 1,
    look: "in a gold robe with a glowing aura",
  },
].map((s) => ({ ...s, image: `/character/stage-${s.stage}.webp` }));

export type CharacterStage = (typeof CHARACTER_STAGES)[number];

/** Topics needed for a stage. Counts, not rounded percent, so 99.6% is never the top stage. */
const topicsFor = (s: CharacterStage, total: number) => Math.ceil(s.minRatio * total);

export function characterStage(state: AppState, catalog: Catalog) {
  const { completed, total } = overallProgress(state, catalog);
  const current = total ? CHARACTER_STAGES.findLast((s) => completed >= topicsFor(s, total))! : CHARACTER_STAGES[0];
  const next = total ? CHARACTER_STAGES.find((s) => completed < topicsFor(s, total)) : CHARACTER_STAGES[1];
  return {
    current,
    next: next ?? null,
    /** Progress from this stage's threshold to the next, in topics. */
    done: next ? completed - topicsFor(current, total) : 0,
    of: next ? topicsFor(next, total) - topicsFor(current, total) : 0,
    remaining: next ? topicsFor(next, total) - completed : 0,
  };
}

/** The stage to celebrate, or null. A save from before this feature celebrates its current stage once. */
export function pendingLevelUp(state: AppState, catalog: Catalog): CharacterStage | null {
  const { current } = characterStage(state, catalog);
  return current.stage > state.levelSeen ? current : null;
}

/** High-water mark: dropping a stage (new topics added) and climbing back doesn't celebrate twice. */
export function acknowledgeLevel(state: AppState, ctx: { catalog: Catalog }): AppState {
  const stage = Math.max(state.levelSeen, characterStage(state, ctx.catalog).current.stage);
  return stage === state.levelSeen ? state : { ...state, levelSeen: stage };
}
