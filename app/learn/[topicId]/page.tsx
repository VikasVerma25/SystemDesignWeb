import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { catalog } from "@/content";
import { PrereqHint } from "@/features/learning/prereq-hint";
import { TopicMeta } from "@/features/learning/topic-badges";
import { TopicUnits } from "@/features/learning/topic-overview";
import { minutes } from "@/lib/format";

export const dynamicParams = false;

export function generateStaticParams() {
  return catalog.topics.map((t) => ({ topicId: t.id }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[topicId]">): Promise<Metadata> {
  const { topicId } = await params;
  const topic = catalog.topicsById.get(topicId);
  return { title: topic?.title, description: topic?.summary };
}

export default async function TopicPage({ params }: PageProps<"/learn/[topicId]">) {
  const { topicId } = await params;
  const topic = catalog.topicsById.get(topicId);
  if (!topic) notFound();
  const stage = catalog.stages.find((s) => s.id === topic.stage);
  const total = topic.units.reduce((s, u) => s + u.estimatedMinutes, 0);

  return (
    <article className="mx-auto max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
        <Link href="/roadmap" className="hover:text-foreground hover:underline">
          Roadmap
        </Link>
        <span aria-hidden> / </span>
        <span>
          Stage {topic.stage}: {stage?.title}
        </span>
      </nav>
      <h1 className="text-3xl font-semibold tracking-tight">{topic.title}</h1>
      <p className="mt-2 text-lg text-muted-foreground">{topic.summary}</p>
      <div className="mt-3 mb-8">
        <TopicMeta topic={topic} minutesLabel={minutes(total)} />
      </div>

      <PrereqHint topic={topic} />

      <section aria-labelledby="objectives" className="mb-8 rounded-xl border bg-card p-5">
        <h2 id="objectives" className="mb-2 font-semibold">
          You will be able to
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-6">
          {topic.objectives.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="units">
        <h2 id="units" className="sr-only">
          Units
        </h2>
        <TopicUnits topic={topic} />
      </section>

      {topic.sources.length > 0 && (
        <section aria-labelledby="sources" className="mt-10 border-t pt-6 text-sm text-muted-foreground">
          <h2 id="sources" className="mb-2 font-medium text-foreground">
            Further reading
          </h2>
          <ul className="space-y-1">
            {topic.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-foreground">
                  {s.title}
                  <ExternalLink className="size-3.5" aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
