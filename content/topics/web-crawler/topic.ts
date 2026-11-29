import type { TopicInput } from "../../schema";

const SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/09.%20Web%20Crawler";

export const webCrawler: TopicInput = {
  id: "web-crawler",
  title: "Web crawler",
  stage: 3,
  summary:
    "Design a crawler that downloads a billion pages a month: the crawl loop, a URL frontier that is polite and prioritised, fast downloading, de-duplication of URLs and content, and staying robust against traps and failures.",
  level: "intermediate",
  prerequisites: ["queues"],
  objectives: [
    "Clarify what a crawler is for and estimate its download rate and storage",
    "Walk through the crawl loop from seed URLs to new links, and explain why it's breadth-first",
    "Design a URL frontier that respects politeness and priority",
    "Avoid duplicate URLs and content, handle robots.txt and traps, and keep the crawler fast and robust",
  ],
  glossary: ["url-frontier", "robots-txt", "spider-trap", "bloom-filter", "dns", "cache", "throughput", "back-of-the-envelope"],
  interviewProblemId: "web-crawler",
  units: [
    {
      id: "requirements-scale",
      title: "Requirements, scale and the crawl loop",
      estimatedMinutes: 8,
      takeaways: [
        "Ask what the crawler is for (search indexing, archiving, monitoring), because it changes scope, freshness and storage.",
        "A billion pages a month is roughly 400 downloads per second on average and tens of petabytes over five years.",
        "The crawl is a breadth-first loop: download, parse, extract links, filter, de-duplicate, and add new URLs back to the frontier.",
      ],
      interviewRelevance:
        "Interviewers expect you to scope the crawler, produce quick estimates, and draw the full loop before going deep on any one component.",
      activities: [
        {
          id: "crawler-storage",
          type: "estimate",
          prompt: "How much storage do you need to keep five years of downloaded pages?",
          answer: 30,
          unit: "petabytes",
          tolerance: 0.25,
          assumptions: [
            "1 billion pages are downloaded per month.",
            "The average page is 500 KB.",
            "Pages are kept for 5 years; ignore compression and replication.",
            "1 PB = 1,000 TB = 1,000,000 GB.",
          ],
          hints: [
            "Work out storage per month first, then multiply by the number of months.",
            "1 billion × 500 KB = 500 TB per month. Five years is 60 months.",
          ],
          solution:
            "Per month: 1,000,000,000 × 500 KB = 500,000,000,000 KB = 500 TB. Over 5 years: 500 TB × 60 = 30,000 TB = 30 PB. Replication (often 3 copies) would triple this; compression would shrink it.",
        },
        {
          id: "crawl-loop-order",
          type: "order-steps",
          prompt: "Put one turn of the crawl loop in order.",
          hints: [
            "You can't parse a page until you've downloaded it, and you can't download it until you know the server's IP address.",
            "New links are checked before they're added back to the frontier.",
          ],
          solution:
            "Take a URL from the frontier, resolve its host name with DNS, download the page, parse it and check whether the content is a duplicate, extract its links, filter them and drop URLs already seen, then add the new ones to the frontier.",
          steps: [
            "Take the next URL from the URL frontier",
            "Resolve the host name to an IP address using DNS",
            "Download the HTML page",
            "Parse the page and check whether its content has been seen before",
            "Extract the links from the page",
            "Filter the links and drop URLs that have already been seen",
            "Add the remaining new URLs to the frontier",
          ],
        },
        {
          id: "bfs-vs-dfs",
          type: "mcq",
          prompt: "Why do crawlers explore the web breadth-first rather than depth-first?",
          hints: [
            "Think about how deep some websites go, and how many links a page has.",
            "Which approach could get stuck inside one site for a very long time?",
          ],
          solution:
            "The web is a graph that can be extremely deep. Depth-first search follows one path as far as it goes, which can mean diving into a single huge (or endless) site for ages. Breadth-first visits pages closer to the seeds first, which spreads effort across many sites and tends to find important pages early. Plain BFS still needs politeness and priority on top, which the frontier adds.",
          options: [
            {
              id: "memory",
              text: "Breadth-first uses less memory than depth-first.",
              correct: false,
              explanation: "Usually the reverse: BFS keeps a large queue of pending URLs. That's why the frontier mostly lives on disk.",
            },
            {
              id: "depth",
              text: "Depth-first can dive into one very deep or endless site; breadth-first spreads across sites and finds pages near the seeds first.",
              correct: true,
              explanation: "Right. That's the core reason, though BFS alone still needs politeness and priority.",
            },
            {
              id: "order",
              text: "Breadth-first downloads pages in alphabetical order, which makes de-duplication easier.",
              correct: false,
              explanation: "BFS orders by distance from the seeds, not alphabetically, and de-duplication doesn't depend on order.",
            },
          ],
        },
      ],
    },
    {
      id: "frontier-politeness",
      title: "The URL frontier: politeness and priority",
      estimatedMinutes: 9,
      takeaways: [
        "A single FIFO queue makes a crawler hammer one site, because most links on a page point to the same host.",
        "Politeness: one queue per host, one worker per queue, a delay between requests to the same host, and obey robots.txt.",
        "Priority: front queues ordered by importance feed back queues organised by host; important pages are also re-crawled more often.",
      ],
      interviewRelevance:
        "The URL frontier is the most common deep dive for this question. Explaining politeness and priority together, and why a plain queue fails, is what interviewers listen for.",
      activities: [
        {
          id: "fifo-flaw",
          type: "spot-the-flaw",
          prompt: "What's wrong with this frontier?",
          scenario:
            "The frontier is a single first-in, first-out queue shared by 500 download workers. The crawler starts on a large news site whose homepage links to 2,000 other pages on the same site; all 2,000 go on the queue together.",
          hints: [
            "Where do most links on a page point?",
            "What do 500 workers do when the next 2,000 URLs in the queue are all on one host?",
          ],
          solution:
            "Most links on a page point to the same site, so the queue fills with long runs of one host. Hundreds of workers then hit that single site at once, which is effectively a denial-of-service attack on it and likely gets the crawler blocked. Split the frontier into per-host queues, give each queue a single worker, and wait between requests to the same host.",
          options: [
            {
              id: "slow",
              text: "A FIFO queue is too slow to hand out 500 URLs at a time.",
              correct: false,
              explanation: "Queue speed isn't the issue. What it hands out is.",
            },
            {
              id: "impolite",
              text: "Hundreds of workers will hit the same website at once, overloading it.",
              correct: true,
              explanation: "Yes. Long runs of same-host URLs plus many workers make the crawler impolite and likely to be blocked.",
            },
            {
              id: "dupes",
              text: "The queue will contain duplicate URLs.",
              correct: false,
              explanation: "Duplicates are handled by the URL seen check before URLs enter the frontier. The bigger problem here is politeness.",
            },
          ],
        },
        {
          id: "one-host-predict",
          type: "predict-reveal",
          prompt:
            "To be polite, the crawler waits 1 second between requests to the same host. One site has 100,000 pages. Roughly how long does it take to crawl that site?",
          hints: [
            "Only one request at a time goes to that host.",
            "100,000 requests × 1 second each, then convert to hours.",
          ],
          solution:
            "100,000 × 1 s = 100,000 s. Divided by 3,600 s per hour ≈ 28 hours. Politeness makes single sites slow, so the crawler gets its throughput by working on thousands of different hosts in parallel, not by crawling any one host faster.",
          options: [
            { id: "minutes", text: "A few minutes", correct: false, explanation: "That would need many requests per second to one host, which politeness forbids." },
            { id: "day", text: "A bit over a day", correct: true, explanation: "Right: 100,000 seconds is about 28 hours." },
            { id: "month", text: "About a month", correct: false, explanation: "Too long: 100,000 seconds is just over one day." },
          ],
          reveal:
            "About 28 hours (100,000 seconds). A crawler reaching 400 pages per second does it by crawling thousands of hosts at the same time, each one slowly.",
        },
        {
          id: "frontier-match",
          type: "match",
          prompt: "Match each part of the URL frontier to its job.",
          hints: [
            "Some parts decide importance; others keep requests to one host spaced out.",
            "The mapping table connects hosts to queues.",
          ],
          solution:
            "The prioritiser scores URLs, front queues hold URLs by priority, the back queue router moves URLs into per-host back queues using a mapping table, and each worker drains one back queue with a delay between downloads.",
          pairs: [
            { left: "Prioritiser", right: "Scores each URL by importance, e.g. page rank, traffic or update frequency" },
            { left: "Front queues", right: "Hold URLs grouped by priority; higher-priority queues are picked more often" },
            { left: "Mapping table", right: "Records which back queue each host is assigned to" },
            { left: "Back queues", right: "One per host, so a host's URLs are downloaded one at a time" },
            { left: "Worker thread", right: "Takes from one back queue and waits between downloads" },
          ],
        },
      ],
    },
    {
      id: "dedup-robustness",
      title: "Downloading, de-duplication and robustness",
      estimatedMinutes: 9,
      takeaways: [
        "Speed up downloading with many workers, a DNS cache, crawl servers near the sites they crawl, and short timeouts.",
        "Detect duplicate content by hashing pages; detect seen URLs with a hash set or a Bloom filter, which may rarely say 'seen' wrongly but never misses a seen URL.",
        "Guard against spider traps and junk with URL length, depth and per-site limits, and survive failures by saving crawl state and spreading load with consistent hashing.",
      ],
      interviewRelevance:
        "Bloom filters, content hashing and spider traps are classic follow-up questions. Knowing what a Bloom filter guarantees, and what it doesn't, separates strong answers from vague ones.",
      activities: [
        {
          id: "bloom-mcq",
          type: "mcq",
          prompt:
            "The 'URL seen' check uses a Bloom filter. It reports that a URL the crawler has never visited has been seen. What's the effect?",
          hints: [
            "A Bloom filter can make one kind of mistake but not the other.",
            "If it says 'seen', the crawler skips the URL. Is that harmful or just a small loss?",
          ],
          solution:
            "That's a false positive, which Bloom filters allow at a small, tunable rate. The crawler skips one page it hasn't visited, which is a minor loss. A Bloom filter never gives false negatives: if a URL really was seen, it always says so, so the crawler never re-downloads pages because of it. Trading a few missed pages for a huge memory saving is usually worth it.",
          options: [
            {
              id: "skip",
              text: "The crawler skips that page. It's a small, acceptable loss in exchange for much less memory.",
              correct: true,
              explanation: "Yes. False positives cost a few unvisited pages; a lower error rate needs more memory.",
            },
            {
              id: "redownload",
              text: "The crawler downloads the page twice.",
              correct: false,
              explanation: "Re-downloading would come from a false negative, which Bloom filters never produce.",
            },
            {
              id: "corrupt",
              text: "The filter is now corrupted and must be rebuilt.",
              correct: false,
              explanation: "False positives are normal Bloom filter behaviour, not corruption.",
            },
          ],
        },
        {
          id: "downloader-speed",
          type: "multi-select",
          prompt: "Which of these make the HTML downloader faster? Select all that apply.",
          hints: [
            "Look for waiting that can be avoided or overlapped.",
            "One option would make the crawler impolite rather than faster overall.",
          ],
          solution:
            "Many parallel workers overlap network waits; caching DNS results avoids a slow lookup for every URL; placing crawl servers near the sites they crawl cuts round-trip time; short timeouts stop slow servers from tying up workers. Sending many parallel requests to one host breaks politeness and can get the crawler blocked.",
          options: [
            { id: "parallel", text: "Run many download workers across many servers", correct: true, explanation: "Downloading is mostly waiting on the network, so parallelism multiplies throughput." },
            { id: "dns", text: "Cache DNS lookups instead of resolving every URL", correct: true, explanation: "DNS lookups can take tens to hundreds of milliseconds and many URLs share a host." },
            { id: "locality", text: "Place crawl servers in regions close to the sites they crawl", correct: true, explanation: "Shorter network distance means faster downloads." },
            { id: "timeout", text: "Use a short timeout for unresponsive servers", correct: true, explanation: "Slow or dead servers would otherwise tie up workers." },
            { id: "hammer", text: "Send 50 parallel requests to each host", correct: false, explanation: "That's impolite and gets the crawler rate-limited or blocked." },
          ],
        },
        {
          id: "trap-short",
          type: "short-answer",
          prompt:
            "Your crawler has spent a day downloading pages like example.com/calendar?month=2391-04 from a single site. What's happening, and how would you detect and prevent it?",
          hints: [
            "The site generates a new page for every month, forever.",
            "Think about simple limits per URL and per site, and about noticing unusual patterns.",
          ],
          solution:
            "It's a spider trap: a site that generates endless distinct URLs, here a calendar with a 'next month' link that never ends. Each URL is new, so the URL seen check doesn't help. Defences include a maximum URL length and path depth, a cap on pages per host per crawl, detecting repetitive URL patterns, and a list of known trap sites (often added after manual review).",
          rubric: [
            "Identifies a spider trap generating endless unique URLs",
            "Explains why de-duplication doesn't catch it (every URL is different)",
            "Proposes at least two limits, e.g. URL length, depth, or pages per host",
            "Mentions detecting patterns or maintaining a blocklist of trap sites",
          ],
          modelAnswer:
            "This is a spider trap. The calendar page links to the next month, which links to the next, forever, so the crawler sees an endless stream of URLs it hasn't seen before and the URL seen filter never stops it. I'd cap the number of pages crawled per host in each crawl cycle, so one site can't use more than its share. I'd also set a maximum URL length and depth, and flag hosts where URLs differ only by an ever-increasing parameter. Flagged hosts can go on a blocklist or be crawled with tighter limits. Because no rule catches every trap, I'd also monitor pages per host and alert on outliers.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why can't the URL frontier be a single FIFO queue?",
        answer:
          "Most links on a page point to the same host, so many workers would hit one site at once. Per-host back queues with one worker each and a delay between requests keep the crawler polite.",
      },
      {
        question: "What does a Bloom filter guarantee in the 'URL seen' check?",
        answer:
          "No false negatives: a URL that was seen is always reported as seen. It can give occasional false positives, so a few unvisited URLs are skipped, in exchange for using far less memory than a full set.",
      },
      {
        question: "How does a crawler detect duplicate content?",
        answer:
          "It computes a hash (checksum) of each page's content and checks whether that hash has been seen before. Exact hashes catch identical pages; near-duplicates need techniques such as SimHash.",
      },
    ],
    summary:
      "A crawler runs a breadth-first loop: take a URL from the frontier, resolve DNS, download, parse, drop duplicate content, extract links, drop seen URLs, and add new ones back. The frontier balances priority (front queues) with politeness (one back queue per host, one worker each, delays, robots.txt). Speed comes from parallel workers, DNS caching, locality and timeouts; correctness from content hashes and a Bloom filter for seen URLs; robustness from trap limits, saved state and consistent hashing across servers.",
    commonMistakes: [
      "Using one shared FIFO queue and overloading individual websites.",
      "Forgetting robots.txt and per-host delays.",
      "Assuming a Bloom filter can produce false negatives, or ignoring its false positives.",
      "Not discussing spider traps or how to re-crawl pages that change.",
    ],
    applicationQuestion: {
      question: "News pages change every few minutes while most personal blogs change a few times a year. How should the crawler decide how often to re-crawl each page?",
      answer:
        "Track how often each page has changed (by comparing content hashes between visits) and how important it is, and use that to set its re-crawl interval and priority. Frequently changing, important pages like news homepages are re-crawled often; rarely changing pages are visited less often, saving bandwidth for new content.",
    },
    visual: "crawl-loop",
  },
  sources: [{ title: "system-design-notes: Web Crawler", url: SOURCE }],
  status: "draft",
};
