import { beforeEach, describe, expect, it, vi } from "vitest";
import { createInitialState, CURRENT_SCHEMA_VERSION } from "@/lib/domain/state";
import { recordActivityAttempt } from "@/lib/domain/actions";
import {
  CORRUPT_KEY_PREFIX,
  createLocalStorageService,
  STORAGE_KEY,
  StorageWriteError,
} from "@/lib/storage/local-storage";
import { deserialize, migrate } from "@/lib/storage/migrations";
import { exportState, parseImport } from "@/lib/storage/transfer";
import { makeCatalog, makeTopic } from "../fixtures";

const NOW = new Date("2026-11-28T10:00:00Z");
const svc = () => createLocalStorageService(localStorage, window, () => NOW);

beforeEach(() => localStorage.clear());

describe("loading", () => {
  it("returns the initial state for empty storage without writing", () => {
    const { state, recovered } = svc().load();
    expect(state).toEqual(createInitialState());
    expect(recovered).toBeUndefined();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("round-trips saved state", () => {
    const s = svc();
    s.update((st) => ({ ...st, xp: { total: 42, awarded: { x: 42 } } }));
    expect(svc().load().state.xp.total).toBe(42);
  });

  it("fills defaults for fields missing from an older save", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 1, topics: { a: { completedOn: "2026-11-01" } } }));
    const { state, recovered } = svc().load();
    expect(recovered).toBeUndefined();
    expect(state.topics.a.completedOn).toBe("2026-11-01");
    expect(state.settings.weeklyGoal).toBe(3);
  });

  const corrupt: [string, string][] = [
    ["malformed JSON", "{not json"],
    ["wrong shape", JSON.stringify({ schemaVersion: 1, xp: "lots" })],
    ["bad date", JSON.stringify({ schemaVersion: 1, topics: { a: { completedOn: "28/11/2026" } } })],
    ["no version", JSON.stringify({ topics: {} })],
    ["newer version", JSON.stringify({ schemaVersion: 99 })],
    ["array", "[]"],
  ];
  for (const [name, raw] of corrupt) {
    it(`recovers from ${name}: backs up the raw copy and starts fresh`, () => {
      localStorage.setItem(STORAGE_KEY, raw);
      const { state, recovered } = svc().load();
      expect(state).toEqual(createInitialState());
      expect(recovered?.backupKey).toBe(CORRUPT_KEY_PREFIX + NOW.toISOString());
      expect(localStorage.getItem(recovered!.backupKey)).toBe(raw);
      // Fresh state written, so the next load is clean.
      expect(svc().load().recovered).toBeUndefined();
    });
  }

  it("never overwrites corrupt data it couldn't back up", () => {
    localStorage.setItem(STORAGE_KEY, "{bad");
    const full = {
      getItem: (k: string) => localStorage.getItem(k),
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: (k: string) => localStorage.removeItem(k),
    } as unknown as Storage;
    const s = createLocalStorageService(full, null, () => NOW);
    expect(s.load().recovered?.backupKey).toBe(STORAGE_KEY);
    expect(() => s.update((st) => st)).toThrow(StorageWriteError);
    expect(localStorage.getItem(STORAGE_KEY)).toBe("{bad");
  });
});

describe("updates", () => {
  it("re-reads before writing so two tabs don't overwrite each other", () => {
    const catalog = makeCatalog([makeTopic("a")]);
    const ctx = { catalog, today: "2026-11-28" };
    const tab1 = svc();
    const tab2 = svc();
    tab1.update((s) => recordActivityAttempt(s, ctx, { topicId: "a", unitId: "u1", activityId: "q1", correct: true }));
    tab2.update((s) => recordActivityAttempt(s, ctx, { topicId: "a", unitId: "u2", activityId: "q1", correct: true }));
    expect(Object.keys(svc().load().state.activities).sort()).toEqual(["a/u1/q1", "a/u2/q1"]);
  });

  it("surfaces write failures instead of dropping progress", () => {
    const failing = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {},
    } as unknown as Storage;
    expect(() => createLocalStorageService(failing, null).update((s) => s)).toThrow(StorageWriteError);
  });

  it("notifies on changes from other tabs only for our key", () => {
    const cb = vi.fn();
    const unsub = svc().subscribe(cb);
    window.dispatchEvent(new StorageEvent("storage", { key: "other" }));
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));
    window.dispatchEvent(new StorageEvent("storage", { key: null })); // localStorage.clear() elsewhere
    unsub();
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));
    expect(cb).toHaveBeenCalledTimes(2);
  });

  it("reset removes saved progress", () => {
    const s = svc();
    s.update((st) => ({ ...st, xp: { total: 5, awarded: { k: 5 } } }));
    s.reset();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});

describe("migrations", () => {
  it("runs each step in order up to the target", () => {
    const steps = {
      1: (d: Record<string, unknown>) => ({ ...d, renamed: d.old }),
      2: (d: Record<string, unknown>) => ({ ...d, added: true }),
    };
    expect(migrate({ schemaVersion: 1, old: "x" }, steps, 3)).toEqual({
      ok: true,
      data: { schemaVersion: 3, old: "x", renamed: "x", added: true },
    });
  });

  it("fails clearly when a step is missing or the save is newer", () => {
    expect(migrate({ schemaVersion: 1 }, {}, 2)).toMatchObject({ ok: false, reason: "no migration from v1" });
    expect(migrate({ schemaVersion: CURRENT_SCHEMA_VERSION + 1 })).toMatchObject({ ok: false });
  });

  it("deserialize never throws", () => {
    for (const raw of ["", "null", "42", '"s"', "{"]) expect(deserialize(raw).ok).toBe(false);
  });
});

describe("export / import", () => {
  it("round-trips through a backup file", () => {
    const state = { ...createInitialState(), xp: { total: 70, awarded: { a: 70 } }, topics: { x: { completedOn: "2026-11-01" } } };
    const result = parseImport(exportState(state, NOW));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state).toEqual(state);
      expect(result.summary).toMatchObject({ topicsCompleted: 1, xp: 70 });
      expect(result.exportedAt).toBe(NOW.toISOString());
    }
  });

  it.each([
    ["not JSON", "nope", /valid JSON/],
    ["wrong format", JSON.stringify({ format: "other", data: {} }), /doesn't look like/],
    ["invalid data", JSON.stringify({ format: "system-design-prep-backup", data: { schemaVersion: 1, xp: -1 } }), /couldn't be read/],
  ])("rejects %s", (_name, text, message) => {
    const r = parseImport(text);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(message);
  });
});
