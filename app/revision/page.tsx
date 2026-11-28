import type { Metadata } from "next";
import { RotateCcw } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Revision" };

export default function Page() {
  return (
    <>
      <PageHeader title="Revision" description="Short active-recall reviews, scheduled 3, 7 and 30 days apart. Reminders appear when you open the app." />
      <EmptyState
        icon={RotateCcw}
        title="Nothing to review yet"
        description="When you complete a topic, its first review is scheduled 3 days later."
        action={{ href: "/roadmap", label: "Find a topic" }}
      />
    </>
  );
}
