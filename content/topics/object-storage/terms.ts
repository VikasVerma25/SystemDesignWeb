import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "object-storage",
    term: "Object storage",
    definition:
      "Storage that keeps whole files ('objects') in flat containers called buckets, each found by a unique key and accessed over an HTTP API. Amazon S3 is the best-known example.",
    note: "Objects are usually immutable: you replace an object rather than editing bytes in the middle of it.",
  },
  {
    id: "erasure-coding",
    term: "Erasure coding",
    definition:
      "A way to survive disk failures by splitting data into chunks and computing extra parity chunks, so the original can be rebuilt from any large-enough subset. It needs far less extra space than keeping full copies.",
  },
  {
    id: "multipart-upload",
    term: "Multipart upload",
    definition:
      "Uploading a large object as many smaller parts that can be sent in parallel and retried individually, then asking the store to stitch them together into one object.",
  },
];
