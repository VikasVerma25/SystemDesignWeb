import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "key-value-store",
    term: "Key-value store",
    definition:
      "A database that stores values under unique keys and supports little more than put(key, value) and get(key). Simple, fast and easy to spread across many machines.",
  },
  {
    id: "write-ahead-log",
    term: "Write-ahead log (commit log)",
    definition:
      "An append-only file on disk where every write is recorded before it's applied, so writes can be replayed after a crash. Storage engines often call it the commit log.",
  },
  {
    id: "memtable",
    term: "Memtable",
    definition:
      "An in-memory, sorted table that holds recent writes. When it fills up, it's written to disk as an SSTable.",
  },
  {
    id: "sstable",
    term: "SSTable",
    definition:
      "Sorted String Table: an immutable file on disk holding key-value pairs sorted by key. New writes never modify it; newer SSTables override older ones.",
  },
  {
    id: "bloom-filter",
    term: "Bloom filter",
    definition:
      "A compact structure that answers 'is this key possibly in the set?' with either 'definitely not' or 'maybe'. Used to skip files that can't contain a key.",
    note: "False positives are possible; false negatives are not.",
  },
  {
    id: "compaction",
    term: "Compaction",
    definition:
      "A background process that merges SSTables, keeping only the newest version of each key and dropping deleted ones, so reads check fewer files and disk space is reclaimed.",
  },
];
