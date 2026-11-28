import { INTERVIEW_STEPS, type InterviewProblem } from "@/content/schema";
import { ArchitectureDiagram } from "./architecture-diagram";
import { STEP_LABELS } from "./rubric";

/** The full worked answer. One valid design, not the only one. */
export function ReferenceSolution({ problem }: { problem: InterviewProblem }) {
  return (
    <section aria-labelledby="reference" className="grid gap-5 rounded-xl border bg-card p-5 sm:p-6">
      <div>
        <h2 id="reference" className="text-xl font-semibold">
          Reference solution
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          One sound design under the stated assumptions. Yours can differ and still be strong if the requirements and trade-offs hold up.
        </p>
      </div>
      <ArchitectureDiagram diagram={problem.referenceArchitecture} label="Reference architecture" />
      <ol className="grid gap-4">
        {INTERVIEW_STEPS.map((s, i) => (
          <li key={s}>
            <h3 className="font-semibold">
              {i + 1}. {STEP_LABELS[s].title}
            </h3>
            <p className="mt-1 text-sm leading-6">{problem.steps[s].reference}</p>
          </li>
        ))}
      </ol>
      <List title="Alternatives worth mentioning" items={problem.alternatives} />
      <List title="Common mistakes" items={problem.commonMistakes} />
      <List title="Follow-up questions to practise" items={problem.followUpQuestions} />
    </section>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}
