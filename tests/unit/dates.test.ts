import { describe, expect, it } from "vitest";
import { addDays, daysBetween, isLocalDate, startOfWeek, toLocalDate, todayLocal } from "@/lib/domain/dates";
import { dayLabel, formatLocalDate, formatLongDate } from "@/lib/format";

describe("dates", () => {
  it("formats the local calendar date, not UTC", () => {
    // 23:30 local on Jan 31 is still Jan 31 locally, whatever the UTC date is.
    expect(toLocalDate(new Date(2026, 0, 31, 23, 30))).toBe("2026-01-31");
    expect(todayLocal(() => new Date(2026, 11, 31, 0, 5))).toBe("2026-12-31");
  });

  it("adds days across month, year and leap boundaries", () => {
    expect(addDays("2026-01-30", 3)).toBe("2026-02-02");
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2028-02-27", 3)).toBe("2028-03-01"); // 2028 is a leap year: 28, 29, Mar 1
    expect(addDays("2028-02-29", 3)).toBe("2028-03-03");
    expect(addDays("2027-02-27", 3)).toBe("2027-03-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("is unaffected by DST transitions", () => {
    // EU and US DST change dates in 2026.
    expect(addDays("2026-03-28", 1)).toBe("2026-03-29");
    expect(addDays("2026-03-07", 7)).toBe("2026-03-14");
    expect(daysBetween("2026-03-28", "2026-04-04")).toBe(7);
  });

  it("validates YYYY-MM-DD strictly", () => {
    expect(isLocalDate("2028-02-29")).toBe(true);
    expect(isLocalDate("2027-02-29")).toBe(false);
    expect(isLocalDate("2026-13-01")).toBe(false);
    expect(isLocalDate("2026-1-01")).toBe(false);
    expect(isLocalDate("2026-01-01T00:00:00Z")).toBe(false);
    expect(isLocalDate(20260101)).toBe(false);
  });

  it("finds the Monday of the week", () => {
    expect(startOfWeek("2026-11-28")).toBe("2026-11-23"); // Saturday
    expect(startOfWeek("2026-11-23")).toBe("2026-11-23"); // Monday
    expect(startOfWeek("2026-11-29")).toBe("2026-11-23"); // Sunday
    expect(startOfWeek("2027-01-01")).toBe("2026-12-28"); // across a year
  });

  it("labels days relative to today", () => {
    expect(formatLongDate("2026-11-29")).toBe("Sunday, 29 November");
    expect(dayLabel("2026-11-29", "2026-11-29")).toBe("Today");
    expect(dayLabel("2026-11-28", "2026-11-29")).toBe("Yesterday");
    expect(dayLabel("2026-11-26", "2026-11-29")).toBe("Thursday");
    expect(dayLabel("2026-11-22", "2026-11-29")).toBe(formatLocalDate("2026-11-22", { year: false }));
  });
});
