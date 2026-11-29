import type { Catalog } from "@/content/catalog";
import { startOfWeek, type LocalDate } from "./dates";
import { rubricTotal } from "./interview";
import type { AppState } from "./state";

export type HistoryEvent = {
  date: LocalDate;
  kind: "unit" | "topic" | "review" | "interview" | "badge";
  text: string;
};

/** Everything the learner has done, newest first, derived from saved progress (nothing extra stored). */
export function recentActivity(
  state: AppState,
  catalog: Catalog,
  badgeTitles: Record<string, string>,
  limit = 15,
): HistoryEvent[] {
  const topicTitle = (id: string) => catalog.topicsById.get(id)?.title ?? id;
  const events: HistoryEvent[] = [];

  for (const [key, v] of Object.entries(state.units)) {
    const [topicId, unitId] = key.split("/");
    const unit = catalog.topicsById
      .get(topicId)
      ?.units.find((u) => u.id === unitId);
    if (unit)
      events.push({
        date: v.completedOn,
        kind: "unit",
        text: `Completed "${unit.title}"`,
      });
  }
  for (const [id, v] of Object.entries(state.topics))
    events.push({
      date: v.completedOn,
      kind: "topic",
      text: `Finished the topic ${topicTitle(id)}`,
    });
  for (const r of Object.values(state.revisions))
    for (const h of r.history)
      if (h.outcome !== "snooze")
        events.push({
          date: h.date,
          kind: "review",
          text: `Reviewed ${topicTitle(r.topicId)} (${h.outcome === "remembered" ? "remembered" : "needs another look"})`,
        });
  for (const [pid, p] of Object.entries(state.interview))
    for (const a of p.attempts)
      if (a.submittedOn)
        events.push({
          date: a.submittedOn,
          kind: "interview",
          text: `Practised ${catalog.problemsById.get(pid)?.title ?? pid}: ${rubricTotal(a)} / 24`,
        });
  for (const [id, b] of Object.entries(state.badges))
    events.push({
      date: b.earnedOn,
      kind: "badge",
      text: `Earned the "${badgeTitles[id] ?? id}" badge`,
    });

  // Stable sort keeps insertion order for same-day events; reverse for newest first.
  return events
    .map((e, i) => ({ e, i }))
    .sort((a, b) => b.e.date.localeCompare(a.e.date) || b.i - a.i)
    .slice(0, limit)
    .map(({ e }) => e);
}

/** Share of answered activities that were eventually answered correctly, per stage. */
export function accuracyByStage(state: AppState, catalog: Catalog) {
  const out = new Map<number, { answered: number; correct: number }>();
  for (const [key, a] of Object.entries(state.activities)) {
    const topic = catalog.topicsById.get(key.split("/")[0]);
    if (!topic || a.firstCorrectOn === null) continue; // self-assessed activities have no right answer
    const s = out.get(topic.stage) ?? { answered: 0, correct: 0 };
    s.answered += 1;
    if (a.firstCorrectOn) s.correct += 1;
    out.set(topic.stage, s);
  }
  return out;
}

export type WeakTopic = {
  topicId: string;
  shaky: number;
  answered: number;
  again: number;
};

/**
 * Topics worth practising again: activities that needed more than one try (or were never
 * right), and reviews rated "need another review". Self-assessed activities don't count.
 */
export function weakTopics(
  state: AppState,
  catalog: Catalog,
  limit = 5,
): WeakTopic[] {
  const byTopic = new Map<string, WeakTopic>();
  const get = (topicId: string) => {
    let w = byTopic.get(topicId);
    if (!w)
      byTopic.set(topicId, (w = { topicId, shaky: 0, answered: 0, again: 0 }));
    return w;
  };
  for (const [key, a] of Object.entries(state.activities)) {
    const topicId = key.split("/")[0];
    if (!catalog.topicsById.has(topicId) || a.firstCorrectOn === null) continue;
    const w = get(topicId);
    w.answered += 1;
    if (!(a.attempts === 1 && a.firstCorrectOn)) w.shaky += 1;
  }
  for (const r of Object.values(state.revisions)) {
    if (!catalog.topicsById.has(r.topicId)) continue;
    get(r.topicId).again += r.history.filter(
      (h) => h.outcome === "again",
    ).length;
  }
  return [...byTopic.values()]
    .filter(
      (w) => w.again > 0 || (w.answered >= 2 && w.shaky / w.answered >= 0.4),
    )
    .sort(
      (a, b) =>
        b.again - a.again ||
        b.shaky / Math.max(1, b.answered) - a.shaky / Math.max(1, a.answered),
    )
    .slice(0, limit);
}

/** What was finished this week (Monday to today), from dated records only. */
export function weekRecap(state: AppState, today: LocalDate) {
  const monday = startOfWeek(today);
  const inWeek = (d: LocalDate) => d >= monday && d <= today;
  return {
    topics: Object.values(state.topics).filter((t) => inWeek(t.completedOn))
      .length,
    units: Object.values(state.units).filter((u) => inWeek(u.completedOn))
      .length,
    reviews: Object.values(state.revisions)
      .flatMap((r) => r.history)
      .filter((h) => h.outcome !== "snooze" && inWeek(h.date)).length,
  };
}
