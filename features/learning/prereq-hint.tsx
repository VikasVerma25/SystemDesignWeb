"use client";

import Link from "next/link";
import { Info } from "lucide-react";
import { catalog } from "@/content";
import type { Topic } from "@/content/schema";
import { missingPrerequisites } from "@/lib/domain/recommend";
import { useAppStore } from "@/lib/storage/store";

/** Soft hint only: the learner can always continue. */
export function PrereqHint({ topic }: { topic: Topic }) {
  const snap = useAppStore();
  if (!snap) return null;
  const missing = missingPrerequisites(snap.state, topic)
    .map((id) => catalog.topicsById.get(id))
    .filter((t) => t !== undefined);
  if (!missing.length) return null;
  return (
    <div className="mb-6 flex gap-3 rounded-lg border border-warning-border bg-warning-surface px-4 py-3 text-sm">
      <Info className="mt-0.5 size-4 shrink-0 text-warning-ink" aria-hidden />
      <p>
        <span className="font-medium">Prerequisite not done: </span>
        {missing.map((t, i) => (
          <span key={t.id}>
            {i > 0 && ", "}
            <Link href={`/learn/${t.id}`} className="font-medium text-primary underline underline-offset-4">
              {t.title}
            </Link>
          </span>
        ))}
        . You can carry on here, but it may help to do {missing.length === 1 ? "it" : "them"} first.
      </p>
    </div>
  );
}
