import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ReviewSession } from "@/features/revision/review-session";

export const metadata: Metadata = { title: "Review session" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Review session" description="Recall first, then check the summary, apply it, and rate yourself." />
      {/* useSearchParams needs a Suspense boundary in a static export. */}
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
        <ReviewSession />
      </Suspense>
    </div>
  );
}
