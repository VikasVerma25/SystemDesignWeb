import type { SimulationName } from "@/content/schema";
import type { z } from "zod";
import { CacheSim } from "./cache-sim";
import { RequestFlow } from "./request-flow";
import { ScalingSim } from "./scaling-sim";
import { TokenBucketSim } from "./token-bucket";

/** Every visual a lesson or review can reference by name (see SimulationName in the schema). */
export const VISUALS: Record<z.infer<typeof SimulationName>, React.ComponentType<Record<string, number>>> = {
  "token-bucket": TokenBucketSim,
  "request-flow": RequestFlow,
  cache: CacheSim,
  scaling: ScalingSim,
};
