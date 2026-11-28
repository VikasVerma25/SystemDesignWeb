import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog } from "@/content";
import { PracticeWorkspace } from "@/features/practice/workspace";

export const dynamicParams = false;

export function generateStaticParams() {
  return catalog.problems.map((p) => ({ problemId: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/practice/[problemId]">): Promise<Metadata> {
  const { problemId } = await params;
  return { title: catalog.problemsById.get(problemId)?.title };
}

export default async function ProblemPage({ params }: PageProps<"/practice/[problemId]">) {
  const { problemId } = await params;
  const problem = catalog.problemsById.get(problemId);
  if (!problem) notFound();
  const related = problem.relatedTopics.map((id) => catalog.topicsById.get(id)).filter((t) => t !== undefined);

  return (
    <article className="grid gap-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/practice" className="hover:text-foreground hover:underline">
          Practice
        </Link>
      </nav>
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{problem.title}</h1>
        <p className="mt-2 max-w-3xl text-lg">{problem.prompt}</p>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{problem.context}</p>
        {related.length > 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            Helpful background:{" "}
            {related.map((t, i) => (
              <span key={t.id}>
                {i > 0 && ", "}
                <Link href={`/learn/${t.id}`} className="font-medium text-primary underline underline-offset-4">
                  {t.title}
                </Link>
              </span>
            ))}
          </p>
        )}
      </header>
      <PracticeWorkspace problem={problem} />
    </article>
  );
}
