import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Progress" };

export default function Page() {
  return (
    <>
      <PageHeader title="Progress" description="Stages completed, activity history, and badges earned." />
      <EmptyState
        icon={BarChart3}
        title="No progress yet"
        description="Complete your first lesson to start tracking progress."
        action={{ href: "/roadmap", label: "Start learning" }}
      />
    </>
  );
}
