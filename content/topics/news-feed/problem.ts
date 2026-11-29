import type { InterviewProblemInput } from "../../schema";

export const problem: InterviewProblemInput = {
  id: "news-feed",
  title: "Design a news feed",
  prompt:
    "Design the news feed for a social network: users publish posts, and each user sees a feed of recent posts from their friends.",
  context:
    "A 45-minute interview. The interviewer hasn't given traffic numbers, friend limits or ordering rules; ask. They're most interested in how feeds are built (push, pull or hybrid) and how you keep reads fast.",
  difficulty: "intermediate",
  relatedTopics: ["news-feed", "caching", "queues", "unique-id-generator", "consistent-hashing", "rate-limiter"],
  clarifyingQuestions: [
    { question: "Is this for mobile, web or both?", answer: "Both." },
    { question: "What are the core features?", answer: "A user can publish a post and see a feed of their friends' posts. Likes and comments are out of scope for now." },
    { question: "How is the feed ordered?", answer: "Reverse chronological (newest first) to start with. Ranking may come up later." },
    { question: "How many friends can a user have, and are there accounts with huge followings?", answer: "Up to 5,000 friends. Some public figures have millions of followers." },
    { question: "How much traffic?", answer: "10 million daily active users." },
    { question: "Can posts contain media?", answer: "Yes, images and videos." },
  ],
  steps: {
    requirements: {
      guidance: "Write functional and non-functional requirements and state what's out of scope.",
      hints: [
        "There are two user actions. What are they?",
        "How quickly must a new post appear in friends' feeds? How fast must the feed load?",
      ],
      reference:
        "Functional: publish a post (text plus optional media); read a feed of friends' posts, newest first, paginated. Non-functional: feed reads fast (a few hundred ms), highly available, scale to 10M DAU and users with up to 5,000 friends plus accounts with millions of followers; a new post may take a few seconds to appear in friends' feeds (eventual consistency is acceptable). Out of scope: likes, comments, ranking (mention as extensions).",
    },
    estimation: {
      guidance: "Estimate feed reads per second, posts per second, fan-out volume and feed cache size. State every assumption.",
      hints: [
        "Assume how many times a day each user opens the feed and what share of users post.",
        "Fan-out volume = posts × average friends. Feed cache = users × IDs per feed × bytes per ID.",
      ],
      reference:
        "Assume each DAU opens the feed 10 times a day: 100M reads/day ≈ 1,160/s, peaks ~3,500/s. Assume 20% post once a day: 2M posts/day ≈ 23/s. With 200 friends on average, fan-out on write = 400M feed insertions/day ≈ 4,600/s. Feed cache: 10M active users × 500 post IDs × 8 bytes = 40 GB (more with overhead and replicas, so several cache nodes). Post text at ~1 KB: 2 GB/day ≈ 730 GB/year; media goes to object storage and a CDN.",
    },
    "api-data-model": {
      guidance: "Define the publish and feed endpoints and the main data stores.",
      hints: [
        "How will the feed endpoint paginate when new posts keep arriving?",
        "Which data do you store once, and which is derived per user?",
      ],
      reference:
        "POST /v1/me/posts {content, mediaIds} with an auth token returns the post ID. GET /v1/me/feed?cursor=<lastPostId>&limit=20 returns posts plus nextCursor (cursor-based, not offset, so new posts don't shift pages). Stores: posts (post_id from a time-ordered unique ID generator, author_id, content, media_urls, created_at), users (user_id, name, avatar_url), social graph (follower_id, followee_id), and a derived feed per user (sorted set of post IDs, newest first, capped at ~500). Media in object storage.",
    },
    "high-level-design": {
      guidance: "Draw the publishing path and the feed-building path. Use the architecture builder, then explain each component.",
      hints: [
        "Publishing: post service, then something that copies the post to followers' feeds. Should the author wait for that?",
        "Reading: where does the list of post IDs come from, and where do the post details come from?",
      ],
      reference:
        "Clients → load balancer → web servers (auth, rate limiting). Publishing: post service writes to the post DB and post cache, then enqueues a fan-out job; fan-out workers read the author's followers from the social graph (cached) and insert the post ID into each follower's feed in the feed cache. Building: feed service reads the user's post IDs from the feed cache, hydrates them from the post cache and user cache (falling back to databases), and returns a page. Media is uploaded to object storage and served via a CDN.",
    },
    "data-flows": {
      guidance: "Walk through publishing a post and loading a feed, step by step, including what happens on a cache miss.",
      hints: [
        "When does the author's request return: before or after fan-out?",
        "What does the feed service do if a user's feed isn't in the cache?",
      ],
      reference:
        "Publish: client POSTs → web server authenticates and rate-limits → post service stores the post and caches it → enqueues a fan-out job → returns to the author. A worker fetches follower IDs (skipping celebrities' fan-out per the hybrid rule and optionally skipping inactive followers) and adds the post ID to each follower's feed sorted set; retries are harmless because re-adding an ID changes nothing. Read: client GETs the feed → feed service reads IDs from the feed cache, merges in recent posts from followed celebrities, takes 20 older than the cursor, hydrates from post and user caches, filters deleted posts and blocked authors, returns posts plus nextCursor. Feed missing from cache: rebuild it on read from the social graph and post store, then cache it.",
    },
    "deep-dive": {
      guidance: "Go deep on how feeds are built: fan-out on write, fan-out on read, and the hybrid.",
      hints: [
        "Compare the cost of a post and the cost of a read in each model.",
        "What happens when an account with 10 million followers posts under pure push?",
      ],
      reference:
        "Fan-out on write (push): post IDs are written into every follower's feed at post time. Reads are one fast lookup and feeds are fresh, but a post costs one write per follower, a celebrity post means millions of writes (backlog and delay), and inactive users' feeds are updated for nothing. Fan-out on read (pull): nothing is written at post time; each read fetches recent posts from every followed account and merges them. Posts are cheap, but reads are slow and repeated on every refresh. Hybrid: push for accounts below a follower threshold (e.g. 10,000), pull for celebrities at read time and merge. Reads stay fast because users follow few celebrities and celebrity posts are hot in cache. Refinements: fan out only to recently active users; filter deletes and unfollows at read time.",
    },
    "bottlenecks-tradeoffs": {
      guidance: "What breaks first, what fails, and which trade-offs did you make?",
      hints: [
        "Think about viral posts, cache node failures and fan-out queue backlogs.",
        "Which caches are derived and can be rebuilt, and which data must never be lost?",
      ],
      reference:
        "Viral post: millions of hydrations of one post; use a replicated hot-post cache. Feed cache node lost: feeds are derived, so rebuild on read (slower first load), replicate the cache, throttle rebuilds. Fan-out backlog: posts appear later but, with a durable queue, nothing is lost; autoscale workers on queue depth. Post DB failure: replicate with automatic failover; shard posts by post ID and the social graph by user ID as data grows. Spread feeds across cache nodes with consistent hashing. Trade-offs: eventual consistency (posts appear after seconds) for fast reads; IDs-only feeds (an extra hydration lookup) for much less memory; hybrid complexity for handling celebrities.",
    },
    summary: {
      guidance: "Summarise the design and say what you'd add with more time.",
      hints: [
        "Restate the two flows, the fan-out choice and the caching layers.",
        "Mention ranking, likes and comments, or multi-region as improvements.",
      ],
      reference:
        "Posts are stored once and fanned out asynchronously as IDs into followers' cached feeds, except for celebrities, whose posts are pulled and merged at read time. The feed service reads a capped list of IDs, hydrates them from content and user caches, and paginates with cursors. It serves ~1,200 feed reads/s on average with ~4,600 fan-out insertions/s and a ~40 GB feed cache. With more time: ranking by predicted interest, likes and comments with counters, and multi-region replication for global users.",
    },
  },
  referenceArchitecture: {
    nodes: [
      { id: "client", kind: "client", label: "Mobile / web app" },
      { id: "cdn", kind: "cdn", label: "CDN (media)" },
      { id: "lb", kind: "load-balancer", label: "Load balancer" },
      { id: "web", kind: "service", label: "Web servers (auth, rate limit)" },
      { id: "post", kind: "service", label: "Post service" },
      { id: "feed", kind: "service", label: "Feed service" },
      { id: "post-db", kind: "database", label: "Post DB" },
      { id: "post-cache", kind: "cache", label: "Post and user cache" },
      { id: "media", kind: "object-storage", label: "Media storage" },
      { id: "fanout-q", kind: "queue", label: "Fan-out queue" },
      { id: "fanout-w", kind: "worker", label: "Fan-out workers" },
      { id: "graph", kind: "database", label: "Social graph" },
      { id: "feed-cache", kind: "cache", label: "Feed cache (post IDs)" },
    ],
    edges: [
      { from: "client", to: "lb", label: "HTTPS" },
      { from: "client", to: "cdn", label: "images, video" },
      { from: "cdn", to: "media", label: "origin" },
      { from: "lb", to: "web", label: "" },
      { from: "web", to: "post", label: "publish" },
      { from: "web", to: "feed", label: "read feed" },
      { from: "post", to: "post-db", label: "write" },
      { from: "post", to: "post-cache", label: "write" },
      { from: "post", to: "fanout-q", label: "fan-out job" },
      { from: "fanout-q", to: "fanout-w", label: "" },
      { from: "fanout-w", to: "graph", label: "followers" },
      { from: "fanout-w", to: "feed-cache", label: "add post ID" },
      { from: "feed", to: "feed-cache", label: "post IDs" },
      { from: "feed", to: "post-cache", label: "hydrate" },
    ],
  },
  alternatives: [
    "Pure fan-out on write: simplest fast-read design when no account has a huge following.",
    "Pure fan-out on read: no write amplification; suits systems where feeds are read rarely or follow counts are small.",
    "Storing feeds in a wide-column database (e.g. Cassandra) instead of only in memory: cheaper per GB and durable, at some read latency cost.",
  ],
  commonMistakes: [
    "Choosing pure fan-out on write and never addressing celebrity accounts.",
    "Copying full post content into every follower's feed instead of post IDs.",
    "Doing fan-out synchronously while the author waits.",
    "Using offset pagination on a constantly changing feed.",
    "Not separating the publishing flow from the feed-building flow.",
  ],
  followUpQuestions: [
    "How would you rank the feed by predicted interest instead of time?",
    "How do you remove a deleted post or an unfollowed author's posts from feeds?",
    "How would you choose the follower threshold for the hybrid model?",
    "How would you add like and comment counts without overloading the database?",
  ],
  status: "draft",
};
