import type { TopicInput } from "../../schema";

const SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/24.%20S3-like%20Object%20Storage";

export const objectStorage: TopicInput = {
  id: "object-storage",
  title: "S3-like object storage",
  stage: 4,
  summary:
    "Design a store like Amazon S3: buckets and objects, a separate metadata service and data service, durability through replication or erasure coding, and large uploads, versioning and clean-up.",
  level: "advanced",
  prerequisites: ["replication-sharding"],
  objectives: [
    "Compare block, file and object storage and say when each fits",
    "Sketch an object store that separates metadata from data and walk through an upload and a download",
    "Compare replication and erasure coding on storage overhead, durability and cost of repair",
    "Explain multipart upload, versioning and garbage collection",
  ],
  glossary: ["object-storage", "erasure-coding", "multipart-upload", "replication", "sharding", "availability"],
  units: [
    {
      id: "storage-basics",
      title: "Block, file and object storage",
      estimatedMinutes: 7,
      takeaways: [
        "Block storage gives raw disk blocks to one machine; file storage gives a shared folder tree; object storage gives a flat namespace of immutable objects over HTTP.",
        "An object is data plus metadata, found by bucket name and key. You replace objects rather than editing them in place.",
        "Object stores are built for huge capacity, very high durability and cheap storage, not low-latency small edits.",
      ],
      interviewRelevance:
        "Interviewers often open by checking you know why object storage exists and what it is bad at, before you design one. It also appears as a building block in YouTube, Drive and chat designs.",
      activities: [
        {
          id: "storage-match",
          type: "match",
          prompt: "Match each storage type to the job it fits best.",
          hints: [
            "Think about who uses each one: a single server's operating system, a team of people, or an application over the internet.",
            "Databases want fast, small, in-place writes. Photos and backups are written once and read many times.",
          ],
          solution:
            "Block storage suits a database's disk on one server (fast, in-place writes). File storage suits a shared drive for a team (folders, many readers). Object storage suits user photos, videos and backups (huge, cheap, written once, read by URL).",
          pairs: [
            { left: "Block storage", right: "The disk under a database running on one virtual machine" },
            { left: "File storage", right: "A shared network folder that several office machines mount" },
            { left: "Object storage", right: "Billions of user-uploaded photos served by URL" },
          ],
        },
        {
          id: "object-edit",
          type: "mcq",
          prompt: "A user changes one sentence in a 50 MB document stored as an object. What does a typical object store do?",
          hints: [
            "Recall the property that makes objects easy to replicate and cache.",
            "Objects are immutable. What does 'changing' one mean, then?",
          ],
          solution:
            "Objects are immutable, so the client uploads a whole new object under the same key (or a new version of it). The store does not patch bytes in the middle. That keeps replication and caching simple, at the cost of re-uploading. Apps that need small edits, like Google Drive, split files into blocks first.",
          options: [
            {
              id: "patch",
              text: "It patches the changed bytes in place inside the stored object.",
              correct: false,
              explanation: "That's how block storage behaves. Object stores don't support editing a range inside an existing object.",
            },
            {
              id: "replace",
              text: "The whole object is uploaded again and replaces the old one (or becomes a new version).",
              correct: true,
              explanation: "Right. Immutability is a deliberate trade-off: simpler durability and caching, more data sent per change.",
            },
            {
              id: "lock",
              text: "It locks the object, opens it like a file and saves the change.",
              correct: false,
              explanation: "There is no file-system style open and lock. Clients talk to the store with simple PUT, GET and DELETE requests.",
            },
          ],
        },
      ],
    },
    {
      id: "data-and-metadata",
      title: "High-level design: metadata and data apart",
      estimatedMinutes: 9,
      takeaways: [
        "Split the store into a metadata service (names, sizes, locations, permissions) and a data service (the raw bytes).",
        "Metadata is small and queried often, so it lives in a sharded database; data is huge and write-once, so it lives on many storage nodes.",
        "Small objects are packed into large append-only files, and the metadata records which file and offset each object sits at.",
      ],
      interviewRelevance:
        "Separating metadata from data is the key idea interviewers look for. It shows up again in Google Drive, YouTube and distributed file systems.",
      activities: [
        {
          id: "upload-order",
          type: "order-steps",
          prompt: "Put the steps of uploading an object in order.",
          hints: [
            "Nothing should happen before you know who the user is and whether they may write to the bucket.",
            "The metadata entry should only point at bytes that have already been stored safely.",
          ],
          solution:
            "Authenticate and check the user may write to the bucket, send the bytes to the data service, which stores them on several nodes and returns an object id, then record the metadata (key → object id, size, location), and finally reply success. Writing metadata last avoids an entry that points to missing data.",
          steps: [
            "The API service authenticates the request and checks the user may write to the bucket",
            "The API service streams the bytes to the data service",
            "The data service stores the bytes on several storage nodes and returns an object id",
            "The API service writes a metadata record linking the key to that object id",
            "The client receives a success response",
          ],
        },
        {
          id: "small-files-flaw",
          type: "spot-the-flaw",
          prompt: "What's the main problem with this storage layout?",
          scenario:
            "Each storage node saves every object as its own file on the local file system. Most objects are under 10 KB, and each node holds about 2 billion of them.",
          hints: [
            "File systems keep bookkeeping data for every file, and disks have a minimum block size.",
            "Think about what happens to wasted space and to the file system's own index at billions of tiny files.",
          ],
          solution:
            "Billions of tiny files waste space (each file uses at least one disk block, often 4 KB) and overwhelm the file system's per-file bookkeeping, which slows lookups. The usual fix is to append small objects into large files (for example a few GB each) and keep a mapping from object id to file name, offset and size.",
          options: [
            {
              id: "tiny-files",
              text: "Billions of tiny files waste disk blocks and overload the file system's per-file bookkeeping.",
              correct: true,
              explanation: "Yes. Packing small objects into big append-only files and tracking offsets solves both problems.",
            },
            {
              id: "too-few",
              text: "2 billion objects is too few to justify a dedicated storage node.",
              correct: false,
              explanation: "The count is large, not small. The issue is how they are laid out, not whether the node is needed.",
            },
            {
              id: "no-http",
              text: "Storage nodes should talk HTTP to the client directly instead of through an API service.",
              correct: false,
              explanation: "Routing through an API service for auth and metadata is normal. It doesn't explain the layout problem.",
            },
          ],
        },
        {
          id: "metadata-shard",
          type: "mcq",
          prompt: "The metadata table (bucket, key → object id, size, version) has grown to billions of rows. How would you shard it so that lookups by bucket and key stay fast and 'list objects with prefix photos/2024/' in one bucket still works?",
          hints: [
            "Listing needs rows with the same bucket and similar keys to be easy to find together.",
            "Hashing by object id spreads one bucket's keys across every shard.",
          ],
          solution:
            "Sharding by bucket plus key (for example by hash of bucket and key, or by key ranges within a bucket) lets a lookup by bucket and key go straight to one shard. Pure hashing spreads keys evenly but turns prefix listing into a query on every shard, which the system then merges. Range sharding by key keeps prefixes together but can create hot shards. Many designs accept scatter-gather for listing because lookups by exact key are far more common.",
          options: [
            {
              id: "by-id",
              text: "Shard by object id only, so every shard gets an even share.",
              correct: false,
              explanation: "Even, but the object id isn't known when a client asks for bucket + key, so every lookup would hit all shards.",
            },
            {
              id: "by-size",
              text: "Shard by object size so big and small objects are kept apart.",
              correct: false,
              explanation: "Size doesn't help any common query, and lookups by key would have to search every shard.",
            },
            {
              id: "by-bucket-key",
              text: "Shard by bucket and key, accepting that a prefix listing may need to query several shards and merge results.",
              correct: true,
              explanation: "Right. Exact lookups go to one shard; listing is rarer and can afford a scatter-gather or key-range layout.",
            },
          ],
        },
      ],
    },
    {
      id: "durability-and-lifecycle",
      title: "Durability, large uploads and clean-up",
      estimatedMinutes: 10,
      takeaways: [
        "3× replication has 200% storage overhead and survives 2 lost copies; an 8+4 erasure code has 50% overhead and survives any 4 lost chunks.",
        "Erasure coding saves space but makes writes, reads after failures and repairs more expensive, so it suits large or colder data.",
        "Multipart upload makes big uploads resumable; versioning keeps old copies; garbage collection reclaims space from deleted and orphaned data.",
      ],
      interviewRelevance:
        "The replication versus erasure coding trade-off is the classic object-storage deep dive. Getting the overhead numbers right is an easy way to stand out.",
      activities: [
        {
          id: "overhead-estimate",
          type: "estimate",
          prompt:
            "You store 100 TB of customer data. How many terabytes of raw disk do you save by switching from 3× replication to an 8+4 erasure code?",
          answer: 150,
          unit: "TB",
          tolerance: 0.1,
          assumptions: [
            "3× replication stores three full copies of every byte.",
            "An 8+4 code stores 8 data chunks plus 4 parity chunks for every 8 chunks of data.",
            "Ignore metadata and free-space headroom.",
          ],
          hints: [
            "Work out the raw storage for each scheme separately.",
            "Replication: 100 × 3. Erasure coding: 100 × 12 ÷ 8.",
          ],
          solution:
            "Replication: 100 TB × 3 = 300 TB raw (200 TB extra, 200% overhead). 8+4 erasure coding: 100 TB × 12/8 = 150 TB raw (50 TB extra, 50% overhead). Saving: 300 − 150 = 150 TB, half the disks.",
        },
        {
          id: "durability-choice",
          type: "multi-select",
          prompt: "Which statements about 3× replication versus 8+4 erasure coding are true? Select all that apply.",
          hints: [
            "Count how many pieces can be lost in each scheme before data is gone.",
            "Rebuilding an erasure-coded chunk needs data from several other nodes.",
          ],
          solution:
            "8+4 survives any 4 lost chunks; 3× replication survives 2 lost copies. Erasure coding uses less space but a read after a failure, and a repair, must fetch 8 chunks from 8 nodes and compute, so it costs more network and CPU. Replication reads are simplest: any one copy will do.",
          options: [
            { id: "ec-tolerates-4", text: "An 8+4 code can lose any 4 of its 12 chunks and still rebuild the data.", correct: true, explanation: "Yes: any 8 of the 12 chunks are enough to reconstruct." },
            { id: "rep-tolerates-2", text: "3× replication can lose 2 of its 3 copies and still serve the data.", correct: true, explanation: "Yes: one surviving copy is enough." },
            {
              id: "ec-cheaper-repair",
              text: "Repairing a lost erasure-coded chunk is cheaper than re-copying a replica.",
              correct: false,
              explanation: "It's usually more expensive: the node must read 8 chunks from other nodes and recompute, instead of copying one replica.",
            },
            {
              id: "rep-faster-read",
              text: "Replication gives simpler, faster reads because any single copy holds the whole object.",
              correct: true,
              explanation: "Right. Erasure-coded reads may need several nodes, especially after a failure.",
            },
          ],
        },
        {
          id: "gc-short",
          type: "short-answer",
          prompt:
            "A user deletes an object. Why might the store mark it deleted instead of freeing the disk space immediately, and how does the space eventually get reclaimed?",
          hints: [
            "Small objects are packed together inside large append-only files.",
            "Think of a background job that rewrites files without the dead objects.",
          ],
          solution:
            "Deleting just marks the metadata (and possibly a delete marker if versioning is on). The bytes sit inside a large shared file, so they can't be cut out cheaply. A background garbage collector later copies live objects into a new file, updates their locations, and deletes the old file, which is called compaction.",
          rubric: [
            "Explains that objects share large append-only files, so removing bytes in place is expensive",
            "Says deletion is a metadata change (marked deleted or a delete marker with versioning)",
            "Describes compaction: copy live objects to a new file, update the mapping, drop the old file",
            "Mentions another source of garbage, such as orphaned data from failed uploads or abandoned multipart parts",
          ],
          modelAnswer:
            "Small objects are appended into large shared files, so freeing one object's bytes would mean rewriting the whole file on the spot. Instead a delete just marks the object deleted in the metadata store (or adds a delete marker when versioning is on), and reads stop finding it immediately. A background garbage collector periodically picks files with lots of dead space, copies the live objects into a fresh file, updates their locations in the metadata, then deletes the old file. The same job removes orphaned data, such as bytes from uploads that failed before the metadata was written and parts of abandoned multipart uploads.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why separate the metadata service from the data service in an object store?",
        answer:
          "They have different shapes: metadata is small and queried constantly (lookups, listing), so it fits a sharded database; data is huge and write-once, so it fits many cheap storage nodes. Each can be scaled and tuned on its own.",
      },
      {
        question: "What are the storage overheads of 3× replication and an 8+4 erasure code?",
        answer: "3× replication stores 300% of the data (200% overhead). 8+4 stores 12/8 = 150% (50% overhead).",
      },
      {
        question: "What problem does multipart upload solve?",
        answer:
          "Large uploads over flaky networks. Parts are uploaded in parallel and retried individually, so a failure costs one part, not the whole file. The store combines parts on completion.",
      },
    ],
    summary:
      "Object storage keeps immutable objects in buckets, found by key over HTTP. A good design separates a metadata service (keys, versions, locations) from a data service (bytes packed into large files on many nodes). Durability comes from replication (simple, fast, 200% overhead at 3×) or erasure coding (cheaper, 50% overhead at 8+4, costlier repairs). Multipart upload, versioning and garbage collection round out the design.",
    commonMistakes: [
      "Saying replication and erasure coding have the same overhead, or quoting 3× replication as '300% overhead' instead of 200% extra.",
      "Storing every small object as its own file on disk.",
      "Writing the metadata record before the bytes are safely stored.",
      "Forgetting that deletes leave garbage that a background process must reclaim.",
    ],
    applicationQuestion: {
      question:
        "A company stores frequently read thumbnails and rarely read video archives in the same object store. How would you protect each type of data?",
      answer:
        "Use replication (for example 3×) for hot thumbnails: reads are fast and any copy will do, and they're small so the overhead costs little. Use erasure coding (for example 8+4) for large, cold archives: it halves the raw storage, and the slower reads and repairs matter less for rarely accessed data.",
    },
  },
  sources: [{ title: "system-design-notes: S3-like Object Storage", url: SOURCE }],
  status: "draft",
};
