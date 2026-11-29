import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "peak-factor",
    term: "Peak factor",
    definition:
      "How many times busier the busiest period is than the average, e.g. a peak factor of 3 means peak traffic is three times the daily average. Systems are sized for the peak, not the average.",
  },
  {
    id: "order-of-magnitude",
    term: "Order of magnitude",
    definition:
      "A rough size expressed as a power of ten (thousands, millions, billions). Estimates aim to get this right, not the exact digits.",
  },
];
