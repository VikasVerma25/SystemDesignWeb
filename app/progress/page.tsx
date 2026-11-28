import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ProgressView } from "@/features/progress/progress-view";

export const metadata: Metadata = { title: "Progress" };

export default function Page() {
  return (
    <>
      <PageHeader title="Progress" description="Stages completed, skill areas, practice scores, badges, and recent activity." />
      <ProgressView />
    </>
  );
}
