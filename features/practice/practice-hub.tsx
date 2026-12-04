"use client";

import Link from "next/link";
import { ArrowRight, PenLine, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { catalog } from "@/content";
import { weakTopics } from "@/lib/domain/history";
import { getAttempts } from "@/lib/domain/interview";
import { topicStatus } from "@/lib/domain/progress";
import { useAppStore } from "@/lib/storage/store";
import { StatusBadge } from "@/features/learning/topic-badges";
import { AiQuestion } from "./ai-question";
import { problemStatus } from "./workspace";

export function PracticeHub() {
  const snap = useAppStore();
  const state = snap?.state;

  const weak = state ? weakTopics(state, catalog) : [];

  return (
    <div className="grid gap-10">
      <AiQuestion />

      <section aria-labelledby="weak">
        <h2 id="weak" className="flex items-center gap-2 text-lg font-semibold">
          <Target className="size-5 text-primary" aria-hidden /> Weak-area practice
        </h2>
        <p className="mt-1 mb-4 max-w-2xl text-sm text-muted-foreground">
          Topics where activities needed more than one try, or where you asked for another review. Revisit them to firm things up.
        </p>
        {weak.length ? (
          <ul className="grid gap-2">
            {weak.map((w) => {
              const t = catalog.topicsById.get(w.topicId)!;
              return (
                <li key={w.topicId}>
                  <Link
                    href={`/learn/${t.id}`}
                    className="flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <span className="flex-1 font-medium">{t.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {[
                        w.shaky > 0 && `${w.shaky} of ${w.answered} activities took more than one try`,
                        w.again > 0 && `marked "need another review" ${w.again}×`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
            Nothing flagged yet. As you answer activities and do reviews, topics that need more work appear here.
          </p>
        )}
      </section>

      <section aria-labelledby="problems">
        <h2 id="problems" className="text-lg font-semibold">
          Interview design problems
        </h2>
        <p className="mt-1 mb-4 max-w-2xl text-sm text-muted-foreground">
          Practise the full interview flow: clarify, estimate, design, deep dive, and discuss trade-offs. Untimed by default; a timed mock
          mode is optional.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {catalog.problems.map((p) => {
            const status = state ? problemStatus(getAttempts(state, p.id)) : null;
            return (
              <li
                key={p.id}
                className="relative flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-xs hover:border-primary/50 has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium">
                    <Link href={`/practice/${p.id}`} className="outline-none after:absolute after:inset-0">
                      {p.title}
                    </Link>
                  </h3>
                  {status?.draft && <Badge variant="secondary">Draft in progress</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">{p.prompt}</p>
                <p className="mt-auto flex flex-wrap items-center gap-2 pt-1 text-xs text-muted-foreground">
                  <span className="capitalize">{p.difficulty}</span>
                  {status && status.submitted > 0 && (
                    <>
                      <span aria-hidden>·</span>
                      <span>
                        {status.submitted} {status.submitted === 1 ? "attempt" : "attempts"} · best {status.best}/{status.max}
                      </span>
                    </>
                  )}
                  <ArrowRight className="ml-auto size-4 text-primary" aria-hidden />
                </p>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">More problems are added as their topics are written.</p>
      </section>

      <section aria-labelledby="exercises">
        <h2 id="exercises" className="text-lg font-semibold">
          Topic exercises
        </h2>
        <p className="mt-1 mb-4 max-w-2xl text-sm text-muted-foreground">
          Every lesson has hands-on activities: predictions, estimates, simulations and design checks. Revisit any topic to practise them again.
        </p>
        <ul className="grid gap-2">
          {catalog.topics.map((t) => {
            const count = t.units.reduce((n, u) => n + u.activities.length, 0);
            return (
              <li key={t.id}>
                <Link
                  href={`/learn/${t.id}`}
                  className="flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <PenLine className="size-4 text-muted-foreground" aria-hidden />
                  <span className="flex-1 font-medium">{t.title}</span>
                  {state && <StatusBadge status={topicStatus(state, t)} />}
                  <span className="text-xs text-muted-foreground">{count} activities</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
