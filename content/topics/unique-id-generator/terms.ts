import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "uuid",
    term: "UUID",
    definition:
      "Universally Unique Identifier: a 128-bit id, usually written as 36 characters of hex and dashes. Random (version 4) UUIDs can be generated anywhere with a negligible chance of collision.",
  },
  {
    id: "snowflake-id",
    term: "Snowflake ID",
    definition:
      "A 64-bit id built from a timestamp, a datacentre id, a machine id and a per-millisecond sequence number, so each machine can generate unique, roughly time-ordered ids on its own. Named after Twitter's generator.",
  },
  {
    id: "clock-skew",
    term: "Clock skew",
    definition:
      "The difference between the clocks of two machines. Clocks drift and are corrected by NTP (Network Time Protocol), so they're never perfectly in sync and can even jump backwards.",
  },
];
