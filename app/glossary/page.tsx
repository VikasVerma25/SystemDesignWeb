import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Glossary" };

export default function Page() {
  return (
    <>
      <PageHeader title="Glossary" description="Plain-language definitions of the terms used in lessons." />
      <EmptyState
        icon={BookOpen}
        title="Glossary is empty"
        description="Terms will appear here as lessons are added."
      />
    </>
  );
}
