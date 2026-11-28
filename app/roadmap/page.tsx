import type { Metadata } from "next";
import { MapIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Roadmap" };

export default function Page() {
  return (
    <>
      <PageHeader title="Roadmap" description="Seven stages from first principles to interview readiness. Explore freely — nothing is locked." />
      <EmptyState
        icon={MapIcon}
        title="Course content is on its way"
        description="Stages and topics will appear here."
      />
    </>
  );
}
