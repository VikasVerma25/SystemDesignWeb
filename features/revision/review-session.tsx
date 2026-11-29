"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  BellOff,
  CalendarClock,
  Check,
  Eye,
  Keyboard,
  RefreshCw,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { CelebrationBurst } from "@/components/celebration-burst";
import { EmptyState } from "@/components/empty-state";
import { ProgressBar } from "@/components/progress-bar";
import { catalog } from "@/content";
import type { Topic } from "@/content/schema";
import { VISUALS } from "@/features/learning/visuals";
import { recordReview } from "@/lib/domain/actions";
import { todayLocal } from "@/lib/domain/dates";
import type { ReviewOutcome } from "@/lib/domain/revision";
import { buildSessionQueue } from "@/lib/domain/revision-session";
import { formatLocalDate } from "@/lib/format";
import { dispatch, useAppStore } from "@/lib/storage/store";
import { cn } from "@/lib/utils";

type Result = {
  topicId: string;
  outcome: ReviewOutcome;
  nextDue: string | null;
};

export function ReviewSession() {
  const snap = useAppStore();
  const topicParam = useSearchParams().get("topic");
  // The queue is fixed when the session starts, so items don't vanish as they're rated.
  const [queue, setQueue] = useState<string[] | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  if (snap && queue === null)
    setQueue(buildSessionQueue(snap.state, catalog, todayLocal(), topicParam));

  if (!snap || queue === null)
    return (
      <div
        className="h-64 animate-pulse rounded-xl bg-muted"
        aria-busy="true"
      />
    );

  if (queue.length === 0)
    return (
      <EmptyState
        icon={Check}
        title="No reviews are due"
        description="You're all caught up. Due reviews appear on your dashboard when you open the app."
        action={{ href: "/revision", label: "Back to revision" }}
      />
    );

  const index = results.length;
  if (index >= queue.length) return <SessionSummary results={results} />;

  const topic = catalog.topicsById.get(queue[index])!;
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-heading text-lg font-semibold">
              Card {index + 1} of {queue.length}
            </span>
            <span className="text-sm text-muted-foreground">
              <span className="font-medium text-success-ink">
                {results.filter((r) => r.outcome === "remembered").length} got
                it
              </span>{" "}
              · {results.filter((r) => r.outcome === "again").length} again
            </span>
          </p>
          <Link
            href="/revision"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            End session
          </Link>
        </div>
        <ProgressBar
          value={index}
          max={queue.length}
          label="Review session progress"
        />
      </div>
      {/* A deck: one card edge peeks out per topic still waiting (up to two). */}
      <div
        className="relative"
        style={{
          paddingBottom: `${Math.min(2, queue.length - index - 1) * 6}px`,
        }}
      >
        {queue.length - index > 2 && (
          <div
            aria-hidden
            className="absolute inset-x-6 top-6 bottom-0 rounded-xl border bg-card opacity-60 shadow-(--shadow-card)"
          />
        )}
        {queue.length - index > 1 && (
          <div
            aria-hidden
            className="absolute inset-x-3 top-3 bottom-1.5 rounded-xl border bg-card opacity-80 shadow-(--shadow-card)"
          />
        )}
        <TopicReview
          key={topic.id}
          topic={topic}
          onRated={(outcome) => {
            const state = dispatch((s, ctx) =>
              recordReview(s, ctx, { topicId: topic.id, outcome }),
            );
            return state.revisions[topic.id]?.dueDate ?? null;
          }}
          onNext={(r) => setResults([...results, r])}
          isLast={index === queue.length - 1}
        />
      </div>
      <p className="flex items-center gap-2 text-xs text-muted-foreground max-sm:hidden">
        <Keyboard className="size-3.5" aria-hidden /> Space reveals the next
        answer or continues · 1, 2, 3 rate the topic
      </p>
    </div>
  );
}

