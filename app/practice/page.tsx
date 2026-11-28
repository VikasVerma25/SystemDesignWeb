import type { Metadata } from "next";
import { PenTool } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Practice" };

export default function Page() {
  return (
    <>
      <PageHeader title="Practice" description="Topic exercises and interview-style design problems." />
      <EmptyState
        icon={PenTool}
        title="No practice problems yet"
        description="Interview problems will appear here. Try a lesson first to warm up."
        action={{ href: "/roadmap", label: "Browse lessons" }}
      />
    </>
  );
}
