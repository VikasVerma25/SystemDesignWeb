import type { TopicInput } from "../../schema";

const SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/11.%20News%20Feed%20System";

export const newsFeed: TopicInput = {
  id: "news-feed",
  title: "News feed",
  stage: 3,
  summary:
    "Design a social news feed: publishing posts, building each user's feed with fan-out on write, fan-out on read or a hybrid, and serving it quickly from layered caches.",
  level: "intermediate",
  prerequisites: ["caching", "queues"],
  objectives: [
    "Separate a news feed into feed publishing and feed building, with an API for each",
    "Compare fan-out on write, fan-out on read and the hybrid used for celebrity accounts",
    "Design the caching layers behind feed retrieval and estimate their size",
    "Paginate a constantly changing feed correctly and explain where ranking fits",
  ],
  glossary: ["fan-out-on-write", "fan-out-on-read", "social-graph", "cache", "pagination", "dau", "denormalization", "eviction", "cdn"],
  interviewProblemId: "news-feed",
  units: [
    {
      id: "requirements-and-flows",
      title: "Requirements and the two flows",
      estimatedMinutes: 8,
      takeaways: [
        "A news feed is two problems: publishing a post, and building the feed a user reads.",
        "Two endpoints cover it: create a post, and fetch my feed (a page at a time).",
        "Feeds are read far more often than posts are written, so the design should make reads cheap.",
      ],
      interviewRelevance:
        "Splitting the problem into publishing and building early shows the interviewer you can structure a large design, and gives you a natural order for the rest of the session.",
      activities: [
        {
          id: "flow-match",
          type: "match",
          prompt: "Match each step to the part of the system that performs it.",
          hints: [
            "Publishing happens when someone posts; building happens when the feed is assembled or read.",
            "One component knows who follows whom; another holds the finished list of post IDs per user.",
          ],
          solution:
            "The post service stores the new post in the post database. The fan-out service uses the social graph to find the author's followers and pushes the post ID into their feeds. The feed cache holds each user's list of post IDs. The feed service reads that list and fills in post and author details (hydration) before returning the page.",
          pairs: [
            { left: "Save the new post durably", right: "Post service and post database" },
            { left: "Find the author's followers", right: "Social graph (graph database or table)" },
            { left: "Add the post ID to each follower's feed", right: "Fan-out workers" },
            { left: "Hold each user's ordered list of post IDs", right: "Feed cache" },
            { left: "Turn post IDs into full posts with author names and photos", right: "Feed service (hydration)" },
          ],
        },
        {
          id: "fanout-volume",
          type: "estimate",
          prompt: "Under fan-out on write, how many feed-cache insertions happen per day?",
          answer: 400000000,
          unit: "insertions per day",
          tolerance: 0.25,
          assumptions: [
            "10 million daily active users.",
            "20% of them post once a day; the rest only read.",
            "Each post goes to the author's friends, 200 on average.",
            "One insertion per follower per post.",
          ],
          hints: [
            "First find posts per day, then multiply by the number of feeds each post lands in.",
            "10 million × 20% = 2 million posts. Each one fans out to 200 feeds.",
          ],
          solution:
            "Posts per day: 10,000,000 × 0.2 = 2,000,000. Insertions: 2,000,000 × 200 = 400,000,000 a day, which is 400M ÷ 86,400 ≈ 4,600 per second on average. Each post becomes 200 writes, which is why fan-out runs asynchronously on workers rather than inside the post request.",
        },
      ],
    },
    {
      id: "fan-out-models",
      title: "Fan-out on write, on read, or both",
      estimatedMinutes: 10,
      takeaways: [
        "Fan-out on write precomputes feeds: fast reads, expensive posts for accounts with many followers, wasted work for inactive users.",
        "Fan-out on read computes feeds on demand: cheap posts, slower reads that query many accounts.",
        "The common hybrid pushes posts from ordinary users and pulls posts from celebrities at read time.",
      ],
      interviewRelevance:
        "Push versus pull is the heart of every news feed interview. Interviewers expect you to name the celebrity problem and propose the hybrid without being prompted.",
      activities: [
        {
          id: "celebrity-post",
          type: "predict-reveal",
          prompt:
            "Your system uses pure fan-out on write. A singer with 10 million followers posts a photo. What happens?",
          hints: [
            "How many feed caches does one post have to touch under fan-out on write?",
            "Workers can only insert so many entries per second.",
          ],
          solution:
            "One post becomes 10 million feed-cache insertions. Even at 100,000 insertions per second, that takes 100 seconds of worker time, during which some followers see the post and others don't, and other users' posts queue up behind it. Many of those 10 million followers won't open the app today, so much of the work is wasted. This is the 'hotkey' or celebrity problem, and it's why large systems pull celebrity posts at read time instead.",
          options: [
            { id: "instant", text: "Every follower sees it within milliseconds.", correct: false, explanation: "That would mean 10 million cache writes in milliseconds, far beyond what the fan-out workers can do." },
            { id: "backlog", text: "One post creates 10 million feed writes, delaying it for many followers and slowing fan-out for everyone else.", correct: true, explanation: "Right. A single celebrity post can swamp the fan-out queue." },
            { id: "lost", text: "The post is rejected because it has too many followers.", correct: false, explanation: "Nothing rejects it. The cost shows up as delay and load, not an error." },
          ],
          reveal:
            "The fan-out queue fills with 10 million insertions from one post. At 100,000 per second that's 100 seconds of work, delaying this post for some followers and every other user's posts behind it. Much of the work is wasted on followers who won't log in today. The hybrid model avoids this by not fanning out celebrity posts at all.",
        },
        {
          id: "push-pros",
          type: "multi-select",
          prompt: "Which statements about fan-out on write (the push model) are true? Select all that apply.",
          hints: [
            "Where is the work done: when posting, or when reading?",
            "Think about users who rarely log in.",
          ],
          solution:
            "Push does the work at post time, so reading a feed is a single fast lookup, and new posts are already waiting in followers' feeds. The costs are expensive posts for accounts with many followers, and wasted work for inactive users whose feeds are updated but never read. It doesn't make posting cheaper; that's the pull model's advantage.",
          options: [
            { id: "fast-read", text: "Reading a feed is fast because it's precomputed.", correct: true, explanation: "The feed is already a ready list of post IDs." },
            { id: "cheap-post", text: "Posting is cheap no matter how many followers you have.", correct: false, explanation: "The opposite: the cost of a post grows with the number of followers." },
            { id: "inactive", text: "It wastes work updating feeds of users who rarely log in.", correct: true, explanation: "Every follower's feed is updated, read or not." },
            { id: "celebrity", text: "Accounts with millions of followers make it struggle.", correct: true, explanation: "That's the celebrity problem: one post, millions of writes." },
          ],
        },
        {
          id: "hybrid-choice",
          type: "mcq",
          prompt:
            "Most users have a few hundred friends, but a few thousand accounts have millions of followers. Feed reads must be fast. Which approach fits best?",
          hints: [
            "One model is great for most accounts and terrible for a few.",
            "Could you treat the few differently?",
          ],
          solution:
            "Use the hybrid. Fan out on write for ordinary accounts, so most of each feed is precomputed and reads are fast. For accounts above a follower threshold, skip the fan-out; when a user opens their feed, fetch recent posts from the few celebrities they follow and merge them in. Celebrity posts are read by many people, so they are easy to keep in cache.",
          options: [
            { id: "pull", text: "Pure fan-out on read for everyone.", correct: false, explanation: "Posting is cheap, but every feed read must query hundreds of accounts and merge them, which makes reads slow." },
            { id: "push", text: "Pure fan-out on write for everyone.", correct: false, explanation: "Fast reads for most users, but celebrity posts would cause millions of writes each." },
            { id: "cdn", text: "Put every user's feed on a CDN.", correct: false, explanation: "Feeds are personal and change constantly, so a CDN, which suits shared static content, doesn't help much here." },
            { id: "hybrid", text: "Push for ordinary accounts, pull for celebrity accounts at read time.", correct: true, explanation: "Right. It keeps reads fast for almost everyone and avoids the celebrity write storm." },
          ],
        },
      ],
    },
    {
      id: "retrieval-and-caching",
      title: "Serving the feed: caches, pagination and ranking",
      estimatedMinutes: 9,
      takeaways: [
        "Store only post IDs in the feed cache and keep posts, users and the social graph in their own caches.",
        "Cap each cached feed (for example the newest 500 IDs) and only cache feeds for active users, so memory stays bounded.",
        "Paginate with a cursor (the last post ID seen), not a page offset, because new posts keep arriving at the top.",
      ],
      interviewRelevance:
        "After fan-out, interviewers usually ask how the feed is read: what is cached, how much memory it takes, and how pagination behaves while new posts arrive.",
      activities: [
        {
          id: "feed-cache-size",
          type: "estimate",
          prompt: "How much memory does the feed cache need?",
          answer: 40,
          unit: "GB",
          tolerance: 0.3,
          assumptions: [
            "Only the 10 million daily active users have a cached feed.",
            "Each cached feed holds the newest 500 post IDs.",
            "Each post ID is an 8-byte number; ignore overhead and replication.",
          ],
          hints: [
            "Work out the size of one user's feed, then multiply by the number of users.",
            "500 × 8 bytes = 4,000 bytes per user. Multiply by 10 million and convert to gigabytes (10^9 bytes).",
          ],
          solution:
            "One feed: 500 × 8 = 4,000 bytes. All feeds: 4,000 × 10,000,000 = 4 × 10^10 bytes = 40 GB. Real caches add overhead (often 2 to 3 times) and replicas, so plan for perhaps 100 to 200 GB spread over several cache nodes. Storing full posts instead of IDs would multiply this many times over, because each post would be copied into every follower's feed.",
        },
        {
          id: "offset-flaw",
          type: "spot-the-flaw",
          prompt: "What goes wrong with this pagination?",
          scenario:
            "The feed API takes ?page=N and returns posts 20×(N−1) to 20×N−1 from the user's feed, newest first. A user reads page 1, and while they scroll, 5 new posts arrive at the top of their feed. Then the app requests page 2.",
          hints: [
            "The new posts push everything down the list.",
            "Which posts are now in positions 20 to 39?",
          ],
          solution:
            "Offset pagination counts positions from the top. After 5 new posts arrive, the last 5 posts the user saw on page 1 have moved into positions 20 to 24, so page 2 shows them again. (If posts were deleted instead, some would be skipped.) Use cursor-based pagination: the client sends the ID or timestamp of the last post it saw, and the server returns the next 20 older than that. New arrivals then don't shift the results.",
          options: [
            { id: "slow", text: "Page 2 loads slowly because the offset must be computed.", correct: false, explanation: "Large offsets can be slow in some databases, but that isn't the visible bug here." },
            { id: "dupes", text: "The user sees 5 posts from page 1 again on page 2.", correct: true, explanation: "Right. New posts shifted every position by 5, so the boundary moved." },
            { id: "missing-new", text: "The 5 new posts are never shown to the user.", correct: false, explanation: "They'll appear next time the user refreshes the top of the feed. The problem is repeats on page 2." },
          ],
        },
        {
          id: "cache-node-lost",
          type: "short-answer",
          prompt:
            "One feed-cache node fails and the precomputed feeds it held are lost. What do affected users see, and how should the system recover?",
          hints: [
            "The feed cache is derived data. Where does the original data live?",
            "Can a feed be rebuilt on demand, and what does that cost?",
          ],
          solution:
            "The feed cache only holds derived data: lists of post IDs that can be rebuilt from the post database and the social graph. When a user's feed is missing, the feed service falls back to fan-out on read for that user: fetch recent posts from the people they follow, merge, store the result back in the cache and serve it. Those users see a slower first load but no lost posts. Replicating the cache reduces how often this happens, and rate-limiting rebuilds stops a mass rebuild from overloading the post database.",
          rubric: [
            "Recognises the feed cache is derived and can be rebuilt from the post store and social graph",
            "Describes a fallback such as building the feed on read and repopulating the cache",
            "Mentions the cost (slower loads, extra database load) and a mitigation such as replication or throttled rebuilds",
          ],
          modelAnswer:
            "Users whose feeds lived on that node get a cache miss. Since feeds are just post IDs derived from the posts and the social graph, the feed service rebuilds each one on read by pulling recent posts from the people they follow, then writes it back to the cache. Those users see a slower first load but nothing is lost. I'd replicate the feed cache and throttle rebuilds so the post database isn't overwhelmed.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "What is the difference between fan-out on write and fan-out on read?",
        answer:
          "Fan-out on write copies a post's ID into every follower's feed when it's posted, making reads fast and posts expensive. Fan-out on read builds the feed when the user opens it, making posts cheap and reads slower.",
      },
      {
        question: "How does the hybrid model handle celebrity accounts?",
        answer:
          "Posts from ordinary accounts are fanned out on write. Posts from accounts above a follower threshold are not; they're fetched at read time and merged into the precomputed feed.",
      },
      {
        question: "Why should feeds use cursor-based rather than offset pagination?",
        answer:
          "New posts keep arriving at the top, shifting positions, so offsets repeat or skip posts. A cursor (the last post ID seen) asks for posts older than that point, which stays stable.",
      },
    ],
    summary:
      "A news feed splits into publishing (store the post, then fan it out) and building (read the user's list of post IDs and hydrate them). Fan-out on write gives fast reads but struggles with celebrities; fan-out on read is the reverse, so most large systems combine them. Layered caches (feed IDs, posts, users, social graph) keep reads fast, feeds are capped and paginated with cursors, and ranking can reorder the candidates.",
    commonMistakes: [
      "Choosing pure fan-out on write without addressing accounts with millions of followers.",
      "Storing full post content in every follower's feed instead of post IDs.",
      "Using offset pagination on a feed that changes constantly.",
    ],
    applicationQuestion: {
      question:
        "Product wants the feed ranked by predicted interest instead of newest first. Where does ranking fit in your design?",
      answer:
        "Keep fan-out and the feed cache as a source of candidate post IDs, perhaps a few hundred recent ones. At read time, a ranking service scores those candidates using features such as the user's past engagement with the author and the post's age and popularity, then returns them in score order. Cursors then point into the ranked list for that session rather than relying on time order alone.",
    },
    visual: "fan-out",
  },
  sources: [{ title: "system-design-notes: News Feed System", url: SOURCE }],
  status: "draft",
};
