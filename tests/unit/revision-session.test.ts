import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/domain/dates";
import { scheduleOnCompletion } from "@/lib/domain/revision";
import { buildSessionQueue, revisionOverview, SESSION_SIZE } from "@/lib/domain/revision-session";
import { createInitialState, type AppState } from "@/lib/domain/state";
import { makeCatalog, makeTopic } from "../fixtures";

const D = "2026-11-28";
const ids = ["a", "b", "c", "d", "e", "f", "g"];
const catalog = makeCatalog(ids.map((id) => makeTopic(id)));

function withRevisions(entries: [string, string][]): AppState {
  const s = createInitialState();
  for (const [id, due] of entries) s.revisions[id] = { ...scheduleOnCompletion(id, D), dueDate: due };
  return s;
}

describe("revision session queue", () => {
  it("takes the most overdue items first, capped at the session size", () => {
    const s = withRevisions(ids.map((id, i) => [id, addDays(D, -i)])); // g is most overdue
    const q = buildSessionQueue(s, catalog, D);
    expect(q).toHaveLength(SESSION_SIZE);
    expect(q[0]).toBe("g");
    expect(q).not.toContain("a"); // least overdue, waits for next session
  });

  it("excludes items not yet due", () => {
    const s = withRevisions([
      ["a", D],
      ["b", addDays(D, 1)],
    ]);
    expect(buildSessionQueue(s, catalog, D)).toEqual(["a"]);
  });

  it("reviews a specific topic even if not yet due, but never a mastered or unknown one", () => {
    const s = withRevisions([["b", addDays(D, 5)]]);
    s.revisions.c = { ...scheduleOnCompletion("c", D), status: "mastered", dueDate: null };
    s.revisions.ghost = scheduleOnCompletion("ghost", D);
    expect(buildSessionQueue(s, catalog, D, "b")).toEqual(["b"]);
    expect(buildSessionQueue(s, catalog, D, "c")).toEqual([]);
    expect(buildSessionQueue(s, catalog, D, "ghost")).toEqual([]);
    expect(buildSessionQueue(s, catalog, D, "zzz")).toEqual([]);
  });

  it("ignores reviews for topics removed from the course", () => {
    const s = withRevisions([
      ["a", D],
      ["removed", D],
    ]);
    expect(revisionOverview(s, catalog, D).due.map((r) => r.topicId)).toEqual(["a"]);
  });
});
