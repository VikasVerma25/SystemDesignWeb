import type { TopicInput } from "../../schema";

const SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/16.%20Proximity%20Service";

export const proximityService: TopicInput = {
  id: "proximity-service",
  title: "Proximity service",
  stage: 4,
  summary:
    "Design a 'find restaurants near me' service: a read-heavy search split from business updates, geospatial indexing with grids, geohashes, quadtrees or S2, and scaling with replicas and caches.",
  level: "advanced",
  prerequisites: ["databases", "caching"],
  objectives: [
    "Scope a proximity service and estimate its search traffic",
    "Explain why a plain latitude/longitude index struggles and how geohash solves it, including its boundary issues",
    "Compare geohash, quadtree and S2 and say when each fits",
    "Scale the design with read replicas, sharding and caching by geohash",
  ],
  glossary: ["geospatial-index", "geohash", "quadtree", "index", "read-replica", "cache", "sharding", "qps"],
  units: [
    {
      id: "scope-and-design",
      title: "Requirements and high-level design",
      estimatedMinutes: 8,
      takeaways: [
        "Users search for businesses within a radius; business owners add and edit businesses, and changes can appear the next day.",
        "The workload is very read-heavy, so split a stateless location-based search service from a business service that handles writes.",
        "A primary database with read replicas fits: writes are rare, reads are many, and slight replica lag is acceptable.",
      ],
      interviewRelevance:
        "Proximity search (Yelp, 'restaurants near me') is a common question and the base for Nearby Friends, Uber and Google Maps. Interviewers look for a clean read/write split before the indexing deep dive.",
      activities: [
        {
          id: "search-qps",
          type: "estimate",
          prompt: "Estimate the average number of search requests per second.",
          answer: 5800,
          unit: "searches per second",
          tolerance: 0.2,
          assumptions: [
            "100 million daily active users.",
            "Each user makes 5 searches a day.",
            "Searches are spread evenly across the 86,400 seconds in a day (round to about 100,000 if you like).",
          ],
          hints: [
            "Total searches per day first.",
            "100,000,000 × 5 = 500,000,000 searches a day. Divide by 86,400.",
          ],
          solution:
            "500,000,000 ÷ 86,400 ≈ 5,787, so about 5,800 searches per second on average. Peaks around meal times could be several times higher.",
        },
        {
          id: "split-services",
          type: "mcq",
          prompt: "Why split the design into a location-based search service and a separate business service?",
          hints: [
            "Compare how often each kind of request happens and what it does to data.",
            "One side is read-only and very high volume; the other writes and is low volume.",
          ],
          solution:
            "Searches are very frequent and read-only; business edits are rare and change data. Splitting them lets the search service stay stateless and scale out freely, using replicas and caches, while the business service handles the small volume of writes with validation and consistency checks. Each can be scaled and deployed independently.",
          options: [
            {
              id: "security",
              text: "Because search requests must never touch the database.",
              correct: false,
              explanation: "Searches do read the database (or its replicas and caches). The split is about traffic patterns, not avoiding the database.",
            },
            {
              id: "patterns",
              text: "Because they have very different traffic patterns: huge read-only search traffic versus rare writes.",
              correct: true,
              explanation: "Right. Different patterns deserve different scaling strategies.",
            },
            {
              id: "languages",
              text: "Because search must be written in a faster programming language.",
              correct: false,
              explanation: "Language choice isn't the reason. The win comes from scaling reads and writes separately.",
            },
          ],
        },
      ],
    },
    {
      id: "geohash",
      title: "Indexing locations: grids and geohash",
      estimatedMinutes: 10,
      takeaways: [
        "A normal index on latitude or longitude only narrows one dimension, so finding points in a circle is slow.",
        "Geohash turns a 2D location into a 1D string; longer codes mean smaller cells, and shared prefixes usually mean nearby.",
        "Close points can have different geohashes across a cell boundary, so always search the target cell plus its 8 neighbours.",
      ],
      interviewRelevance:
        "Geohash is the indexing method interviewers most often expect you to explain well, including picking a precision and handling boundaries.",
      activities: [
        {
          id: "naive-flaw",
          type: "spot-the-flaw",
          prompt: "What's the problem with this approach?",
          scenario:
            "The business table has one index on latitude and another on longitude. To find places within 1 km, the query selects rows whose latitude is within range AND whose longitude is within range, then filters by exact distance.",
          hints: [
            "Each index narrows only one direction. How many rows match the latitude range on its own?",
            "Picture a thin horizontal band around the whole planet and a thin vertical band. Their overlap is tiny, but each band is huge.",
          ],
          solution:
            "Each index returns a band stretching around the globe: every business at that latitude, or every business at that longitude. The database must fetch both huge sets and intersect them, which is slow at millions of rows. A geospatial index maps 2D locations so that one lookup finds a small area.",
          options: [
            {
              id: "bands",
              text: "Each index matches a huge band around the globe, so the database intersects two enormous result sets.",
              correct: true,
              explanation: "Yes. One-dimensional indexes can't efficiently answer a two-dimensional question.",
            },
            {
              id: "wrong-math",
              text: "The exact-distance filter gives wrong answers near the poles.",
              correct: false,
              explanation: "A proper distance formula works fine near the poles. Speed is the problem, not correctness.",
            },
            {
              id: "too-many-indexes",
              text: "Two indexes take too much disk space.",
              correct: false,
              explanation: "Index size isn't the main issue. Even with plenty of disk, the query is slow.",
            },
          ],
        },
        {
          id: "precision-mcq",
          type: "mcq",
          prompt:
            "A user searches within a 1 km radius. Geohash cells are about 4.9 km × 4.9 km at length 5 and about 1.2 km × 0.6 km at length 6. Which precision would you search with, together with the neighbouring cells?",
          hints: [
            "The cell plus its 8 neighbours should cover the whole circle around the user.",
            "A 1 km radius circle is 2 km across. Would 1.2 km × 0.6 km cells and their neighbours always cover it?",
          ],
          solution:
            "Length 5. A 3 × 3 block of 4.9 km cells easily covers a 2 km-wide circle wherever the user stands. A 3 × 3 block of length-6 cells is only about 3.6 km × 1.8 km, so in the 0.6 km direction it may not reach 1 km from the user on both sides. Choose the longest code whose cell plus neighbours still covers the radius, then filter results by exact distance.",
          options: [
            {
              id: "len4",
              text: "Length 4 (about 39 km × 19.5 km)",
              correct: false,
              explanation: "It covers the circle but fetches a huge area, wasting work on far-away businesses.",
            },
            {
              id: "len5",
              text: "Length 5 (about 4.9 km × 4.9 km)",
              correct: true,
              explanation: "Right: the cell plus its neighbours comfortably covers a 1 km radius without fetching far too much.",
            },
            {
              id: "len6",
              text: "Length 6 (about 1.2 km × 0.6 km)",
              correct: false,
              explanation: "The 3 × 3 block is only about 1.8 km tall, so it can miss places up to 1 km away in that direction.",
            },
          ],
        },
        {
          id: "boundary-predict",
          type: "predict-reveal",
          prompt:
            "Two cafés sit 50 metres apart, on opposite sides of a geohash cell boundary. You search only the user's own cell. What happens?",
          hints: [
            "Being close on the map doesn't guarantee sharing a cell.",
            "Which café is in the user's cell, and which is in the next one?",
          ],
          solution:
            "Only the café inside the user's cell is returned; the other, just 50 m away, is missed. Geohash guarantees that a long shared prefix means nearby, but not the reverse. Searching the 8 neighbouring cells as well fixes this.",
          options: [
            { id: "both", text: "Both cafés are returned because they're only 50 m apart.", correct: false, explanation: "The search only looks at one cell, and the second café is in another." },
            { id: "one", text: "Only the café in the user's cell is returned; the other is missed.", correct: true, explanation: "Yes: the boundary hides it unless neighbours are searched." },
            { id: "none", text: "Neither is returned, because cells don't include their edges.", correct: false, explanation: "Every point belongs to exactly one cell, so the café inside the user's cell is found." },
          ],
          reveal:
            "The café across the boundary is missed. Geohash cells near each other can even have completely different prefixes, for example either side of the equator or the prime meridian. The standard fix is to compute the 8 neighbouring geohashes (a cheap calculation) and query all 9 cells, then filter by exact distance.",
        },
      ],
    },
    {
      id: "quadtree-and-scaling",
      title: "Quadtree, S2 and scaling the service",
      estimatedMinutes: 9,
      takeaways: [
        "A quadtree adapts to density (small cells in cities, big cells in deserts) and lives in memory, but takes time to build and is harder to update.",
        "Google S2 maps the sphere onto a 1D curve and can cover any shape with cells; it's powerful but complex to explain.",
        "The geospatial index is small enough to replicate rather than shard; the business table can be sharded by business id; cache results by geohash.",
      ],
      interviewRelevance:
        "Interviewers want to hear a comparison and a justified choice, not just one technique. Scaling and caching show you can take the design from correct to production-ready.",
      activities: [
        {
          id: "index-match",
          type: "match",
          prompt: "Match each indexing approach to its defining property.",
          hints: [
            "One splits the world into equal squares; one splits only where points are dense.",
            "One is a string you can store in an ordinary database column and query by prefix.",
          ],
          solution:
            "Evenly divided grid: fixed equal cells, so busy cities overload some cells. Geohash: a string code per cell, searched by prefix in a normal database. Quadtree: an in-memory tree that splits busy cells into four. S2: maps the sphere onto a curve and covers arbitrary regions with cells.",
          pairs: [
            { left: "Evenly divided grid", right: "Equal-sized cells; dense cities make some cells far too full" },
            { left: "Geohash", right: "A string code per cell, queried by prefix in an ordinary database" },
            { left: "Quadtree", right: "An in-memory tree that keeps splitting cells with too many places" },
            { left: "Google S2", right: "Maps the sphere onto a 1D curve and covers any shape with cells" },
          ],
        },
        {
          id: "scaling-multi",
          type: "multi-select",
          prompt: "Which are sensible ways to scale the proximity service? Select all that apply.",
          hints: [
            "Think about the size of the geospatial index and how often it changes.",
            "Remember the requirement that business changes only need to appear by the next day. Which option pays a cost to beat that for no benefit?",
          ],
          solution:
            "The geospatial index is only a few gigabytes, so read replicas scale it better than sharding (which would complicate queries). The business table is larger and is looked up by id, so it shards cleanly by business id. Caching search results keyed by geohash works because many users search the same cells. Making every replica synchronous adds write latency for no benefit, because the requirements accept that changes show up later.",
          options: [
            { id: "replicas", text: "Serve the geospatial index from several read replicas", correct: true, explanation: "It fits on one server, so copying it scales reads simply." },
            { id: "shard-biz", text: "Shard the business details table by business id", correct: true, explanation: "Lookups are by id, so each one goes to a single shard." },
            { id: "cache-geo", text: "Cache lists of business ids keyed by geohash", correct: true, explanation: "Popular cells are searched constantly, so the cache absorbs most reads." },
            {
              id: "sync",
              text: "Make every replica synchronous so updates appear instantly everywhere",
              correct: false,
              explanation: "Next-day visibility is acceptable, so synchronous replication only slows writes and hurts availability.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why does a geohash search look at 9 cells instead of 1?",
        answer:
          "Nearby points can sit just across a cell boundary and have different geohashes. Searching the user's cell plus its 8 neighbours makes sure close places aren't missed.",
      },
      {
        question: "How does a quadtree differ from an evenly divided grid?",
        answer:
          "A grid uses equal cells everywhere, so dense cities overload some cells. A quadtree keeps splitting any cell with too many places into four, so cell size adapts to density.",
      },
      {
        question: "Why replicate the geospatial index rather than shard it?",
        answer:
          "It's only a few gigabytes, so it fits on one server. Replicas scale the heavy read traffic simply, while sharding would complicate every query.",
      },
    ],
    summary:
      "A proximity service finds businesses within a radius. It's read-heavy, so a stateless search service reads from replicas and caches while a business service handles rare writes. Plain latitude/longitude indexes are slow for 2D search; geohash, quadtrees and S2 turn location into something indexable. Geohash is simple and database-friendly but needs neighbour searches; quadtrees adapt to density but live in memory; cache results by geohash.",
    commonMistakes: [
      "Searching only the user's geohash cell and missing places across the boundary.",
      "Assuming close points always share a geohash prefix.",
      "Sharding a small geospatial index instead of replicating it.",
      "Presenting one indexing method as the only option without discussing trade-offs.",
    ],
    applicationQuestion: {
      question:
        "Your service must answer 'the 20 nearest coffee shops', not 'everything within 1 km'. Which index would you lean towards and why?",
      answer:
        "A quadtree is a natural fit: walk down to the user's leaf, then expand to neighbouring nodes until at least 20 shops are found, so dense and sparse areas both work. With geohash you can do something similar by shortening the prefix (widening the area) until you have enough results, which is simpler but less precise.",
    },
  },
  sources: [{ title: "system-design-notes: Proximity Service", url: SOURCE }],
  status: "draft",
};
