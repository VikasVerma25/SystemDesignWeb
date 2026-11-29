import type { InterviewProblemInput } from "../../schema";

export const problem: InterviewProblemInput = {
  id: "web-crawler",
  title: "Design a web crawler",
  prompt: "Design a web crawler that a search engine can use to download and keep up to date a large portion of the web.",
  context:
    "A 45-minute interview. The interviewer wants to see the full crawl loop, sensible estimates, and a deep dive into politeness, de-duplication and robustness. Scope and numbers are yours to clarify.",
  difficulty: "intermediate",
  relatedTopics: ["web-crawler", "queues", "consistent-hashing", "caching"],
  clarifyingQuestions: [
    { question: "What is the crawler for?", answer: "Search engine indexing." },
    { question: "How many pages, and how often?", answer: "1 billion pages per month." },
    { question: "Which content types?", answer: "HTML only for now, but the design should allow other types later." },
    { question: "Do we need updated pages as well as new ones?", answer: "Yes, pages that change should be re-crawled." },
    { question: "How long do we keep pages, and what about duplicates?", answer: "Keep pages for 5 years. Pages with duplicate content should be ignored." },
  ],
  steps: {
    requirements: {
      guidance: "List functional and non-functional requirements after your clarifying questions.",
      hints: [
        "Functional: where crawling starts, what is downloaded, what is stored, how updates are handled.",
        "Non-functional: scalability, robustness, politeness, extensibility.",
      ],
      reference:
        "Functional: start from seed URLs, download HTML pages, extract links and crawl them, skip duplicate content and already-seen URLs, re-crawl changed pages, store pages for 5 years, obey robots.txt. Non-functional: scale to 1B pages/month across many machines; robust to bad HTML, slow servers, traps and crashes; polite (never overload a site); extensible to new content types.",
    },
    estimation: {
      guidance: "Estimate download rate and storage. State your assumptions.",
      hints: [
        "A month is about 2.6 million seconds.",
        "Assume an average page size, then multiply by pages per month and months retained.",
      ],
      reference:
        "Rate: 1B / (30 × 86,400 ≈ 2.6M s) ≈ 400 pages/s, peak ~800. Storage: assume 500 KB per page: 1B × 500 KB = 500 TB/month; × 60 months = 30 PB before compression and replication. Seen-URL set: 1B+ URLs at ~100 bytes ≈ 100 GB, which motivates a Bloom filter or sharding.",
    },
    "api-data-model": {
      guidance: "A crawler has no public API, so describe its internal interfaces and the main stored data.",
      hints: [
        "What does each component hand to the next?",
        "What needs to be stored: pages, URL metadata, hashes?",
      ],
      reference:
        "Internal flow: frontier.next() → URL; downloader.fetch(URL) → HTML; parser.parse(HTML) → content and links; frontier.add(URLs). Stored data: page store (object storage) keyed by URL hash with HTML, fetch time and content hash; URL metadata table (url, host, last_crawled, last_changed, priority, status); content-hash set for duplicates; seen-URL Bloom filter or sharded hash set; per-host robots.txt cache; DNS cache.",
    },
    "high-level-design": {
      guidance: "Draw the crawl loop components and how URLs and pages flow between them.",
      hints: [
        "Start with seed URLs and the frontier, and follow one URL all the way around the loop.",
        "Where do the two 'seen' checks go, and where are pages stored?",
      ],
      reference:
        "Seed URLs → URL frontier → HTML downloader (with DNS resolver cache and robots.txt cache) → content parser → content seen? (hash lookup) → page storage → link extractor → URL filter → URL seen? (Bloom filter) → back to the frontier. Many crawl servers run this loop in parallel, each owning a set of hosts assigned by consistent hashing.",
    },
    "data-flows": {
      guidance: "Walk through one URL being crawled, and a page being re-crawled later.",
      hints: [
        "Crawl: what checks happen before and after download?",
        "Re-crawl: how do you know whether the page changed, and what does that affect?",
      ],
      reference:
        "Crawl: a worker takes a URL from its host's back queue → checks robots.txt (cached) → resolves the host via DNS cache → downloads with a short timeout → parses and validates → hashes content; if seen, stops → stores the page → extracts and normalises links → filters them → drops seen URLs → sends new URLs to the prioritiser and front queues. Re-crawl: when a URL's re-crawl time arrives, it's re-queued; after download, the new hash is compared with the old one, and changed pages get shorter re-crawl intervals while unchanged pages get longer ones.",
    },
    "deep-dive": {
      guidance: "Go deep on the URL frontier: how it achieves both politeness and priority.",
      hints: [
        "Why does a single FIFO queue fail?",
        "Two layers of queues: one for importance, one for hosts.",
      ],
      reference:
        "A single FIFO queue fills with runs of same-host links, so many workers hit one site. Politeness: back queues, one per host, with a mapping table and router; each worker drains one back queue and waits between downloads; obey robots.txt and any crawl delay. Priority: a prioritiser scores URLs (link-based importance, traffic, change rate) into front queues per priority; a selector favours high-priority queues but still drains low ones. Storage: mostly on disk with in-memory buffers at both ends; persisted for crash recovery.",
    },
    "bottlenecks-tradeoffs": {
      guidance: "What slows the crawler down, what goes wrong, and what trade-offs did you make?",
      hints: [
        "Think about DNS, slow servers, duplicate content, memory for seen URLs, and traps.",
        "Bloom filter vs hash set; politeness vs speed; freshness vs bandwidth.",
      ],
      reference:
        "DNS: lookups are slow, so cache them. Slow servers: short timeouts and retries later. Locality: crawl servers near target sites. Seen URLs: a Bloom filter saves memory but occasionally skips unvisited pages (false positives, never false negatives); a hash set is exact but larger. Duplicates: content hashes catch exact copies; SimHash for near-duplicates. Traps: max URL length and depth, per-host page caps, pattern detection, blocklists. Crashes: persist frontier and state; consistent hashing reassigns a dead server's hosts. Trade-offs: politeness caps per-host speed, so throughput comes from crawling many hosts at once; freshness vs bandwidth for re-crawls.",
    },
    summary: {
      guidance: "Summarise the design and say what you'd add with more time.",
      hints: [
        "Restate the loop, the frontier design, and de-duplication.",
        "Improvements: JavaScript-rendered pages, more content types, spam detection, near-duplicates.",
      ],
      reference:
        "A distributed, breadth-first crawl loop runs on many servers partitioned by host. A two-layer URL frontier balances priority and politeness, with robots.txt respected. Downloads are sped up by parallelism, DNS caching, locality and timeouts. Content hashes drop duplicate pages and a Bloom filter drops seen URLs; trap limits and saved state keep it robust, and change-based re-crawling keeps it fresh. With more time: rendering JavaScript-heavy pages, adding images and PDFs as new modules, near-duplicate detection, and spam filtering.",
    },
  },
  referenceArchitecture: {
    nodes: [
      { id: "seeds", kind: "database", label: "Seed URLs" },
      { id: "frontier", kind: "queue", label: "URL frontier (front + back queues)" },
      { id: "downloader", kind: "worker", label: "HTML downloaders" },
      { id: "dns", kind: "dns", label: "DNS resolver" },
      { id: "dnscache", kind: "cache", label: "DNS + robots.txt cache" },
      { id: "parser", kind: "worker", label: "Content parser" },
      { id: "hashes", kind: "cache", label: "Content hash set" },
      { id: "pages", kind: "object-storage", label: "Page storage" },
      { id: "extractor", kind: "worker", label: "Link extractor + URL filter" },
      { id: "seen", kind: "cache", label: "URL seen (Bloom filter)" },
      { id: "urldb", kind: "database", label: "URL metadata" },
    ],
    edges: [
      { from: "seeds", to: "frontier", label: "start" },
      { from: "frontier", to: "downloader", label: "next URL" },
      { from: "downloader", to: "dnscache", label: "lookup" },
      { from: "dnscache", to: "dns", label: "on miss" },
      { from: "downloader", to: "parser", label: "HTML" },
      { from: "parser", to: "hashes", label: "content seen?" },
      { from: "parser", to: "pages", label: "store page" },
      { from: "parser", to: "extractor", label: "" },
      { from: "extractor", to: "seen", label: "URL seen?" },
      { from: "extractor", to: "frontier", label: "new URLs" },
      { from: "frontier", to: "urldb", label: "priority, re-crawl times" },
    ],
  },
  alternatives: [
    "A plain hash set (sharded) for seen URLs instead of a Bloom filter: exact, at higher memory cost.",
    "A distributed message queue (such as Kafka) partitioned by host as the frontier, instead of custom disk-backed queues.",
    "Depth-limited crawling per site instead of global BFS, for focused crawlers that only need certain sites.",
  ],
  commonMistakes: [
    "Using one FIFO queue and ignoring politeness.",
    "Forgetting robots.txt.",
    "Not estimating storage, then missing that pages need distributed storage.",
    "Claiming a Bloom filter can cause re-downloads (false negatives) or ignoring its false positives.",
    "Ignoring spider traps and crash recovery.",
  ],
  followUpQuestions: [
    "How would you crawl pages that are rendered with JavaScript?",
    "How would you decide how often to re-crawl each page?",
    "How would you detect near-duplicate pages?",
    "How would you add images and PDFs?",
    "How would you prioritise when bandwidth is limited?",
  ],
  status: "draft",
};
