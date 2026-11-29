import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "acid",
    term: "ACID",
    definition:
      "The guarantees a database transaction can give: Atomicity (all or nothing), Consistency (rules stay true), Isolation (concurrent transactions don't see each other's half-done work) and Durability (committed data survives a crash, as long as its storage does).",
  },
  {
    id: "access-pattern",
    term: "Access pattern",
    definition:
      "A specific way the application reads or writes data, such as 'fetch a user's 20 latest orders'. Listing them guides which database, keys and indexes to choose.",
  },
  {
    id: "key-value-database",
    term: "Key-value database",
    definition:
      "A database that stores values looked up by a single key, like a giant dictionary. Very fast and easy to scale, but you mostly fetch by key; some add limited secondary indexes.",
  },
  {
    id: "document-database",
    term: "Document database",
    definition:
      "A database that stores self-contained documents (usually JSON-like), so one record can hold nested data such as an order with its line items.",
  },
  {
    id: "wide-column-database",
    term: "Wide-column database",
    definition:
      "A database that groups rows by a partition key and keeps them sorted inside each partition, built to spread huge write volumes across many machines. Cassandra is a common example.",
  },
  {
    id: "graph-database",
    term: "Graph database",
    definition:
      "A database that stores things (nodes) and the relationships between them (edges), making 'friends of friends' style queries efficient.",
  },
];
