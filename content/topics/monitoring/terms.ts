import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "time-series-database",
    term: "Time-series database",
    definition:
      "A database built for values recorded over time, such as one CPU reading every 10 seconds. It is optimised for very heavy appends, compression of similar consecutive values, and queries over time ranges.",
  },
  {
    id: "metric-cardinality",
    term: "Cardinality (metrics)",
    definition:
      "The number of distinct time series a metric produces: one per unique combination of label values. Labels with many possible values, such as user ids, multiply cardinality and can overwhelm storage.",
  },
  {
    id: "downsampling",
    term: "Downsampling",
    definition:
      "Replacing fine-grained data points with coarser summaries as data ages, for example keeping 10-second points for a week and 1-hour averages for a year. It saves storage at the cost of detail.",
  },
];
