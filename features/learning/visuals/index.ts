import type { SimulationName } from "@/content/schema";
import type { z } from "zod";
import { RequestFlow } from "./request-flow";
import { TokenBucketSim } from "./token-bucket";

/** Every visual a lesson or review can reference by name (see SimulationName in the schema). */
export const VISUALS: Record<z.infer<typeof SimulationName>, React.ComponentType<Record<string, number>>> = {
  "token-bucket": TokenBucketSim,
  "request-flow": RequestFlow,
};
