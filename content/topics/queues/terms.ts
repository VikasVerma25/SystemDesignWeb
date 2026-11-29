import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "message-queue",
    term: "Message queue",
    definition:
      "A buffer that holds messages from producers until consumers are ready to process them, so the two sides don't have to work at the same time or speed.",
  },
  {
    id: "pub-sub",
    term: "Publish–subscribe (pub/sub)",
    definition:
      "A messaging pattern where each message published to a topic is delivered to every subscriber, rather than to just one consumer as in a work queue.",
  },
  {
    id: "at-least-once-delivery",
    term: "At-least-once delivery",
    definition:
      "A delivery guarantee where no message is lost, but a message may be delivered more than once, for example after a consumer crashes before acknowledging it.",
    note: "At-most-once is the opposite trade: no duplicates, but messages can be lost.",
  },
  {
    id: "dead-letter-queue",
    term: "Dead-letter queue",
    definition:
      "A separate queue where messages go after failing processing too many times, so they stop blocking the main queue and can be inspected later.",
  },
  {
    id: "backpressure",
    term: "Backpressure",
    definition:
      "Signalling upstream to slow down when a downstream part can't keep up, for example by rejecting or delaying new work when a queue is too long.",
  },
];
