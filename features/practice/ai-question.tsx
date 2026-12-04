"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { catalog } from "@/content";
import { AI_QUESTION_GAP_MS, aiQuestionXp, askAiQuestion, eligibleTopics, pickTopics, submitAiAnswer } from "@/lib/domain/ai-question";
import { dispatch, getSnapshot, useAppStore } from "@/lib/storage/store";

async function callAi<T>(body: object): Promise<T> {
  const res = await fetch("/api/ai-question", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "The AI interviewer is unavailable.");
  return data as T;
}

const topicTitles = (ids: string[]) => ids.map((id) => catalog.topicsById.get(id)?.title ?? id).join(" + ");

/** Unsent answer, kept on this device until it is scored (survives reloads and failed submits). */
const DRAFT_KEY = "sdp:ai-draft";
function readDraft(questionId: string): string {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
    return d?.id === questionId && typeof d.text === "string" ? d.text : "";
  } catch {
    return "";
  }
}
function writeDraft(questionId: string, text: string | null) {
  try {
    if (text === null) localStorage.removeItem(DRAFT_KEY);
    else localStorage.setItem(DRAFT_KEY, JSON.stringify({ id: questionId, text }));
  } catch {
    // Storage blocked or full: the answer still lives in the text box for this visit.
  }
}

const CHECK_EVERY_MS = 2 * 60_000;

/** Preparation status, shared between the background sync (layout) and the Practice card. */
let prep = { preparing: false, error: null as string | null };
const prepListeners = new Set<() => void>();
function setPrep(patch: Partial<typeof prep>) {
  prep = { ...prep, ...patch };
  for (const l of prepListeners) l();
}
const subscribePrep = (l: () => void) => {
  prepListeners.add(l);
  return () => void prepListeners.delete(l);
};
const SERVER_PREP = { preparing: false, error: null };

/**
 * Mounted once in the root layout: prepares a question by itself (no button) on any page,
 * whenever eligibleTopics allows one. Checks on load and every 2 minutes after; a failed attempt
 * (after the server's own retries) simply waits for the next check.
 */
export function AiQuestionSync() {
  useEffect(() => {
    let busy = false;
    const tick = async () => {
      const state = getSnapshot().state;
      const ids = eligibleTopics(state, catalog, new Date());
      if (busy || !ids.length) return;
      busy = true;
      setPrep({ preparing: true });
      try {
        const topicIds = pickTopics(ids);
        const { question } = await callAi<{ question: string }>({
          mode: "ask",
          topicIds,
          previousQuestion: state.aiQuestion.last?.question,
        });
        dispatch((s) => askAiQuestion(s, { id: crypto.randomUUID(), question, topicIds, now: new Date().toISOString() }));
        setPrep({ error: null });
      } catch (e) {
        setPrep({ error: `${(e as Error).message} Trying again in a couple of minutes.` });
      } finally {
        busy = false;
        setPrep({ preparing: false });
      }
    };
    void tick();
    const timer = setInterval(tick, CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, []);
  return null;
}

/** The Practice page card: shows the open question, takes the answer, shows the last score. */
export function AiQuestion() {
  const snap = useAppStore();
  const id = useId();
  const { preparing, error: prepError } = useSyncExternalStore(subscribePrep, () => prep, () => SERVER_PREP);
  const [grading, setGrading] = useState(false);
  const [gradeError, setError] = useState<string | null>(null);
  /** null = not typed in this visit yet; the saved draft is shown instead. */
  const [typed, setAnswer] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const error = gradeError ?? prepError;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const state = snap?.state;
  if (!state) return null;
  const { current, last } = state.aiQuestion;
  const answer = current ? (typed ?? readDraft(current.id)) : "";

  async function submit() {
    if (!current) return;
    setGrading(true);
    setError(null);
    try {
      const r = await callAi<{ score: number; justification: string }>({ mode: "grade", question: current.question, answer });
      dispatch((s, ctx) =>
        submitAiAnswer(s, ctx, { id: current.id, answer, score: r.score, justification: r.justification, now: new Date().toISOString() }),
      );
      writeDraft(current.id, null);
      setAnswer(null);
      setNow(Date.now()); // else the countdown starts from page-load time ("31 min")
    } catch (e) {
      setError(`${(e as Error).message} Your answer is saved on this device. Please submit again in a few minutes.`);
    } finally {
      setGrading(false);
    }
  }

  const minutesLeft = last ? Math.ceil((Date.parse(last.submittedAt) + AI_QUESTION_GAP_MS - now) / 60_000) : 0;
  const status = current
    ? null
    : preparing
      ? "Your interviewer is preparing a question…"
      : minutesLeft > 0
        ? `Next question in about ${minutesLeft} min.`
        : !eligibleTopics(state, catalog, new Date(now)).length
          ? last
            ? "Complete another technical topic to get your next question."
            : "Complete a technical topic and a question will appear here."
          : null;

  return (
    <section aria-labelledby="ai-q">
      <h2 id="ai-q" className="flex items-center gap-2 text-lg font-semibold">
        <Sparkles className="size-5 text-primary" aria-hidden /> AI interviewer
      </h2>
      <p className="mt-1 mb-4 max-w-2xl text-sm text-muted-foreground">
        One interview question at a time from topics you&apos;ve completed. Answer in your own words. You get a score with feedback and XP
        to match.
      </p>

      <div className="grid gap-4 rounded-xl border bg-card p-4 shadow-xs">
        {current && (
          <div>
            <p className="text-xs text-muted-foreground">{topicTitles(current.topicIds)}</p>
            <p className="mt-1 font-medium whitespace-pre-line">{current.question}</p>
            <label htmlFor={id} className="sr-only">
              Your answer
            </label>
            <textarea
              id={id}
              rows={8}
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                writeDraft(current.id, e.target.value);
              }}
              disabled={grading}
              placeholder="Answer as you would out loud in an interview: approach, trade-offs, failure cases."
              className="mt-3 w-full rounded-lg border bg-background px-3 py-2 text-sm leading-6 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            />
            <Button className="mt-3" disabled={grading || answer.trim().length < 20} onClick={submit}>
              {grading ? "Scoring…" : "Submit answer"}
            </Button>
          </div>
        )}

        <div aria-live="polite" className="text-sm">
          {status && <p className="text-muted-foreground">{status}</p>}
          {error && <p className="text-destructive">{error}</p>}
        </div>

        {last && !current && (
          <div className="border-t pt-4 text-sm">
            <p className="text-xs text-muted-foreground">Last question · {topicTitles(last.topicIds)}</p>
            <p className="mt-1 font-medium whitespace-pre-line">{last.question}</p>
            <p className="mt-3 text-base font-semibold">
              Score {last.score}/10 <span className="text-sm font-normal text-muted-foreground">· +{aiQuestionXp(last.score)} XP</span>
            </p>
            <p className="mt-1 whitespace-pre-line">{last.justification}</p>
            <details className="mt-2 text-muted-foreground">
              <summary className="cursor-pointer">Your answer</summary>
              <p className="mt-1 whitespace-pre-line">{last.answer}</p>
            </details>
          </div>
        )}
      </div>
    </section>
  );
}
