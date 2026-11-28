import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { RevisionCenter } from "@/features/revision/revision-center";

export const metadata: Metadata = { title: "Revision" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Revision"
        description="Short active-recall reviews, spaced 3, 7 and 30 days apart. Reminders appear here when you open the app."
      />
      <RevisionCenter />
    </>
  );
}
