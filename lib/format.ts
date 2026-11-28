import type { LocalDate } from "@/lib/domain/dates";

/** "2026-12-01" -> "Tue, 1 Dec 2026". Formatted in UTC so the calendar date never shifts. */
export function formatLocalDate(date: LocalDate, opts: { year?: boolean } = { year: true }) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(opts.year ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
}

export const minutes = (n: number) => `${n} min`;
