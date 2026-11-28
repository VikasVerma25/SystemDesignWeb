import { describe, expect, it } from "vitest";
import { seededShuffle } from "@/lib/shuffle";

describe("seededShuffle", () => {
  const items = ["a", "b", "c", "d", "e"];

  it("is deterministic for the same seed", () => {
    expect(seededShuffle(items, "x")).toEqual(seededShuffle(items, "x"));
  });

  it("keeps every item exactly once and does not mutate input", () => {
    const copy = [...items];
    expect([...seededShuffle(items, "y")].sort()).toEqual(copy);
    expect(items).toEqual(copy);
  });

  it("never returns the original order", () => {
    for (let i = 0; i < 200; i++) {
      expect(seededShuffle(["a", "b"], `s${i}`)).not.toEqual(["a", "b"]);
      expect(seededShuffle(items, `s${i}`)).not.toEqual(items);
    }
  });

  it("handles 0 and 1 items", () => {
    expect(seededShuffle([], "z")).toEqual([]);
    expect(seededShuffle(["a"], "z")).toEqual(["a"]);
  });
});
