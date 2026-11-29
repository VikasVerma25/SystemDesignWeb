import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "psp",
    term: "Payment service provider (PSP)",
    definition:
      "A company such as Stripe, Adyen or PayPal that moves money between card networks, banks and merchants on your behalf, so you don't connect to each bank yourself.",
  },
  {
    id: "ledger",
    term: "Ledger",
    definition:
      "An append-only record of every money movement in a system. Entries are never edited or deleted; mistakes are fixed with new, correcting entries.",
  },
  {
    id: "double-entry-bookkeeping",
    term: "Double-entry bookkeeping",
    definition:
      "Recording every transaction as two equal and opposite entries, a debit in one account and a credit in another, so the sum of all entries is always zero and errors are easy to detect.",
  },
  {
    id: "reconciliation",
    term: "Reconciliation",
    definition:
      "Periodically comparing your own records against an external party's (such as a PSP's daily settlement file) to find and fix any mismatches.",
  },
  {
    id: "pci-dss",
    term: "PCI DSS",
    definition:
      "The Payment Card Industry Data Security Standard: rules any business that stores, processes or transmits card numbers must follow. Most companies avoid much of it by letting a PSP handle raw card data.",
  },
];
