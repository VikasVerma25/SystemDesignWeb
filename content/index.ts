import { buildCatalog } from "./catalog";
import { glossary } from "./glossary";
import { problemInputs } from "./problems";
import { stages } from "./stages";
import { topicInputs, topicTerms } from "./topics";

/** Validated course content. Invalid content throws here, which fails `next build`. */
export const catalog = buildCatalog({ stages, topics: topicInputs, glossary: [...glossary, ...topicTerms], problems: problemInputs });
