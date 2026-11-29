import { beforeEach, describe, expect, it } from "vitest";
import { acknowledgeLevel, CHARACTER_STAGES, characterStage, pendingLevelUp } from "@/lib/domain/character";
import { createInitialState, type AppState } from "@/lib/domain/state";
import { createLocalStorageService, STORAGE_KEY } from "@/lib/storage/local-storage";
import { parseImport, exportState } from "@/lib/storage/transfer";
import { makeCatalog, makeTopic } from "../fixtures";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `t${i}`);
const catalogOf = (n: number, optional = 0) =>
  makeCatalog([...ids(n).map((id) => makeTopic(id)), ...ids(optional).map((id) => makeTopic(`opt-${id}`, { optional: true }))]);
const withTopics = (n: number, base: AppState = createInitialState()): AppState => ({
  ...base,
  topics: Object.fromEntries(ids(n).map((id) => [id, { completedOn: "2026-11-28" }])),
});

// 20 required topics: thresholds 0/5/15/30/45/60/80/100% are 0,1,3,6,9,12,16,20 topics.
const catalog = catalogOf(20);
const stageAt = (done: number, c = catalog) => characterStage(withTopics(done), c).current.stage;

describe("stage thresholds", () => {
  it("has 8 stages with increasing thresholds and one image each", () => {
    expect(CHARACTER_STAGES).toHaveLength(8);
    expect(CHARACTER_STAGES[0].minRatio).toBe(0);
    expect(CHARACTER_STAGES[7].minRatio).toBe(1);
    CHARACTER_STAGES.slice(1).forEach((s, i) => expect(s.minRatio).toBeGreaterThan(CHARACTER_STAGES[i].minRatio));
    expect(new Set(CHARACTER_STAGES.map((s) => s.image)).size).toBe(8);
  });

  it.each([
    [0, 1],
    [1, 2],
    [2, 2],
    [3, 3],
    [5, 3],
    [6, 4],
    [9, 5],
    [12, 6],
    [15, 6],
    [16, 7],
    [19, 7],
    [20, 8],
  ])("%i of 20 topics is stage %i", (done, stage) => expect(stageAt(done)).toBe(stage));

  it("needs every required topic for the top stage (no rounding up)", () => {
    const big = catalogOf(250);
    expect(stageAt(249, big)).toBe(7); // 99.6% would round to 100
    expect(stageAt(250, big)).toBe(8);
  });

  it("ignores optional topics", () => {
    const c = catalogOf(20, 5);
    const s = {
      ...withTopics(0),
      topics: { "opt-t0": { completedOn: "2026-11-28" } },
    };
    expect(characterStage(s, c).current.stage).toBe(1);
  });

  it("starts at stage 1 with no topics, and jumps when thresholds coincide", () => {
    expect(characterStage(createInitialState(), makeCatalog([])).current.stage).toBe(1);
    expect(stageAt(1, catalogOf(2))).toBe(5); // 1/2 topics clears 5% through 45% at once
  });

  it("reports progress to the next stage in topics", () => {
    expect(characterStage(withTopics(7), catalog)).toMatchObject({
      current: { stage: 4 },
      next: { stage: 5 },
      done: 1,
      of: 3,
      remaining: 2,
    });
    expect(characterStage(withTopics(20), catalog)).toMatchObject({
      current: { stage: 8 },
      next: null,
      remaining: 0,
    });
  });
});

describe("restored progress", () => {
  beforeEach(() => localStorage.clear());

  it("recalculates the stage from saved topics", () => {
    createLocalStorageService(localStorage).replace(withTopics(9));
    const { state } = createLocalStorageService(localStorage).load();
    expect(characterStage(state, catalog).current.stage).toBe(5);
  });

  it("celebrates an older save without levelSeen once, at its current stage", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 1, topics: withTopics(9).topics }));
    const { state } = createLocalStorageService(localStorage).load();
    expect(state.levelSeen).toBe(1);
    expect(pendingLevelUp(state, catalog)?.stage).toBe(5);
    expect(pendingLevelUp(acknowledgeLevel(state, { catalog }), catalog)).toBeNull();
  });

  it("has nothing to celebrate (or save) for a new learner", () => {
    const s = createInitialState();
    expect(pendingLevelUp(s, catalog)).toBeNull();
    expect(acknowledgeLevel(s, { catalog })).toBe(s);
  });

  it("keeps levelSeen through export and import", () => {
    const s = acknowledgeLevel(withTopics(9), { catalog });
    const imported = parseImport(exportState(s));
    expect(imported.ok && imported.state.levelSeen).toBe(5);
    expect(imported.ok && pendingLevelUp(imported.state, catalog)).toBeNull();
  });
});

describe("level-up celebration", () => {
  const seen = (done: number) => acknowledgeLevel(withTopics(done), { catalog });

  it("is pending once after crossing a threshold, then never again", () => {
    let s = withTopics(5, seen(5)); // stage 3, acknowledged
    expect(pendingLevelUp(s, catalog)).toBeNull();
    s = withTopics(6, s); // crosses into stage 4
    expect(pendingLevelUp(s, catalog)?.stage).toBe(4);
    s = acknowledgeLevel(s, { catalog });
    expect(pendingLevelUp(s, catalog)).toBeNull();
    // A reload reads the same saved state: still nothing to show.
    localStorage.clear();
    createLocalStorageService(localStorage).replace(s);
    expect(pendingLevelUp(createLocalStorageService(localStorage).load().state, catalog)).toBeNull();
  });

  it("does not replay after dropping a stage (new topics added) and climbing back", () => {
    const s = seen(6); // stage 4 seen
    const grown = catalogOf(40); // 6/40 = 15%: stage 3
    expect(characterStage(s, grown).current.stage).toBe(3);
    const back = acknowledgeLevel(withTopics(12, s), { catalog: grown }); // 12/40 = 30%: stage 4 again
    expect(pendingLevelUp(withTopics(12, s), grown)).toBeNull();
    expect(back.levelSeen).toBe(4);
  });

  it("acknowledging is a no-op once up to date", () => {
    const s = seen(6);
    expect(acknowledgeLevel(s, { catalog })).toBe(s);
  });
});
