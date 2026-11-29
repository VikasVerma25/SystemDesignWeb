import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "consistent-hashing",
    term: "Consistent hashing",
    definition:
      "A way of assigning keys to servers so that adding or removing a server moves only a small share of keys (about 1/N), instead of almost all of them.",
  },
  {
    id: "hash-ring",
    term: "Hash ring",
    definition:
      "The circle of hash values used in consistent hashing. Servers and keys are hashed onto it, and each key belongs to the first server found going clockwise.",
  },
  {
    id: "virtual-node",
    term: "Virtual node",
    definition:
      "One of many positions a single physical server takes on the hash ring. Using many virtual nodes per server evens out the load and spreads a failed server's keys across many others.",
  },
];
