import type { Metadata } from "next";
import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Briefcase, Clock3 } from "lucide-react";
import { catalog } from "@/content";
import { ActivityBlock } from "@/features/learning/activities/activity-block";
import { PrereqHint } from "@/features/learning/prereq-hint";
import { CompleteUnitBar, ResumeTracker, UnitProgress } from "@/features/learning/unit-player";

export const dynamicParams = false;

export function generateStaticParams() {
  return catalog.topics.flatMap((t) => t.units.map((u) => ({ topicId: t.id, unitId: u.id })));
}

export async function generateMetadata({ params }: PageProps<"/learn/[topicId]/[unitId]">): Promise<Metadata> {
  const { topicId, unitId } = await params;
  const topic = catalog.topicsById.get(topicId);
  const unit = topic?.units.find((u) => u.id === unitId);
  return { title: unit && topic ? `${unit.title} · ${topic.title}` : undefined };
}

export default async function UnitPage({ params }: PageProps<"/learn/[topicId]/[unitId]">) {
  const { topicId, unitId } = await params;
  const topic = catalog.topicsById.get(topicId);
  const index = topic?.units.findIndex((u) => u.id === unitId) ?? -1;
  if (!topic || index < 0) notFound();
  const unit = topic.units[index];

  const { default: Body } = await import(`@/content/topics/${topic.id}/${unit.id}.mdx`);
  const components: MDXComponents = {
    Activity: ({ id }: { id: string }) => {
      const activity = unit.activities.find((a) => a.id === id);
      if (!activity) throw new Error(`Unknown activity "${id}" in ${topic.id}/${unit.id}.mdx`);
      return <ActivityBlock activity={activity} topicId={topic.id} unitId={unit.id} />;
    },
  };

  return (
    <article className="mx-auto max-w-3xl">
      <ResumeTracker topicId={topic.id} unitId={unit.id} />
      <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted-foreground">
        <Link href="/roadmap" className="hover:text-foreground hover:underline">
          Roadmap
        </Link>
        <span aria-hidden> / </span>
        <Link href={`/learn/${topic.id}`} className="hover:text-foreground hover:underline">
          {topic.title}
        </Link>
      </nav>
      <UnitProgress topic={topic} unitId={unit.id} />
      <header className="mt-6 mb-8">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          Unit {index + 1} of {topic.units.length}
          <span aria-hidden>·</span>
          <Clock3 className="size-3.5" aria-hidden /> about {unit.estimatedMinutes} min
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{unit.title}</h1>
      </header>

      {index === 0 && <PrereqHint topic={topic} />}

      <div className="text-[15.5px]">
        <Body components={components} />
      </div>

      <section aria-labelledby="takeaways" className="mt-10 rounded-xl border bg-primary/5 p-5 sm:p-6">
        <h2 id="takeaways" className="mb-2 font-semibold">
          Key takeaways
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6">
          {unit.takeaways.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="mt-4 flex gap-2 border-t pt-4 text-sm leading-6">
          <Briefcase className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
          <span>
            <span className="font-semibold">In interviews: </span>
            {unit.interviewRelevance}
          </span>
        </p>
      </section>

      <CompleteUnitBar topic={topic} unitId={unit.id} />
    </article>
  );
}
