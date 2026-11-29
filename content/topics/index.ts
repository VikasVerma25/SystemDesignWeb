import type { GlossaryTerm, TopicInput } from "../schema";
import { clientServer } from "./client-server/topic";
import { rateLimiter } from "./rate-limiter/topic";
import { whatIsSystemDesign } from "./what-is-system-design/topic";

/**
 * Topics in recommended path order (within a stage, array order is the suggested order).
 * Each topic folder holds topic.ts plus one <unitId>.mdx per unit.
 */
export const topicInputs: TopicInput[] = [whatIsSystemDesign, clientServer, rateLimiter];

/** Glossary terms defined inside topic folders (terms.ts), merged into the glossary. */
export const topicTerms: GlossaryTerm[] = [];