/** Rating buttons in the design's order; the number is the keyboard shortcut. */
const RATINGS = [
  ["again", "Need another review", RefreshCw, "outline"],
  ["remembered", "Got it", Check, "default"],
  ["snooze", "Snooze to tomorrow", BellOff, "ghost"],
] as const;

const STEPS = ["Recall", "Check", "Apply", "Rate"] as const;

function TopicReview({
  topic,
  onRated,
  onNext,
  isLast,
}: {
  topic: Topic;
  onRated: (o: ReviewOutcome) => string | null;
  onNext: (r: Result) => void;
  isLast: boolean;
}) {
  const [step, setStep] = useState(0);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [applyShown, setApplyShown] = useState(false);
  const [rated, setRated] = useState<Result | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const r = topic.revision;
  const Visual = r.visual ? VISUALS[r.visual] : null;

  const go = (s: number) => {
    setStep(s);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const rate = (outcome: ReviewOutcome) => {
    const nextDue = onRated(outcome);
    setRated({ topicId: topic.id, outcome, nextDue });
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  // Space advances (reveal, then continue); 1-3 rate. Ignored while a control has focus, so Space still presses buttons.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target as Element).closest?.(
          "button, a, input, textarea, select, summary, [role=slider]",
        )
      )
        return;
      if (e.key === " ") {
        e.preventDefault();
        if (rated) return onNext(rated);
        if (step === 0) {
          const hidden = r.recallQuestions.findIndex(
            (_, i) => !revealed.has(i),
          );
          return hidden === -1
            ? go(1)
            : setRevealed(new Set(revealed).add(hidden));
        }
        if (step === 2 && !applyShown) return setApplyShown(true);
        if (step < 3) go(step + 1);
      } else if (step === 3 && !rated && ["1", "2", "3"].includes(e.key)) {
        rate(RATINGS[Number(e.key) - 1][0]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <article
      className="relative rounded-xl border bg-card p-5 shadow-(--shadow-card) sm:p-6"
      aria-labelledby="review-topic"
    >
      <h2 id="review-topic" className="text-2xl font-semibold tracking-tight">
        {topic.title}
      </h2>
      <ol
        className="mt-3 mb-6 flex flex-wrap gap-2 text-xs"
        aria-label="Review steps"
      >
        {STEPS.map((s, i) => (
          <li
            key={s}
            aria-current={i === step ? "step" : undefined}
            className={cn(
              "rounded-full border px-2.5 py-1",
              i === step
                ? "border-primary bg-primary/10 font-medium"
                : "text-muted-foreground",
              i < step && "border-primary/30",
            )}
          >
            {i + 1}. {s}
          </li>
        ))}
      </ol>

      <h3
        ref={headingRef}
        tabIndex={-1}
        className="mb-3 font-semibold outline-none"
      >
        {
          [
            "Answer from memory first",
            "Check your understanding",
            "Apply it",
            "How did it go?",
          ][step]
        }
      </h3>

      {step === 0 && (
        <div className="grid gap-3">
          <p className="text-sm text-muted-foreground">
            Try to answer each question in your head (or out loud) before
            revealing it.
          </p>
          {r.recallQuestions.map((q, i) => (
            <div key={q.question} className="rounded-lg border px-4 py-3">
              <p className="font-medium">{q.question}</p>
              {revealed.has(i) ? (
                <p className="mt-2 rounded-md bg-muted/60 px-3 py-2 text-sm leading-6">
                  {q.answer}
                </p>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-2"
                  onClick={() => setRevealed(new Set(revealed).add(i))}
                >
                  <Eye aria-hidden /> Reveal answer
                </Button>
              )}
            </div>
          ))}
          <div>
            <Button onClick={() => go(1)}>
              Continue <ArrowRight aria-hidden />
            </Button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="grid gap-4 text-sm leading-6">
          <p className="text-[15px]">{r.summary}</p>
          {Visual && (
            <details className="rounded-lg border px-4 py-3">
              <summary className="cursor-pointer font-medium">
                Replay the diagram
              </summary>
              <Visual />
            </details>
          )}
          <div className="rounded-lg border border-warning-border bg-warning-surface px-4 py-3">
            <p className="font-semibold">Common mistakes</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {r.commonMistakes.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
          <div>
            <Button onClick={() => go(2)}>
              Continue <ArrowRight aria-hidden />
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-3 text-sm leading-6">
          <p className="text-[15px] font-medium">
            {r.applicationQuestion.question}
          </p>
          {applyShown ? (
            <p className="rounded-md bg-muted/60 px-3 py-2">
              {r.applicationQuestion.answer}
            </p>
          ) : (
            <div>
              <Button variant="outline" onClick={() => setApplyShown(true)}>
                <Eye aria-hidden /> Show a strong answer
              </Button>
            </div>
          )}
          <div>
            <Button onClick={() => go(3)}>
              Continue <ArrowRight aria-hidden />
            </Button>
          </div>
        </div>
      )}

      {step === 3 && !rated && (
        <div className="grid gap-3">
          <p className="text-sm text-muted-foreground">
            Be honest; this only decides when you see it next.
          </p>
          <div className="flex flex-wrap gap-2">
            {RATINGS.map(([outcome, label, Icon, variant], i) => (
              <Button
                key={outcome}
                size="lg"
                variant={variant}
                aria-keyshortcuts={String(i + 1)}
                onClick={() => rate(outcome)}
              >
                <Icon aria-hidden /> {label}
                <kbd
                  aria-hidden
                  className="ml-1 rounded border border-current/25 px-1.5 font-mono text-[11px] opacity-70 max-sm:hidden"
                >
                  {i + 1}
                </kbd>
              </Button>
            ))}
          </div>
        </div>
      )}

      {rated && (
        <div className="grid gap-4" aria-live="polite">
          <NextDue result={rated} />
          <div>
            <Button size="lg" onClick={() => onNext(rated)}>
              {isLast ? "Finish session" : "Next topic"}{" "}
              <ArrowRight aria-hidden />
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}

function NextDue({ result }: { result: Result }) {
  if (!result.nextDue)
    return (
      <p
        className="flex items-center gap-2 font-medium"
        data-testid="next-review"
      >
        <span className="relative">
          <Award className="sdp-pop size-5 text-success" aria-hidden />
          <CelebrationBurst count={10} distance={24} />
        </span>
        Mastered! That was the final review for this topic.
      </p>
    );
  return (
    <p className="flex items-center gap-2" data-testid="next-review">
      <CalendarClock className="size-5 text-muted-foreground" aria-hidden />
      <span>
        Next review: <strong>{formatLocalDate(result.nextDue)}</strong>
      </span>
    </p>
  );
}

function SessionSummary({ results }: { results: Result[] }) {
  return (
    <section
      className="rounded-xl border bg-card p-6"
      aria-labelledby="session-done"
    >
      <h2
        id="session-done"
        className="flex items-center gap-3 text-xl font-semibold"
      >
        <span className="relative grid size-10 place-items-center rounded-full bg-section text-section-foreground">
          <Check className="sdp-pop size-5" aria-hidden />
          <CelebrationBurst />
        </span>
        Session complete
      </h2>
      <ul className="mt-4 grid gap-2 text-sm">
        {results.map((r) => (
          <li
            key={r.topicId}
            className="flex flex-wrap justify-between gap-2 rounded-lg border px-4 py-2"
          >
            <span className="font-medium">
              {catalog.topicsById.get(r.topicId)?.title}
            </span>
            <span className="text-muted-foreground">
              {r.nextDue
                ? `Next: ${formatLocalDate(r.nextDue, { year: false })}`
                : "Mastered"}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/" className={buttonVariants()}>
          Back to dashboard
        </Link>
        <Link
          href="/revision"
          className={buttonVariants({ variant: "outline" })}
        >
          Revision center
        </Link>
      </div>
    </section>
  );
}
