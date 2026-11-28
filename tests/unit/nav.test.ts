import { describe, expect, it } from "vitest";
import { isActive } from "@/lib/nav";

describe("isActive", () => {
  it("matches dashboard only on exact root", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/roadmap", "/")).toBe(false);
  });
  it("matches nested routes but not prefixes of other words", () => {
    expect(isActive("/revision/session", "/revision")).toBe(true);
    expect(isActive("/revisionx", "/revision")).toBe(false);
  });
});
