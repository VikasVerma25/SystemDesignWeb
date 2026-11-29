import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "strong-consistency",
    term: "Strong consistency",
    definition:
      "Every read returns the most recent completed write, as if there were only one copy of the data. The precise name for this is linearizability.",
  },
  {
    id: "eventual-consistency",
    term: "Eventual consistency",
    definition:
      "If writes stop, all replicas will eventually hold the same value. In the meantime, a read may return an older value.",
    note: "It promises convergence, not a time limit. In practice the gap is usually short.",
  },
  {
    id: "network-partition",
    term: "Network partition",
    definition:
      "A network fault that splits nodes into groups that can't reach each other, even though the nodes themselves are still running.",
  },
  {
    id: "cap-theorem",
    term: "CAP theorem",
    definition:
      "When a network partition happens, a replicated system must choose between consistency (refuse some requests rather than return stale data) and availability (answer every request, possibly with stale data).",
  },
  {
    id: "quorum",
    term: "Quorum",
    definition:
      "The minimum number of replicas that must respond for a read or write to count as successful. With N replicas, write quorum W and read quorum R, choosing W + R greater than N makes every read overlap the latest write, as long as both use the key's own N replicas (a strict quorum).",
  },
  {
    id: "version-vector",
    term: "Version vector",
    definition:
      "A small set of counters, one per replica, attached to a value. Comparing two vectors shows whether one version replaced the other or whether they were written concurrently and conflict.",
  },
  {
    id: "gossip-protocol",
    term: "Gossip protocol",
    definition:
      "A way for nodes to share information (such as who is alive) by each periodically telling a few random peers what it knows, so news spreads through the cluster like a rumour.",
  },
  {
    id: "hinted-handoff",
    term: "Hinted handoff",
    definition:
      "When a replica is temporarily down, another node accepts its writes with a note (a hint) saying who they belong to, and passes them on when the replica returns.",
  },
  {
    id: "merkle-tree",
    term: "Merkle tree",
    definition:
      "A tree of hashes where each parent is the hash of its children. Two replicas compare the top hashes and only drill into branches that differ, finding mismatched data without sending all of it.",
  },
];
