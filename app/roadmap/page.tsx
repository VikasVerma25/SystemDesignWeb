import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { Roadmap } from "@/features/learning/roadmap";

export const metadata: Metadata = { title: "Roadmap" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Roadmap"
        description="Seven stages from first principles to interview readiness. This is a suggested order: nothing is locked, so explore freely."
      />
      <Roadmap />
    </>
  );
}
