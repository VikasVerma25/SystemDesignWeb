import type { LocalDate } from "@/lib/domain/dates";
import type { AppState } from "@/lib/domain/state";
import { decodeState } from "./migrations";

export const BACKUP_FORMAT = "system-design-prep-backup";

export function exportState(state: AppState, now: Date = new Date()): string {
  return JSON.stringify({ format: BACKUP_FORMAT, exportedAt: now.toISOString(), data: state }, null, 2);
}

export function backupFilename(today: LocalDate) {
  return `system-design-prep-backup-${today}.json`;
}

export function summarize(state: AppState) {
  return {
    topicsCompleted: Object.keys(state.topics).length,
    unitsCompleted: Object.keys(state.units).length,
    xp: state.xp.total,
    badges: Object.keys(state.badges).length,
    reviewsScheduled: Object.values(state.revisions).filter((r) => r.status === "scheduled").length,
    interviewAttempts: Object.values(state.interview).reduce((n, p) => n + p.attempts.length, 0),
  };
}

export type ImportResult =
  | { ok: true; state: AppState; summary: ReturnType<typeof summarize>; exportedAt: string | null }
  | { ok: false; error: string };

/** Validates a backup file. Does not write anything; the caller confirms and replaces. */
export function parseImport(text: string): ImportResult {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file isn't valid JSON." };
  }
  if (typeof file !== "object" || file === null || (file as { format?: unknown }).format !== BACKUP_FORMAT)
    return { ok: false, error: "This doesn't look like a System Design Prep backup file." };

  const { data, exportedAt } = file as { data?: unknown; exportedAt?: unknown };
  const decoded = decodeState(data);
  if (!decoded.ok) return { ok: false, error: `The backup couldn't be read (${decoded.reason}).` };
  return {
    ok: true,
    state: decoded.state,
    summary: summarize(decoded.state),
    exportedAt: typeof exportedAt === "string" ? exportedAt : null,
  };
}
