import type { Metadata } from "next";
import { RotateCcw } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Review session" };

export default function Page() {
  return (
    <>
      <PageHeader title="Review session" description="Recall first, then check the summary." />
      <EmptyState
        icon={RotateCcw}
        title="No reviews are due"
        description="You're all caught up. Due reviews show up on the dashboard."
        action={{ href: "/revision", label: "Back to revision" }}
      />
    </>
  );
}
