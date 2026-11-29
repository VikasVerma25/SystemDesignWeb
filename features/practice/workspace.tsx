"use client";

import { ArrowLeft, ArrowRight, Check, Eye, Lightbulb, Lock, Plus, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { INTERVIEW_STEPS, RUBRIC_DIMENSIONS, type InterviewProblem, type RubricDimension } from "@/content/schema";
import {
  currentAttempt,
  getAttempts,
  hasAttemptedCore,
  revealSolution,
  rubricTotal,
  saveArchitecture,
  saveElapsed,
  saveNotes,
  startAttempt,
  submitAttempt,
  TIMED_MINUTES,
} from "@/lib/domain/interview";
import type { InterviewAttempt } from "@/lib/domain/state";
import { formatLocalDate } from "@/lib/format";
import { dispatch, useAppStore } from "@/lib/storage/store";
import { cn } from "@/lib/utils";
import { ArchitectureBuilder } from "./architecture-builder";
import { NotesField } from "./notes-field";
import { ReferenceSolution } from "./reference-solution";
import { RUBRIC, STEP_LABELS } from "./rubric";
import { InterviewTimer } from "./timer";

const MAX_SCORE = RUBRIC_DIMENSIONS.length * 4;
const now = () => new Date().toISOString();

export function PracticeWorkspace({ problem }: { problem: InterviewProblem }) {
  const snap = useAppStore();
  const [showReference, setShowReference] = useState(false);
  if (!snap) return <div className="h-72 animate-pulse rounded-xl bg-muted" aria-busy="true" />;

  const attempts = getAttempts(snap.state, problem.id);
  const current = currentAttempt(snap.state, problem.id);
  const submitted = attempts.filter((a) => a.submittedOn);

  return (
    <div className="grid gap-8">
      {current ? (
        <ActiveAttempt key={current.id} problem={problem} attempt={current} previous={submitted.at(-1) ?? null} />
      ) : (
        <StartPanel problem={problem} hasHistory={submitted.length > 0} />
      )}

      {submitted.length > 0 && <AttemptHistory attempts={submitted} />}

      {!current && submitted.length > 0 && (
        <div>
          {showReference ? (
            <ReferenceSolution problem={problem} />
          ) : (
            <Button variant="outline" onClick={() => setShowReference(true)}>
              <Eye aria-hidden /> View reference solution
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function StartPanel({ problem, hasHistory }: { problem: InterviewProblem; hasHistory: boolean }) {
  const [timed, setTimed] = useState(false);
  return (
    <section aria-labelledby="start" className="rounded-xl border bg-card p-5 sm:p-6">
      <h2 id="start" className="text-lg font-semibold">
        {hasHistory ? "Try it again" : "Start practising"}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        You&apos;ll work through 8 interview steps, writing notes and sketching an architecture. Hints are there if you want them. Your
        draft saves automatically in this browser.
      </p>
      <fieldset className="mt-4 grid gap-2 text-sm">
        <legend className="mb-1 font-medium">Mode</legend>
        <label className="flex items-start gap-2">
          <input type="radio" name="mode" checked={!timed} onChange={() => setTimed(false)} className="mt-1 accent-primary" />
          <span>
            <span className="font-medium">Untimed</span>: take as long as you need. Recommended for a first attempt.
          </span>
        </label>
        <label className="flex items-start gap-2">
          <input type="radio" name="mode" checked={timed} onChange={() => setTimed(true)} className="mt-1 accent-primary" />
          <span>
            <span className="font-medium">Timed mock ({TIMED_MINUTES} min)</span>: a countdown with suggested time per step. Pause any time.
          </span>
        </label>
      </fieldset>
      <Button
        size="lg"
        className="mt-4"
        onClick={() =>
          dispatch((s, ctx) =>
            startAttempt(s, { problemId: problem.id, attemptId: crypto.randomUUID(), timed, today: ctx.today, now: now() }),
          )
        }
      >
        <Plus aria-hidden /> Start {timed ? "timed mock" : "attempt"}
      </Button>
    </section>
  );
}

function ActiveAttempt({
  problem,
  attempt,
  previous,
}: {
  problem: InterviewProblem;
  attempt: InterviewAttempt;
  previous: InterviewAttempt | null;
}) {
  // Index 0..7 = interview steps, 8 = self-assessment.
  const [active, setActive] = useState(0);
  const ref = { problemId: problem.id, attemptId: attempt.id };
  const onRubric = active === INTERVIEW_STEPS.length;
  const step = INTERVIEW_STEPS[active];

  return (
    <div className="grid gap-4">
      {attempt.timed && (
        <InterviewTimer
          initialElapsed={attempt.elapsedSec}
          onSave={(elapsedSec) => dispatch((s) => saveElapsed(s, { ...ref, elapsedSec }))}
        />
      )}
      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="Interview steps" className="min-w-0">
          <ol className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {[...INTERVIEW_STEPS, "rubric" as const].map((s, i) => {
              const filled = s !== "rubric" && (attempt.notes[s] ?? "").trim().length > 0;
              return (
                <li key={s} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    aria-current={i === active ? "step" : undefined}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm whitespace-nowrap transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                      i === active && "bg-section-surface font-medium text-section-ink",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-full border text-[11px]",
                        filled && "border-section bg-section text-section-foreground",
                      )}
                      aria-hidden
                    >
                      {filled ? <Check className="size-3" /> : i + 1}
                    </span>
                    {s === "rubric" ? "Self-assess" : STEP_LABELS[s].title}
                    {filled && <span className="sr-only">(has notes)</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="min-w-0">
          {onRubric ? (
            <RubricPanel problem={problem} attempt={attempt} previous={previous} onBack={() => setActive(active - 1)} />
          ) : (
            <StepPanel key={step} problem={problem} attempt={attempt} index={active} />
          )}
          {!onRubric && (
            <div className="mt-6 flex justify-between gap-2">
              <Button variant="ghost" disabled={active === 0} onClick={() => setActive(active - 1)}>
                <ArrowLeft aria-hidden /> Previous
              </Button>
              <Button onClick={() => setActive(active + 1)}>
                {active === INTERVIEW_STEPS.length - 1 ? "Self-assess" : "Next step"} <ArrowRight aria-hidden />
              </Button>
            </div>
          )}
        </div>
      </div>
      <FullReferenceGate problem={problem} attempt={attempt} />
    </div>
  );
}

function StepPanel({ problem, attempt, index }: { problem: InterviewProblem; attempt: InterviewAttempt; index: number }) {
  const step = INTERVIEW_STEPS[index];
  const data = problem.steps[step];
  const ref = { problemId: problem.id, attemptId: attempt.id };
  const [hints, setHints] = useState(0);
  const [showRef, setShowRef] = useState(false);
  const [shownQs, setShownQs] = useState<Set<number>>(new Set());
  const notes = attempt.notes[step] ?? "";
  const canCompare = notes.trim().length >= 20 || attempt.solutionRevealed;

  return (
    <section aria-labelledby="step-title" className="grid gap-4">
      <div>
        <p className="text-xs text-muted-foreground">
          Step {index + 1} of {INTERVIEW_STEPS.length}
          {attempt.timed && ` · suggested ${STEP_LABELS[step].minutes} min`}
        </p>
        <h2 id="step-title" className="text-xl font-semibold">
          {STEP_LABELS[step].title}
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{data.guidance}</p>
      </div>

      {step === "requirements" && (
        <div className="rounded-lg border bg-card p-4">
          <p className="mb-2 text-sm font-medium">Questions you could ask the interviewer</p>
          <ul className="grid gap-2 text-sm">
            {problem.clarifyingQuestions.map((q, i) => (
              <li key={q.question} className="flex flex-wrap items-start gap-2">
                <span className="flex-1">{q.question}</span>
                {shownQs.has(i) ? (
                  <span className="w-full rounded-md bg-muted/60 px-3 py-1.5 text-muted-foreground">Interviewer: {q.answer}</span>
                ) : (
                  <Button size="xs" variant="outline" onClick={() => setShownQs(new Set(shownQs).add(i))}>
                    Ask
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <NotesField
        label="Your notes"
        initial={notes}
        placeholder={step === "high-level-design" ? "Explain your diagram: what each component does and why it's there." : "Write as you'd speak it in the interview."}
        onSave={(text) => dispatch((s) => saveNotes(s, { ...ref, step, text, now: now() }))}
      />

      {step === "high-level-design" && (
        <div className="grid gap-2">
          <p className="text-sm font-medium">Architecture</p>
          <ArchitectureBuilder
            value={attempt.architecture}
            onChange={(architecture) => dispatch((s) => saveArchitecture(s, { ...ref, architecture, now: now() }))}
          />
        </div>
      )}

      <div className="rounded-lg border p-4">
        <div className="flex flex-wrap gap-2">
          {hints < 2 && (
            <Button size="sm" variant="ghost" onClick={() => setHints(hints + 1)}>
              <Lightbulb aria-hidden /> {hints === 0 ? "Show hint" : "Another hint"} ({2 - hints} left)
            </Button>
          )}
          <Button size="sm" variant="ghost" disabled={!canCompare} onClick={() => setShowRef(!showRef)}>
            {canCompare ? <Eye aria-hidden /> : <Lock aria-hidden />}
            {showRef ? "Hide reference for this step" : "Compare with reference"}
          </Button>
        </div>
        {!canCompare && <p className="mt-2 text-xs text-muted-foreground">Write at least a sentence first; comparing works best after you&apos;ve tried.</p>}
        <div aria-live="polite" className="grid gap-2">
          {hints >= 1 && <p className="mt-3 rounded-md bg-muted/60 px-3 py-2 text-sm"><span className="font-semibold">Hint 1: </span>{data.hints[0]}</p>}
          {hints >= 2 && <p className="rounded-md bg-muted/60 px-3 py-2 text-sm"><span className="font-semibold">Hint 2: </span>{data.hints[1]}</p>}
          {showRef && canCompare && (
            <p className="mt-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm leading-6">
              <span className="font-semibold">Reference: </span>
              {data.reference}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function FullReferenceGate({ problem, attempt }: { problem: InterviewProblem; attempt: InterviewAttempt }) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const ready = hasAttemptedCore(attempt) || attempt.solutionRevealed;

  if (open && ready) return <ReferenceSolution problem={problem} />;
  return (
    <div className="rounded-xl border border-dashed p-4 text-sm">
      {ready ? (
        <Button variant="outline" onClick={() => setOpen(true)}>
          <Eye aria-hidden /> Show full reference solution
        </Button>
      ) : confirming ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex-1">
            You haven&apos;t written requirements and a design yet. Seeing the answer first makes the practice much less useful. Reveal
            anyway?
          </p>
          <Button
            variant="outline"
            onClick={() => {
              dispatch((s) => revealSolution(s, { problemId: problem.id, attemptId: attempt.id }));
              setOpen(true);
            }}
          >
            Reveal anyway
          </Button>
          <Button variant="ghost" onClick={() => setConfirming(false)}>
            Keep trying
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex-1 text-muted-foreground">
            The full reference solution unlocks once you&apos;ve written requirements and a high-level design.
          </p>
          <Button variant="ghost" onClick={() => setConfirming(true)}>
            <Lock aria-hidden /> Reveal now
          </Button>
        </div>
      )}
    </div>
  );
}

function RubricPanel({
  problem,
  attempt,
  previous,
  onBack,
}: {
  problem: InterviewProblem;
  attempt: InterviewAttempt;
  previous: InterviewAttempt | null;
  onBack: () => void;
}) {
  const [scores, setScores] = useState<Partial<Record<RubricDimension, number>>>({});
  const complete = RUBRIC_DIMENSIONS.every((d) => scores[d]);

  return (
    <section aria-labelledby="rubric-title" className="grid gap-4">
      <div>
        <h2 id="rubric-title" className="text-xl font-semibold">
          Self-assessment
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Rate yourself honestly on each area, ideally after comparing with the reference. This is for your own tracking; a different
          design can score just as well.
        </p>
      </div>
      {RUBRIC_DIMENSIONS.map((d) => (
        <fieldset key={d} className="rounded-lg border p-4">
          <legend className="px-1 text-sm font-semibold">{RUBRIC[d].title}</legend>
          <div className="grid gap-2 sm:grid-cols-4">
            {RUBRIC[d].levels.map((text, i) => (
              <label
                key={text}
                className={cn(
                  "flex cursor-pointer gap-2 rounded-md border px-3 py-2 text-xs leading-5 hover:bg-muted/60 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                  scores[d] === i + 1 && "border-primary bg-primary/5",
                )}
              >
                <input
                  type="radio"
                  name={`rubric-${d}`}
                  value={i + 1}
                  checked={scores[d] === i + 1}
                  onChange={() => setScores({ ...scores, [d]: i + 1 })}
                  className="mt-0.5 accent-primary"
                />
                <span>
                  <span className="font-semibold">{i + 1}</span> · {text}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft aria-hidden /> Back to steps
        </Button>
        <Button
          size="lg"
          disabled={!complete}
          onClick={() =>
            dispatch((s, ctx) =>
              submitAttempt(s, ctx, {
                problemId: problem.id,
                attemptId: attempt.id,
                rubric: scores as Record<RubricDimension, number>,
                now: now(),
              }),
            )
          }
        >
          <Check aria-hidden /> Submit attempt
        </Button>
      </div>
      {previous && (
        <p className="text-xs text-muted-foreground">
          Last time you scored {rubricTotal(previous)} / {MAX_SCORE} ({formatLocalDate(previous.submittedOn!, { year: false })}).
        </p>
      )}
    </section>
  );
}

function AttemptHistory({ attempts }: { attempts: InterviewAttempt[] }) {
  const totals = attempts.map((a) => rubricTotal(a) ?? 0);
  const best = Math.max(...totals);
  return (
    <section aria-labelledby="history" className="rounded-xl border bg-card p-5 sm:p-6">
      <h2 id="history" className="mb-3 text-lg font-semibold">
        Your attempts
      </h2>
      <ol className="grid gap-2 text-sm">
        {attempts.map((a, i) => {
          const total = totals[i];
          const improved = i > 0 && total > Math.max(...totals.slice(0, i));
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-lg border px-4 py-2">
              <span className="font-medium">Attempt {i + 1}</span>
              <span className="text-muted-foreground">
                {formatLocalDate(a.submittedOn!)}
                {a.timed ? " · timed" : ""}
              </span>
              <span className="ml-auto font-mono font-semibold" data-testid="attempt-score">
                {total} / {MAX_SCORE}
              </span>
              {improved && (
                <span className="flex items-center gap-1 text-xs font-medium text-success-ink">
                  <TrendingUp className="size-3.5" aria-hidden /> New best
                </span>
              )}
              {!improved && total === best && attempts.length > 1 && <span className="text-xs text-muted-foreground">Best</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Used by the practice hub. */
export function problemStatus(attempts: InterviewAttempt[]) {
  const submitted = attempts.filter((a) => a.submittedOn);
  const best = submitted.length ? Math.max(...submitted.map((a) => rubricTotal(a) ?? 0)) : null;
  const draft = attempts.some((a) => !a.submittedOn);
  return { submitted: submitted.length, best, draft, max: MAX_SCORE };
}
