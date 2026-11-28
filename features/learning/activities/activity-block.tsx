"use client";

import type { Activity } from "@/content/schema";
import { RequestFlow } from "../visuals/request-flow";
import { TokenBucketSim } from "../visuals/token-bucket";
import { ChoiceQuestion } from "./choice";
import { Estimate } from "./estimate";
import { Match } from "./match";
import { MultiSelect } from "./multi-select";
import { OrderSteps } from "./order-steps";
import { ActivityShell, useActivityRecord } from "./shell";
import { ShortAnswer } from "./short-answer";

const SIMULATIONS = {
  "token-bucket": TokenBucketSim,
  "request-flow": RequestFlow,
} as const;

export function ActivityBlock({ activity, topicId, unitId }: { activity: Activity; topicId: string; unitId: string }) {
  const target = { topicId, unitId, activityId: activity.id };
  const { submit } = useActivityRecord(target);

  return (
    <ActivityShell activity={activity} target={target}>
      {(() => {
        switch (activity.type) {
          case "mcq":
            return <ChoiceQuestion options={activity.options} onAnswer={submit} />;
          case "spot-the-flaw":
            return (
              <>
                <p className="mb-4 rounded-lg border border-dashed bg-muted/40 px-4 py-3 text-sm leading-6">{activity.scenario}</p>
                <ChoiceQuestion options={activity.options} onAnswer={submit} />
              </>
            );
          case "predict-reveal":
            return (
              <ChoiceQuestion options={activity.options} onAnswer={submit} reveal={activity.reveal} checkLabel="Lock in prediction" />
            );
          case "multi-select":
            return <MultiSelect activity={activity} onAnswer={submit} />;
          case "match":
            return <Match activity={activity} onAnswer={submit} />;
          case "order-steps":
            return <OrderSteps activity={activity} onAnswer={submit} />;
          case "estimate":
            return <Estimate activity={activity} onAnswer={submit} />;
          case "short-answer":
            return <ShortAnswer activity={activity} onAnswer={submit} />;
          case "simulation": {
            const Sim = SIMULATIONS[activity.simulation];
            return (
              <>
                <Sim {...activity.params} />
                <ChoiceQuestion options={activity.question.options} onAnswer={submit} />
              </>
            );
          }
        }
      })()}
    </ActivityShell>
  );
}
