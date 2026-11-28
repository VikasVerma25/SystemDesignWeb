import type { Catalog } from "@/content/catalog";
import type { LocalDate } from "./dates";
import { rubricTotal } from "./interview";
import type { AppState } from "./state";

export type HistoryEvent = {
  date: LocalDate;
  kind: "unit" | "topic" | "review" | "interview" | "badge";
  text: string;
};

/** Everything the learner has done, newest first, derived from saved progress (nothing extra stored). */
export function recentActivity(state: AppState, catalog: Catalog, badgeTitles: Record<string, string>, limit = 15): HistoryEvent[] {
  const topicTitle = (id: string) => catalog.topicsById.get(id)?.title ?? id;
  const events: HistoryEvent[] = [];

  for (const [key, v] of Object.entries(state.units)) {
    const [topicId, unitId] = key.split("/");
    const unit = catalog.topicsById.get(topicId)?.units.find((u) => u.id === unitId);
    if (unit) events.push({ date: v.completedOn, kind: "unit", text: `Completed "${unit.title}"` });
  }
  for (const [id, v] of Object.entries(state.topics))
    events.push({ date: v.completedOn, kind: "topic", text: `Finished the topic ${topicTitle(id)}` });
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
    events.push({ date: b.earnedOn, kind: "badge", text: `Earned the "${badgeTitles[id] ?? id}" badge` });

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
