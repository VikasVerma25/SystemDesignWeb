/**
 * Local calendar dates as "YYYY-MM-DD" strings. Never UTC timestamps: a review due
 * "on the 5th" means the learner's 5th, wherever they are. Strings compare correctly
 * with < and >, so no parsing is needed for ordering.
 */
export type LocalDate = string;
export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

const pad = (n: number) => String(n).padStart(2, "0");

/** The calendar date of `d` in the browser's current timezone. */
export function toLocalDate(d: Date): LocalDate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayLocal(clock: Clock = systemClock): LocalDate {
  return toLocalDate(clock());
}

export function isLocalDate(value: unknown): value is LocalDate {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Calendar arithmetic done in UTC so DST changes can't skip or repeat a day. */
export function addDays(date: LocalDate, days: number): LocalDate {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/** Whole days from `a` to `b` (positive when b is later). */
export function daysBetween(a: LocalDate, b: LocalDate): number {
  const toUtc = (s: LocalDate) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86_400_000);
}

/** Monday of the week containing `date` (ISO weeks), for the weekly goal. */
export function startOfWeek(date: LocalDate): LocalDate {
  const [y, m, d] = date.split("-").map(Number);
  const weekday = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // Mon=0
  return addDays(date, -weekday);
}
