import { daysBetween, type LocalDate } from "@/lib/domain/dates";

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

/** "2026-11-29" -> "Sunday, 29 November". */
export function formatLongDate(date: LocalDate) {
  return `${weekday(date)}, ${utc(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}`;
}

const utc = (date: LocalDate) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const weekday = (date: LocalDate) => utc(date).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });

/** "Today", "Yesterday", a weekday within the last week, otherwise "Tue, 1 Dec". */
export function dayLabel(date: LocalDate, today: LocalDate) {
  const days = daysBetween(date, today);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 7) return weekday(date);
  return formatLocalDate(date, { year: false });
}

export const minutes = (n: number) => `${n} min`;

/** "Load levelling & queues" -> "load-levelling-queues": ids for lesson headings. */
export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
