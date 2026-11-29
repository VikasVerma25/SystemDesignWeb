import { CheckCircle2, CircleDashed, Clock3, Compass } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Topic } from "@/content/schema";
import type { TopicStatus } from "@/lib/domain/progress";

export function StatusBadge({ status, recommended }: { status: TopicStatus; recommended?: boolean }) {
  if (status === "complete")
    return (
      <Badge className="bg-success/10 text-success-ink">
        <CheckCircle2 aria-hidden /> Complete
      </Badge>
    );
  if (status === "in-progress")
    return (
      <Badge variant="secondary">
        <CircleDashed aria-hidden /> In progress
      </Badge>
    );
  if (recommended)
    return (
      <Badge>
        <Compass aria-hidden /> Recommended next
      </Badge>
    );
  return null;
}

export function TopicMeta({ topic, minutesLabel }: { topic: Topic; minutesLabel: string }) {
  return (
    <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1">
        <Clock3 className="size-3.5" aria-hidden />
        {minutesLabel}
      </span>
      <span aria-hidden>·</span>
      <span className="capitalize">{topic.level}</span>
      <span aria-hidden>·</span>
      <span>
        {topic.units.length} {topic.units.length === 1 ? "unit" : "units"}
      </span>
      {topic.optional && (
        <Badge variant="outline" className="text-[11px]">
          Optional · advanced
        </Badge>
      )}
      {topic.status === "draft" && (
        <Badge variant="outline" className="border-warning-border bg-warning-surface text-warning-ink text-[11px]">
          Draft
        </Badge>
      )}
    </span>
  );
}
