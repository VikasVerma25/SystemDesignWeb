import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "idempotency-key",
    term: "Idempotency key",
    definition:
      "A unique id the client sends with a request (often in a header) so the server can recognise a retry of the same operation and return the first result instead of doing the work twice.",
  },
  {
    id: "exponential-backoff",
    term: "Exponential backoff",
    definition:
      "A retry strategy where the wait before each retry grows by a multiple (e.g. 100 ms, 200 ms, 400 ms), giving a struggling server time to recover.",
  },
  {
    id: "jitter",
    term: "Jitter",
    definition:
      "Randomness added to retry delays so that many clients that failed at the same moment don't all retry at the same moment too.",
  },
  {
    id: "timeout",
    term: "Timeout",
    definition:
      "The longest a caller will wait for a response before giving up. Without one, a slow dependency can tie up the caller's threads or connections indefinitely.",
  },
];
