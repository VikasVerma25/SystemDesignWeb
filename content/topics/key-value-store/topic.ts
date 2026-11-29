import type { TopicInput } from "../../schema";

const KV_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/06.%20Key-Value%20Store";

export const keyValueStore: TopicInput = {
  id: "key-value-store",
  title: "Key-value store",
  stage: 2,
  summary:
    "Design a distributed key-value store step by step: requirements, partitioning, replication, tunable consistency, failure handling, and the write and read paths on each node.",
  level: "intermediate",
  prerequisites: ["consistent-hashing", "consistency"],
  objectives: [
    "Clarify requirements for a key-value store and explain why one server isn't enough",
    "Combine consistent hashing, replication and quorums into a distributed design",
    "Choose a technique for each failure case: gossip, hinted handoff, Merkle trees",
    "Describe the write path (commit log, memtable, SSTable) and read path (memtable, Bloom filter, SSTables)",
  ],
  glossary: [
    "key-value-store",
    "consistent-hashing",
    "quorum",
    "cap-theorem",
    "version-vector",
    "hinted-handoff",
    "write-ahead-log",
    "memtable",
    "sstable",
    "bloom-filter",
    "compaction",
  ],
  units: [
    {
      id: "kv-requirements",
      title: "Requirements and the single-server start",
      estimatedMinutes: 7,
      takeaways: [
        "A key-value store offers put(key, value) and get(key); the interesting part is doing it at scale with high availability.",
        "Pin down value size, data volume, read/write ratio, latency target and the consistency you need before designing.",
        "A single in-memory hash table is fast but limited by one machine's memory and is a single point of failure, which forces a distributed design.",
      ],
      interviewRelevance:
        "'Design a key-value store' is a classic question. Interviewers watch whether you clarify requirements and reach the distributed design for good reasons, not by reflex.",
      activities: [
        {
          id: "kv-questions",
          type: "multi-select",
          prompt:
            "You're asked to design a key-value store. Which clarifying questions most change the design? Select all that apply.",
          hints: [
            "Which answers would change how many machines you need, or how replicas behave?",
            "One option is about a detail that doesn't affect the architecture.",
          ],
          solution:
            "Data volume and value size decide whether one machine can hold it. The read/write ratio and latency target shape the storage engine and quorum settings. Whether stale reads are acceptable decides CP versus AP. The programming language of the clients doesn't change the architecture.",
          options: [
            { id: "size", text: "How much data in total, and how big is a typical value?", correct: true, explanation: "This decides how many machines you need and whether data fits in memory." },
            { id: "consistency", text: "Is it acceptable for a read to briefly return an older value?", correct: true, explanation: "This is the consistency versus availability choice that drives replication and quorums." },
            { id: "ratio", text: "What's the read/write ratio and the latency target?", correct: true, explanation: "These shape quorum settings and the storage engine." },
            { id: "language", text: "Which programming language will the clients use?", correct: false, explanation: "Clients talk over the network via an API; their language doesn't change the design." },
          ],
        },
        {
          id: "kv-storage",
          type: "estimate",
          prompt:
            "The store must hold 2 billion key-value pairs, averaging 500 bytes per pair (key plus value), with 3 replicas of everything. How much storage is needed in total, in terabytes?",
          answer: 3,
          unit: "TB",
          tolerance: 0.2,
          assumptions: [
            "2 billion pairs at an average of 500 bytes each.",
            "Each pair is stored 3 times.",
            "1 TB = 10¹² bytes; ignore indexes and overhead.",
          ],
          hints: [
            "First multiply pairs by bytes per pair.",
            "Then multiply by the number of replicas.",
          ],
          solution:
            "2 × 10⁹ pairs × 500 bytes = 10¹² bytes = 1 TB of raw data. With 3 replicas, 3 TB in total. That's far more than one machine's memory (typically tens to hundreds of GB), so a single in-memory server can't hold it.",
        },
      ],
    },
    {
      id: "kv-distributed",
      title: "Partitioning, replication and consistency",
      estimatedMinutes: 10,
      takeaways: [
        "Partition keys with consistent hashing and virtual nodes; replicate each key to the next N distinct servers clockwise, ideally in different racks or data centres.",
        "Tune consistency with N, W and R; any node can coordinate a request.",
        "Each failure case has its own tool: gossip for detection, hinted handoff for short outages, Merkle-tree anti-entropy for permanent drift, version vectors for conflicts.",
      ],
      interviewRelevance:
        "This is the heart of the interview: show how the building blocks fit together, and explain which one handles each failure scenario.",
      activities: [
        {
          id: "kv-component-match",
          type: "match",
          prompt: "Match each problem in a distributed key-value store to the technique that usually solves it.",
          hints: [
            "Two of these are about failures: one temporary, one long-term.",
            "Detecting conflicting versions needs something better than a timestamp.",
          ],
          solution:
            "Partitioning: consistent hashing. Tunable consistency: quorums (N, W, R). Concurrent conflicting writes: version vectors. Knowing which nodes are alive: gossip. A replica down for a few minutes: hinted handoff. Replicas drifting apart over time: anti-entropy with Merkle trees.",
          pairs: [
            { left: "Spreading keys across nodes", right: "Consistent hashing with virtual nodes" },
            { left: "Trading consistency against latency", right: "Quorum settings N, W and R" },
            { left: "Detecting concurrent conflicting writes", right: "Version vectors" },
            { left: "Knowing which nodes are alive", right: "Gossip protocol" },
            { left: "A replica down for a few minutes", right: "Sloppy quorum with hinted handoff" },
            { left: "Replicas drifting apart over time", right: "Anti-entropy with Merkle trees" },
          ],
        },
        {
          id: "replica-placement",
          type: "spot-the-flaw",
          prompt: "What's wrong with how this store places replicas?",
          scenario:
            "Each physical server has 100 virtual nodes on the ring. To store N = 3 copies of a key, the store walks clockwise from the key and writes to the first 3 virtual nodes it meets.",
          hints: [
            "Who owns those 3 virtual nodes?",
            "With 100 positions per server, neighbouring positions can belong to the same machine.",
          ],
          solution:
            "Consecutive virtual nodes can belong to the same physical server, so two or even all three 'replicas' might sit on one machine. If it fails, the key is lost or unavailable. Walk clockwise and pick the first 3 distinct physical servers, ideally in different racks or data centres.",
          options: [
            {
              id: "too-few",
              text: "3 replicas is too few for any real system",
              correct: false,
              explanation: "N = 3 is a very common, sensible choice. The flaw is where the copies go.",
            },
            {
              id: "same-server",
              text: "Several of the 3 virtual nodes may belong to the same physical server",
              correct: true,
              explanation: "Right. Replicas must be on distinct physical servers, or one failure loses several copies.",
            },
            {
              id: "clockwise",
              text: "Replicas should be chosen at random, not clockwise",
              correct: false,
              explanation: "Walking clockwise is fine and lets every node compute replica locations. It just needs to skip duplicate servers.",
            },
          ],
        },
        {
          id: "read-heavy-quorum",
          type: "mcq",
          prompt:
            "Your store has N = 3. Traffic is 95% reads, reads must be fast and should see the latest write, and writes can be a bit slower. Which setting fits best?",
          hints: [
            "W + R must be greater than 3 for reads to overlap the latest write.",
            "To make reads fast, keep R small.",
          ],
          solution:
            "W = 3, R = 1 makes every read hit just one replica (fast), and since every write reaches all three, any replica is up to date. The cost: a write fails when any replica is down (or falls back to a sloppy quorum, which loses the overlap guarantee until hinted handoff catches up). W = 1, R = 1 is fast but can return stale data; W = 1, R = 3 makes reads slowest; W = 2, R = 2 is a fine balanced default but slower reads than R = 1.",
          options: [
            { id: "w1r1", text: "W = 1, R = 1", correct: false, explanation: "1 + 1 = 2 isn't more than 3, so reads can be stale." },
            { id: "w2r2", text: "W = 2, R = 2", correct: false, explanation: "Valid and balanced, but every read waits for two replicas when reads are the priority." },
            { id: "w3r1", text: "W = 3, R = 1", correct: true, explanation: "Yes: reads touch one replica, and 3 + 1 = 4 keeps them current. Writes pay the price." },
            { id: "w1r3", text: "W = 1, R = 3", correct: false, explanation: "That optimises writes, the opposite of what this workload needs." },
          ],
        },
      ],
    },
    {
      id: "kv-read-write-paths",
      title: "Inside a node: write and read paths",
      estimatedMinutes: 9,
      takeaways: [
        "Write path: append to the commit log (durability), update the memtable (speed), and flush the memtable to an immutable SSTable when full.",
        "Read path: check the memtable, then SSTables from newest to oldest, using Bloom filters to skip files that definitely don't hold the key.",
        "Compaction merges SSTables in the background to keep reads fast and reclaim space; deletes are written as markers (tombstones).",
      ],
      interviewRelevance:
        "Strong candidates can go one level deeper than 'it stores data on disk'. Explaining why writes are fast (sequential appends) and how Bloom filters speed up reads is a common follow-up.",
      activities: [
        {
          id: "write-path-steps",
          type: "order-steps",
          prompt: "Put the steps of the write path on a single node in order.",
          hints: [
            "Durability first: what survives a crash?",
            "The in-memory table is only written to disk once it fills up.",
          ],
          solution:
            "The node appends the write to the commit log on disk so it survives a crash, then inserts it into the in-memory memtable and acknowledges. When the memtable reaches its size threshold, it's flushed to disk as a new sorted, immutable SSTable, and the matching part of the commit log can be discarded.",
          steps: [
            "Append the write to the commit log on disk",
            "Insert the key and value into the memtable in memory",
            "Acknowledge the write",
            "When the memtable is full, flush it to disk as a new SSTable",
            "Discard the commit log entries now safely in the SSTable",
          ],
        },
        {
          id: "bloom-predict",
          type: "predict-reveal",
          prompt:
            "A read for key 'k42' misses the memtable. The node has 5 SSTables. Their Bloom filters say: SSTable 5 (newest) 'definitely not', SSTable 4 'maybe', SSTables 3, 2 and 1 'definitely not'. How many SSTables does the node read from disk?",
          hints: [
            "'Definitely not' can be trusted completely.",
            "'Maybe' means the file has to be checked, but the key might still not be there.",
          ],
          solution:
            "Only SSTable 4. The Bloom filters rule out the other four with certainty, so the node checks just one file. If k42 is in SSTable 4, that's the answer; if not (a false positive), the key doesn't exist anywhere on this node.",
          options: [
            { id: "five", text: "All 5", correct: false, explanation: "That's what happens without Bloom filters. 'Definitely not' lets the node skip a file." },
            { id: "one", text: "Just 1 (SSTable 4)", correct: true, explanation: "Yes. Only the 'maybe' file needs a disk read." },
            { id: "zero", text: "None: 'maybe' isn't good enough to bother", correct: false, explanation: "'Maybe' could mean the key really is there, so the node must check." },
          ],
          reveal:
            "One disk read instead of five. Bloom filters never give false negatives, so skipping 'definitely not' files is safe. They do give occasional false positives, which cost an unnecessary read but never a wrong answer.",
        },
        {
          id: "crash-recovery",
          type: "short-answer",
          prompt:
            "A node acknowledges a write, then crashes before its memtable is flushed to an SSTable. Is the write lost? Explain what happens when the node restarts, and one setting that affects the answer.",
          hints: [
            "The memtable is in memory; what was written to disk before the acknowledgement?",
            "Writing to the log doesn't always mean the data has physically reached the disk straight away.",
          ],
          solution:
            "The write was appended to the commit log before being acknowledged, so on restart the node replays the log and rebuilds the memtable: the write isn't lost. Whether the log entry was actually forced to disk (fsync) before acknowledging matters: syncing every write is safest but slower; syncing in batches or on a timer is faster but can lose the writes since the last sync in a power failure. Replication to other nodes also protects it.",
          rubric: [
            "States that the commit log on disk holds the write",
            "Explains replaying the log on restart to rebuild the memtable",
            "Mentions fsync or batching as a durability versus speed trade-off",
            "Notes that replicas on other nodes provide extra protection",
          ],
          modelAnswer:
            "Not normally. Before acknowledging, the node appended the write to its commit log on disk. On restart it replays the commit log and rebuilds the memtable, so the write is recovered. The catch is how the log is synced: if the node forces every append to disk (fsync) before acknowledging, nothing acknowledged is lost, but writes are slower. If it syncs in batches or on a timer (anything from milliseconds to seconds, depending on configuration), a power cut can lose the writes since the last sync. Even then, with W of 2 or more the write also exists on other replicas, and anti-entropy or read repair would restore it.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "How does a distributed key-value store decide which nodes hold a key's replicas?",
        answer:
          "Hash the key onto a consistent-hashing ring and walk clockwise, choosing the first N distinct physical servers (ideally in different racks or data centres).",
      },
      {
        question: "What are the three main steps of the write path on one node?",
        answer:
          "Append to the commit log, update the in-memory memtable, and flush the memtable to an immutable SSTable on disk when it's full.",
      },
      {
        question: "What does a Bloom filter tell you during a read?",
        answer:
          "Whether a key is definitely not in an SSTable (skip it) or might be (read it). False positives happen; false negatives don't.",
      },
    ],
    summary:
      "A distributed key-value store partitions keys with consistent hashing, replicates each key to N distinct servers, and tunes consistency with W and R. Gossip detects failures, hinted handoff covers short outages, Merkle trees repair drift and version vectors expose conflicts. On each node, writes go to a commit log and memtable and are flushed to SSTables; reads check the memtable, then SSTables, skipping files with Bloom filters, while compaction keeps the file count down.",
    commonMistakes: [
      "Jumping to a distributed design without asking about data size, consistency needs and access patterns.",
      "Placing replicas on consecutive virtual nodes that may share one physical server.",
      "Forgetting the commit log, so acknowledged writes in the memtable would be lost on a crash.",
      "Thinking a Bloom filter 'maybe' means the key is definitely there.",
    ],
    applicationQuestion: {
      question:
        "A session store must keep working even if a whole data centre is cut off, and users rarely mind a slightly stale session. How would you configure the key-value store?",
      answer:
        "Favour availability (AP): N = 3 with replicas spread across data centres, W = 1 or 2 and R = 1 for low latency, sloppy quorums and hinted handoff so writes continue during the outage, and last-write-wins or version vectors to resolve conflicts afterwards. Run anti-entropy to repair replicas once the data centre reconnects.",
    },
  },
  sources: [{ title: "system-design-notes: Key-Value Store", url: KV_SOURCE }],
  status: "draft",
};
