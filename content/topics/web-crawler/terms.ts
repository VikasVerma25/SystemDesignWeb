import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "url-frontier",
    term: "URL frontier",
    definition:
      "The crawler's to-do list: the set of discovered URLs waiting to be downloaded. It decides which URL goes next, balancing priority against not overloading any one website.",
  },
  {
    id: "robots-txt",
    term: "robots.txt",
    definition:
      "A file at the root of a website (example.com/robots.txt) telling crawlers which pages they may and may not fetch. Polite crawlers read and obey it.",
  },
  {
    id: "spider-trap",
    term: "Spider trap",
    definition:
      "A set of pages that generates endless new URLs, such as a calendar with a 'next month' link forever, which can keep a crawler busy indefinitely. Sometimes accidental, sometimes deliberate.",
  },
];
