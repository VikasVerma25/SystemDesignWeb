"use client";

import Link from "next/link";
import { catalog } from "@/content";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/** Inline glossary term: <Term id="latency" /> or <Term id="latency">latencies</Term>. */
export function Term({ id, children }: { id: string; children?: React.ReactNode }) {
  const term = catalog.glossaryById.get(id);
  if (!term) return <>{children ?? id}</>; // content tests catch unknown ids
  return (
    <Popover>
      <PopoverTrigger
        className="cursor-help rounded-sm font-medium underline decoration-primary/60 decoration-dotted underline-offset-4 hover:decoration-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {children ?? term.term}
      </PopoverTrigger>
      <PopoverContent className="w-80 p-4">
        <p className="font-semibold">{term.term}</p>
        <p className="text-muted-foreground">{term.definition}</p>
        {term.note && <p className="text-xs text-muted-foreground">{term.note}</p>}
        <Link href={`/glossary#${term.id}`} className="text-xs font-medium text-primary underline underline-offset-4">
          Open glossary
        </Link>
      </PopoverContent>
    </Popover>
  );
}
