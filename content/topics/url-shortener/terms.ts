import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "base62",
    term: "Base62",
    definition:
      "Writing a number using 62 characters (0-9, a-z and A-Z) instead of 10 digits. It makes large numbers short and URL-safe, so seven characters can represent about 3.5 trillion values.",
  },
  {
    id: "hash-collision",
    term: "Hash collision",
    definition:
      "When two different inputs produce the same hash (or the same shortened piece of a hash). Systems that rely on hashes must detect collisions and resolve them, for example by retrying with a salt.",
  },
];
