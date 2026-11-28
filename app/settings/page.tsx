import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <>
      <PageHeader title="Settings" description="Learning preferences, motion, and your data." />
      <EmptyState
        icon={Settings}
        title="Settings are coming soon"
        description="Export, import, and reset will live here. Your progress is stored only in this browser."
      />
    </>
  );
}
