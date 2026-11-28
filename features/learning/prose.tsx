import { AlertTriangle, ChevronRight, Lightbulb, MessageSquareQuote, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const CALLOUTS = {
  scenario: { icon: MessageSquareQuote, label: "Scenario", className: "border-primary/30 bg-primary/5" },
  analogy: { icon: Sparkles, label: "Analogy", className: "border-violet-500/30 bg-violet-500/5" },
  tip: { icon: Lightbulb, label: "Tip", className: "border-emerald-600/30 bg-emerald-600/5" },
  warning: { icon: AlertTriangle, label: "Common mistake", className: "border-amber-500/40 bg-amber-500/5" },
} as const;

export function Callout({
  type = "tip",
  title,
  children,
}: {
  type?: keyof typeof CALLOUTS;
  title?: string;
  children: React.ReactNode;
}) {
  const c = CALLOUTS[type];
  const Icon = c.icon;
  return (
    <aside className={cn("my-6 rounded-lg border p-4 [&>div>p:first-child]:mt-0 [&>div>p:last-child]:mb-0", c.className)}>
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4" aria-hidden />
        {title ?? c.label}
      </p>
      <div>{children}</div>
    </aside>
  );
}

/** Progressive disclosure: the technical detail beginners can skip. */
export function Deeper({ title = "Go deeper", children }: { title?: string; children: React.ReactNode }) {
  return (
    <details className="group my-6 rounded-lg border bg-card">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-4 py-3 font-medium hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-4 transition-transform group-open:rotate-90" aria-hidden />
        {title}
        <span className="ml-auto text-xs font-normal text-muted-foreground">optional</span>
      </summary>
      <div className="border-t px-4 pb-2 [&>p:first-child]:mt-3">{children}</div>
    </details>
  );
}
