import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { catalog } from "@/content";

export const metadata: Metadata = { title: "Glossary" };

export default function Page() {
  const terms = [...catalog.glossary].sort((a, b) => a.term.localeCompare(b.term));
  return (
    <>
      <PageHeader title="Glossary" description="Plain-language definitions of the terms used in lessons." />
      <dl className="grid max-w-3xl gap-3">
        {terms.map((t) => (
          <div key={t.id} id={t.id} className="scroll-mt-20 rounded-lg border bg-card px-4 py-3 target:ring-2 target:ring-primary/50">
            <dt className="font-semibold">{t.term}</dt>
            <dd className="mt-1 text-sm leading-6 text-muted-foreground">{t.definition}</dd>
            {t.note && <dd className="mt-1 text-xs text-muted-foreground">{t.note}</dd>}
          </div>
        ))}
      </dl>
    </>
  );
}
