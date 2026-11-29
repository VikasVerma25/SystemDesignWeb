import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "session-store",
    term: "Session store",
    definition:
      "A shared, fast data store (often an in-memory database such as Redis) that holds session data for every app server, so any server can handle any user's request.",
  },
  {
    id: "autoscaling",
    term: "Autoscaling",
    definition:
      "Automatically adding servers when load rises and removing them when it falls, based on metrics such as CPU use or request rate.",
  },
];
