import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "block-level-sync",
    term: "Block-level sync",
    definition:
      "Splitting a file into blocks (often fixed-size) and, when the file changes, uploading only the blocks whose contents changed instead of the whole file. Also called delta sync.",
  },
  {
    id: "deduplication",
    term: "Deduplication",
    definition:
      "Storing identical data only once. Each block or file is identified by a hash of its contents, so a second copy with the same hash just points at the existing one.",
  },
];
