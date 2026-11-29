import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "smtp",
    term: "SMTP",
    definition:
      "Simple Mail Transfer Protocol: the standard protocol for sending email from a client to a mail server and between mail servers across the internet.",
  },
  {
    id: "imap",
    term: "IMAP and POP",
    definition:
      "Protocols mail clients use to read email from a server. IMAP keeps mail on the server and syncs folders and read status across devices; the older POP typically downloads mail to one device and deletes it from the server.",
  },
  {
    id: "email-authentication",
    term: "SPF, DKIM and DMARC",
    definition:
      "Three DNS-based checks that help receivers trust email. SPF lists which servers may send for a domain, DKIM adds a cryptographic signature to each message, and DMARC tells receivers what to do when those checks fail.",
  },
];
