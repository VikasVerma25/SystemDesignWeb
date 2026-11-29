import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "trie",
    term: "Trie (prefix tree)",
    definition:
      "A tree where each edge is one character, so every path from the root spells out a prefix. All words sharing a prefix sit under the same node, which makes 'find everything starting with...' fast.",
  },
  {
    id: "top-k",
    term: "Top-k",
    definition:
      "The k highest-ranked items from a larger set, for example the 5 most popular searches starting with 'be'.",
  },
];
