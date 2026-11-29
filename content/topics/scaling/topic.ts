import type { TopicInput } from "../../schema";

export const scaling: TopicInput = {
  id: "scaling",
  title: "Vertical vs horizontal scaling",
  stage: 1,
  summary:
    "Grow a system by buying bigger machines or adding more of them, then scale the data tier with replicas, caching and sharding, following the usual journey from one server to many.",
  level: "beginner",
  prerequisites: ["load-balancing"],
  objectives: [
    "Compare vertical and horizontal scaling on cost, limits and failure behaviour",
    "Size a server pool with spare capacity for a failure (N+1)",
    "Explain read replicas, replication lag and how to give users read-your-writes consistency",
    "Describe the typical journey from one server to a multi-tier, multi-data-centre system",
  ],
  glossary: [
    "scalability",
    "vertical-scaling",
    "horizontal-scaling",
    "single-point-of-failure",
    "replication",
    "read-replica",
    "replication-lag",
    "read-your-writes",
    "sharding",
    "cdn",
  ],
  units: [
    {
      id: "bigger-or-more",
      title: "Bigger machines or more machines?",
      estimatedMinutes: 8,
      takeaways: [
        "Vertical scaling is simple but hits a hardware ceiling, costs more per unit at the top end, and leaves one machine as a single point of failure.",
        "Horizontal scaling grows roughly linearly in cost and degrades gracefully: losing one of N servers loses about 1/N of capacity.",
        "Plan for failure with spare capacity (N+1), and treat vertical scaling as a sensible first step, not a dead end.",
      ],
      interviewRelevance:
        "Interviewers expect you to say how each tier scales and what happens when a machine fails. 'Add more servers behind a load balancer, with one spare' is a better answer than 'use a bigger server' once traffic grows.",
      activities: [
        {
          id: "scaling-sim",
          type: "simulation",
          simulation: "scaling",
          params: { traffic: 3500, servers: 4 },
          prompt:
            "Keep traffic at 3,500 req/s. Compare vertical at 4× with horizontal at 4 servers, then press 'Fail a server' in each mode. Which statement matches what you see?",
          hints: [
            "Both setups have 4,000 req/s of capacity when healthy. Check the relative cost of each.",
            "In vertical mode there's only one machine. In horizontal mode, a failure removes one server's 1,000 req/s.",
          ],
          solution:
            "Healthy, both serve all 3,500 req/s, but vertical 4× costs 5.5 against 4 for four standard servers. After a failure, vertical capacity drops to 0, so all 3,500 req/s are dropped. Horizontal falls to 3 × 1,000 = 3,000 req/s, serving 3,000 and dropping 500 (about 14%). Horizontal is cheaper here and degrades instead of failing completely; a fifth server would absorb the failure entirely.",
          question: {
            options: [
              {
                id: "same",
                text: "Both lose the same amount, because both lose 1,000 req/s of capacity.",
                correct: false,
                explanation: "Vertical has only one machine, so failing it removes all 4,000 req/s, not 1,000.",
              },
              {
                id: "vertical-better",
                text: "Vertical is cheaper and survives the failure better.",
                correct: false,
                explanation: "Vertical 4× costs 5.5 versus 4 for horizontal, and its failure is a total outage.",
              },
              {
                id: "horizontal-degrades",
                text: "Vertical drops all 3,500 req/s; horizontal still serves 3,000 and drops 500, at lower cost.",
                correct: true,
                explanation: "Right: one failed server out of four removes a quarter of capacity, while the single big server takes everything down with it.",
              },
            ],
          },
        },
        {
          id: "n-plus-one",
          type: "estimate",
          prompt:
            "Peak traffic is 6,500 requests per second. Each standard server handles 1,000 req/s. How many servers should you run so that peak traffic is still fully served after any one server fails?",
          answer: 8,
          unit: "servers",
          tolerance: 0.1,
          assumptions: [
            "Each server handles exactly 1,000 req/s.",
            "The load balancer spreads traffic evenly across healthy servers.",
            "You only need to survive one server failure at a time.",
          ],
          hints: [
            "First work out how many servers peak traffic needs, rounding up: you can't run part of a server.",
            "Then add spare capacity for one failure.",
          ],
          solution:
            "6,500 ÷ 1,000 = 6.5, which rounds up to 7 servers to serve the peak. Add one spare so a failure still leaves 7: 7 + 1 = 8 servers. With 7, a failure leaves 6,000 req/s of capacity and 500 req/s would be dropped at peak.",
        },
        {
          id: "vertical-reasons",
          type: "multi-select",
          prompt: "Which of these are good reasons to scale vertically first? Select all that apply.",
          hints: [
            "Vertical scaling's strengths are simplicity and not needing architecture changes.",
            "Its weaknesses are the ceiling and having a single machine.",
          ],
          solution:
            "Vertical scaling makes sense when you're well below the biggest machine available, when the software can't run as several copies yet, or when the bottleneck is a database that's hard to split. It doesn't give you fault tolerance (one machine is a single point of failure) and it doesn't remove the hardware ceiling.",
          options: [
            {
              id: "headroom",
              text: "You're using a small machine and much bigger ones are available.",
              correct: true,
              explanation: "Yes: there's plenty of room to grow before hitting the ceiling, and it's quick.",
            },
            {
              id: "local-state",
              text: "The app keeps sessions in memory and can't run as several copies yet.",
              correct: true,
              explanation: "Yes: a bigger box buys time while you make the app stateless.",
            },
            {
              id: "fault-tolerance",
              text: "You need the system to survive a machine failure.",
              correct: false,
              explanation: "One machine is a single point of failure. Surviving a failure needs more than one machine.",
            },
            {
              id: "database",
              text: "The bottleneck is a single database that's hard to split.",
              correct: true,
              explanation: "Yes: many teams scale the database vertically for a long time before sharding.",
            },
            {
              id: "unlimited",
              text: "You expect traffic to grow 1,000× with no upper limit.",
              correct: false,
              explanation: "Vertical scaling has a hard ceiling. Unbounded growth needs horizontal scaling eventually.",
            },
          ],
        },
      ],
    },
    {
      id: "scaling-the-data-tier",
      title: "Scaling the data tier and the journey to many servers",
      estimatedMinutes: 9,
      takeaways: [
        "Read replicas multiply read capacity, but all writes still go to the primary, and replicas can lag behind.",
        "Replication lag breaks read-your-writes; fix it by reading a user's own recent changes from the primary or a caught-up replica.",
        "Systems usually grow step by step (separate database, load balancer, replicas, cache, CDN, stateless tier, data centres, queues, sharding), each step removing a measured bottleneck.",
      ],
      interviewRelevance:
        "'The database is the bottleneck, now what?' comes up in nearly every interview. Knowing that replicas help reads but not writes, and that lag has visible effects, separates strong answers from box-drawing.",
      activities: [
        {
          id: "stale-profile",
          type: "predict-reveal",
          prompt:
            "Writes go to the primary database and all reads go to replicas. A user changes their display name, and the app immediately reloads their profile page. What might they see?",
          hints: [
            "Where did the write go, and where does the read come from?",
            "Copying a change from primary to replica takes a little time.",
          ],
          solution:
            "The write lands on the primary, but the read goes to a replica that may not have received the change yet. If the reload beats the replication lag, the user sees their old name and thinks the save failed. A moment later the replica catches up and the new name appears.",
          options: [
            {
              id: "new",
              text: "Always the new name, because the write succeeded.",
              correct: false,
              explanation: "The write succeeded on the primary, but the read comes from a replica that may not have it yet.",
            },
            {
              id: "maybe-old",
              text: "Possibly the old name, until the replica catches up.",
              correct: true,
              explanation: "Right: replication lag means a replica can briefly return old data.",
            },
            {
              id: "error",
              text: "An error, because the replica and primary disagree.",
              correct: false,
              explanation: "The replica doesn't know it's behind; it happily returns the old value without any error.",
            },
          ],
          reveal:
            "This is a read-your-writes problem. Typical fixes: read the user's own profile from the primary (at least for a short time after they write), only read from replicas that have caught up past the user's last write, or show the value the client just submitted. Other users briefly seeing the old name is usually acceptable.",
        },
        {
          id: "write-bottleneck",
          type: "mcq",
          prompt:
            "An analytics service records millions of events per minute. The primary database is overloaded with writes; reads are rare. Which change addresses the bottleneck?",
          hints: [
            "Which kind of traffic is the problem: reads or writes?",
            "Read replicas and caches mostly help reads. What splits the writes?",
          ],
          solution:
            "The load is writes, and every write goes to the primary. Replicas would each have to apply all those writes too, and a cache helps reads. Sharding splits the data so each database handles only part of the writes. (Batching writes or putting a queue in front could also help, and a bigger primary buys time.)",
          options: [
            {
              id: "replicas",
              text: "Add five read replicas.",
              correct: false,
              explanation: "Replicas share out reads. Every write still goes to the primary, and each replica must copy every write too.",
            },
            {
              id: "cache",
              text: "Put a cache in front of the database.",
              correct: false,
              explanation: "A cache reduces reads, which are rare here. Writes still hit the database.",
            },
            {
              id: "shard",
              text: "Shard the data so writes are split across several databases.",
              correct: true,
              explanation: "Correct: each shard takes only part of the write load.",
            },
            {
              id: "web",
              text: "Add more web servers.",
              correct: false,
              explanation: "More web servers would send writes to the same overloaded database even faster.",
            },
          ],
        },
        {
          id: "journey-order",
          type: "order-steps",
          prompt: "Put these steps in the typical order a growing system takes them, from one server to many.",
          hints: [
            "The earliest steps separate things that compete for one machine's resources.",
            "Splitting the data itself is the most complex step, so it usually comes last.",
          ],
          solution:
            "One server for everything → move the database to its own server → add a load balancer and several web servers → add read replicas → run in multiple data centres → shard the database. Each step is taken when a measured bottleneck calls for it; real systems sometimes reorder them.",
          steps: [
            "Run the app and database on one server",
            "Move the database to its own server",
            "Add a load balancer and several web servers",
            "Add read replicas to the database",
            "Run in multiple data centres",
            "Shard the database",
          ],
        },
      ],
    },
  ],
  revision: {
    visual: "scaling",
    recallQuestions: [
      {
        question: "What happens to capacity when one server fails, for vertical versus horizontal scaling?",
        answer: "Vertical (one big machine): capacity drops to zero, a total outage. Horizontal (N servers): you lose about 1/N of capacity.",
      },
      {
        question: "Why don't read replicas help a write-heavy workload?",
        answer: "All writes still go to the single primary, and every replica has to apply every write as well.",
      },
      {
        question: "What is replication lag and what user-visible problem does it cause?",
        answer:
          "The delay before a primary's change reaches a replica. A user who writes and then reads from a lagging replica sees old data, breaking read-your-writes.",
      },
    ],
    summary:
      "Vertical scaling is simple but capped, expensive at the top end and a single point of failure; horizontal scaling grows linearly and degrades gracefully, especially with N+1 spare capacity. The data tier scales with read replicas (beware replication lag), caching, and finally sharding for writes.",
    commonMistakes: [
      "Adding web servers when the database is the bottleneck.",
      "Proposing read replicas to fix a write bottleneck.",
      "Forgetting replication lag, so users don't see their own changes.",
    ],
    applicationQuestion: {
      question:
        "A photo app's database is at 90% CPU; 95% of queries are reads of photo metadata. Users sometimes edit captions. What would you add, and what problem must you handle?",
      answer:
        "Add read replicas (and/or a cache) to take the reads off the primary. Handle replication lag: after a user edits a caption, read their own photos from the primary or a caught-up replica so the edit doesn't seem to vanish.",
    },
  },
  sources: [{ title: "system-design-notes: Scaling", url: "https://github.com/liquidslr/system-design-notes/tree/main/01.%20Scaling" }],
  status: "draft",
};
