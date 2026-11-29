import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "leader-follower",
    term: "Leader–follower replication",
    definition:
      "A replication setup where one node (the leader) accepts all writes and streams the changes to copies (followers), which can serve reads. Also called primary–replica.",
  },
  {
    id: "shard-key",
    term: "Shard key",
    definition:
      "The field used to decide which shard a row belongs to, such as user_id. A good shard key spreads data and traffic evenly and keeps related data together.",
  },
  {
    id: "hot-spot",
    term: "Hot spot",
    definition:
      "A shard or node that gets far more traffic than the others, often because one key (a celebrity account, say) or one key range is very popular.",
  },
  {
    id: "resharding",
    term: "Resharding",
    definition:
      "Changing how data is split across shards, for example adding shards and moving data onto them, usually while the system stays online.",
  },
];
