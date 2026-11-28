import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { PracticeHub } from "@/features/practice/practice-hub";

export const metadata: Metadata = { title: "Practice" };

export default function Page() {
  return (
    <>
      <PageHeader title="Practice" description="Interview-style design problems and hands-on topic exercises." />
      <PracticeHub />
    </>
  );
}
