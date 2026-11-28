import { Compass } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Welcome"
        description="Learn system design in small steps, practise like a real interview, and review at the right time."
      />
      <EmptyState
        icon={Compass}
        title="Start here"
        description="You haven't started yet. Open the roadmap to see the stages and pick your first lesson."
        action={{ href: "/roadmap", label: "Open the roadmap" }}
      />
    </>
  );
}
