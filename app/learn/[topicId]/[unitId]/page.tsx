import type { Metadata } from "next";
import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Briefcase, ChevronRight, Clock3 } from "lucide-react";
import { catalog } from "@/content";
import { ActivityBlock } from "@/features/learning/activities/activity-block";
import { PrereqHint } from "@/features/learning/prereq-hint";
import {
  CompleteUnitBar,
  ResumeTracker,
  TopicProgressCard,
  UnitProgress,
} from "@/features/learning/unit-player";
import { slugify } from "@/lib/format";

export const dynamicParams = false;

export function generateStaticParams() {
  return catalog.topics.flatMap((t) =>
    t.units.map((u) => ({ topicId: t.id, unitId: u.id })),
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/learn/[topicId]/[unitId]">): Promise<Metadata> {
  const { topicId, unitId } = await params;
  const topic = catalog.topicsById.get(topicId);
  const unit = topic?.units.find((u) => u.id === unitId);
  return {
    title: unit && topic ? `${unit.title} · ${topic.title}` : undefined,
  };
}

export default async function UnitPage({
  params,
}: PageProps<"/learn/[topicId]/[unitId]">) {
  const { topicId, unitId } = await params;
  const topic = catalog.topicsById.get(topicId);
  const index = topic?.units.findIndex((u) => u.id === unitId) ?? -1;
  if (!topic || index < 0) notFound();
  const unit = topic.units[index];

  const { default: Body } = await import(
    `@/content/topics/${topic.id}/${unit.id}.mdx`
  );
  // "On this page": the lesson's ## headings, read from the source at build time (ids match mdx-components h2).
  const source = readFileSync(
    join(process.cwd(), "content/topics", topic.id, `${unit.id}.mdx`),
    "utf8",
  );
  const headings = [...source.matchAll(/^## (.+)$/gm)].map((m) => ({
    text: m[1].trim(),
    id: slugify(m[1]),
  }));
  const stage = catalog.stages.find((s) => s.id === topic.stage);
  const components: MDXComponents = {
    Activity: ({ id }: { id: string }) => {
      const activity = unit.activities.find((a) => a.id === id);
      if (!activity)
        throw new Error(
          `Unknown activity "${id}" in ${topic.id}/${unit.id}.mdx`,
        );
      return (
        <ActivityBlock
          activity={activity}
          topicId={topic.id}
          unitId={unit.id}
        />
      );
    },
  };

  return (
    <div className="mx-auto grid max-w-3xl gap-10 lg:max-w-6xl lg:grid-cols-[minmax(0,48rem)_15rem] lg:justify-center">
      <article className="min-w-0">
        <ResumeTracker topicId={topic.id} unitId={unit.id} />
        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
        >
          <Link
            href="/roadmap"
            className="hover:text-foreground hover:underline"
          >
            Roadmap
          </Link>
          <ChevronRight className="size-3.5" aria-hidden />
          <Link
            href={`/learn/${topic.id}`}
            className="hover:text-foreground hover:underline"
          >
            {topic.title}
          </Link>
          <ChevronRight className="size-3.5" aria-hidden />
          <span aria-current="page">Unit {index + 1}</span>
        </nav>
        <div className="lg:hidden">
          <UnitProgress topic={topic} unitId={unit.id} />
        </div>
        <header className="mt-6 mb-8">
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span
              data-stage={topic.stage}
              className="flex items-center gap-1.5 rounded-full bg-stage-surface px-2.5 py-0.5 text-xs font-medium text-stage-ink"
            >
              <span className="size-2 rounded-full bg-stage" aria-hidden />
              Stage {topic.stage} · {stage?.title}
            </span>
            Unit {index + 1} of {topic.units.length}
            <span aria-hidden>·</span>
            <Clock3 className="size-3.5" aria-hidden /> about{" "}
            {unit.estimatedMinutes} min
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            {unit.title}
          </h1>
        </header>

        {index === 0 && <PrereqHint topic={topic} />}

        <div className="text-[15.5px]">
          <Body components={components} />
        </div>

        <section
          aria-labelledby="takeaways"
          className="mt-10 rounded-xl border bg-primary/5 p-5 sm:p-6"
        >
          <h2 id="takeaways" className="mb-2 font-semibold">
            Key takeaways
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6">
            {unit.takeaways.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="mt-4 flex gap-2 border-t pt-4 text-sm leading-6">
            <Briefcase
              className="mt-1 size-4 shrink-0 text-primary"
              aria-hidden
            />
            <span>
              <span className="font-semibold">In interviews: </span>
              {unit.interviewRelevance}
            </span>
          </p>
        </section>

        <CompleteUnitBar topic={topic} unitId={unit.id} />
      </article>
      <aside className="hidden lg:block">
        <div className="sticky top-20 grid gap-4">
          <nav
            aria-labelledby="on-this-page"
            className="rounded-xl border bg-card p-4"
          >
            <h2 id="on-this-page" className="mb-2 text-sm font-semibold">
              On this page
            </h2>
            <ol className="grid gap-1 text-sm">
              {headings.map((h) => (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    className="block rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {h.text}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#takeaways"
                  className="block rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  Key takeaways
                </a>
              </li>
            </ol>
          </nav>
          <TopicProgressCard topic={topic} unitId={unit.id} />
        </div>
      </aside>
    </div>
  );
}
