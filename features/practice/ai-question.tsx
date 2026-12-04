"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { catalog } from "@/content";
import { AI_QUESTION_GAP_MS, aiQuestionXp, askAiQuestion, eligibleTopics, pickTopics, skipAiQuestion, submitAiAnswer } from "@/lib/domain/ai-question";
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
const MIN_ANSWER_CHARS = 20;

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
  const [grading, setGrading] = useState<"grade" | "skip" | null>(null);
  const [confirmingSkip, setConfirmingSkip] = useState(false);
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
  const answerChars = answer.trim().length;

  /** "grade" scores the answer; "skip" ("I don't know") only fetches the model answer. */
  async function submit(mode: "grade" | "skip") {
    if (!current) return;
    setGrading(mode);
    setError(null);
    try {
      const now = new Date().toISOString();
      if (mode === "skip") {
        const { modelAnswer } = await callAi<{ modelAnswer: string }>({ mode: "solve", question: current.question });
        dispatch((s) => skipAiQuestion(s, { id: current.id, modelAnswer, now }));
      } else {
        const r = await callAi<{ score: number; justification: string; modelAnswer: string }>({
          mode: "grade",
          question: current.question,
          answer,
        });
        const { score, justification, modelAnswer } = r;
        dispatch((s, ctx) => submitAiAnswer(s, ctx, { id: current.id, answer, score, justification, modelAnswer, now }));
      }
      writeDraft(current.id, null);
      setAnswer(null);
      setConfirmingSkip(false);
      setNow(Date.now()); // else the countdown starts from page-load time ("31 min")
    } catch (e) {
      const msg = (e as Error).message;
      setError(
        mode === "skip"
          ? `${msg} Couldn't get the answer. Please try again in a few minutes.`
          : `${msg} Your answer is saved on this device. Please submit again in a few minutes.`,
      );
    } finally {
      setGrading(null);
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
              disabled={!!grading}
              aria-describedby={answerChars < MIN_ANSWER_CHARS ? `${id}-hint` : undefined}
              placeholder="Answer as you would out loud in an interview: approach, trade-offs, failure cases."
              className="mt-3 w-full rounded-lg border bg-background px-3 py-2 text-sm leading-6 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            />
            {answerChars < MIN_ANSWER_CHARS && (
              <p id={`${id}-hint`} className="mt-1 text-xs text-muted-foreground">
                Write at least {MIN_ANSWER_CHARS} characters to submit ({answerChars}/{MIN_ANSWER_CHARS}).
              </p>
            )}
            {confirmingSkip ? (
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-dashed p-3 text-sm">
                <p className="flex-1">
                  This closes the question with 0 XP and shows a strong answer. Your next question comes in 30 minutes. Show the answer?
                </p>
                <Button variant="outline" disabled={!!grading} onClick={() => submit("skip")}>
                  {grading === "skip" ? "Getting the answer…" : "Show the answer"}
                </Button>
                <Button variant="ghost" disabled={!!grading} onClick={() => setConfirmingSkip(false)}>
                  Keep trying
                </Button>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button disabled={!!grading || answerChars < MIN_ANSWER_CHARS} onClick={() => submit("grade")}>
                  {grading === "grade" ? "Scoring…" : "Submit answer"}
                </Button>
                <Button variant="ghost" disabled={!!grading} onClick={() => setConfirmingSkip(true)}>
                  I don&apos;t know, show the answer
                </Button>
              </div>
            )}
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
            {last.skipped ? (
              <p className="mt-3 text-base font-semibold">
                Skipped <span className="text-sm font-normal text-muted-foreground">· 0 XP</span>
              </p>
            ) : (
              <>
                <p className="mt-3 text-base font-semibold">
                  Score {last.score}/10 <span className="text-sm font-normal text-muted-foreground">· +{aiQuestionXp(last.score)} XP</span>
                </p>
                <p className="mt-1 whitespace-pre-line">{last.justification}</p>
              </>
            )}
            {last.modelAnswer && (
              <div className="mt-3 rounded-lg bg-muted/50 p-3">
                <p className="font-semibold">A strong answer</p>
                <p className="mt-1 whitespace-pre-line">{last.modelAnswer}</p>
              </div>
            )}
            {last.answer && (
              <details className="mt-2 text-muted-foreground">
                <summary className="cursor-pointer">Your answer</summary>
                <p className="mt-1 whitespace-pre-line">{last.answer}</p>
              </details>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
