import type { TopicInput } from "../../schema";

const CH_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/05.%20Consistent%20Hashing";

export const consistentHashing: TopicInput = {
  id: "consistent-hashing",
  title: "Consistent hashing",
  stage: 2,
  summary:
    "Spread keys across servers so that adding or removing a server moves only a small share of them, using a hash ring and virtual nodes.",
  level: "intermediate",
  prerequisites: ["replication-sharding"],
  objectives: [
    "Explain why hash-mod-N remaps most keys when the number of servers changes",
    "Place servers and keys on a hash ring and find which server owns a key",
    "Use virtual nodes to balance load and explain how much data moves when nodes join or leave",
    "Name real systems that use consistent hashing and why",
  ],
  glossary: ["consistent-hashing", "hash-ring", "virtual-node", "sharding", "hot-spot", "cache", "load-balancer"],
  units: [
    {
      id: "rehashing-problem",
      title: "Why modulo hashing breaks",
      estimatedMinutes: 7,
      takeaways: [
        "hash(key) mod N spreads keys evenly, but changing N moves most keys: going from 4 to 5 servers moves about 80% of them.",
        "In a cache cluster, mass remapping means mass cache misses, which can overload the database behind it.",
        "The goal of consistent hashing: when a server joins or leaves, only the keys that must move do move (about 1/N of them).",
      ],
      interviewRelevance:
        "Interviewers often ask 'why not just use hash mod N?' before letting you introduce consistent hashing. Being able to show the remapping problem with numbers is the strongest answer.",
      activities: [
        {
          id: "modulo-predict",
          type: "predict-reveal",
          prompt:
            "Keys are spread over 4 cache servers using hash(key) mod 4. You add a fifth server and switch to hash(key) mod 5. Roughly what share of keys now map to a different server?",
          hints: [
            "A key stays put only if hash mod 4 and hash mod 5 give the same answer.",
            "Try hash values 0 to 19 (the pattern repeats every 20). How many give the same remainder for both?",
          ],
          solution:
            "A key stays only if h mod 4 = h mod 5. Over hash values 0 to 19, that's only true for 0, 1, 2 and 3: 4 out of 20, or 20%. So about 80% of keys move. In general, going from N to N + 1 servers keeps only about 1/(N + 1) of keys in place.",
          options: [
            { id: "20", text: "About 20%: only the new server's share", correct: false, explanation: "That's the ideal (and what consistent hashing achieves), not what modulo does." },
            { id: "50", text: "About 50%", correct: false, explanation: "It's worse than that. Work through hash values 0 to 19 to see." },
            { id: "80", text: "About 80%", correct: true, explanation: "Yes. Only about 1 in 5 keys gets the same remainder for mod 4 and mod 5." },
          ],
          reveal:
            "About 80% of keys move, even though the new server should only need to take about 20% of them. With a cache, that's like emptying most of the cache at once.",
        },
        {
          id: "cache-consequence",
          type: "mcq",
          prompt:
            "A cache cluster uses hash mod N in front of a database. During peak traffic one cache server crashes, and N drops from 10 to 9. What is the most serious effect?",
          hints: [
            "After the change, where does the cluster look for most keys?",
            "A cache miss means a trip to the database.",
          ],
          solution:
            "Changing N from 10 to 9 remaps about 90% of keys (only about 1 in 10 keeps its server). Lookups for those keys go to servers that don't have them, so they miss and fall through to the database all at once. The database can be overwhelmed, turning one cache failure into an outage. Consistent hashing limits the damage to the crashed server's own keys (about 10%).",
          options: [
            {
              id: "lose-10",
              text: "Only the crashed server's 10% of keys miss, which is manageable",
              correct: false,
              explanation: "That would be true with consistent hashing. With mod N, almost every key changes server.",
            },
            {
              id: "stampede",
              text: "Most keys now map to the wrong server, so a flood of misses hits the database",
              correct: true,
              explanation: "Right. Around 90% of keys remap, the cache is effectively cold, and the database takes the load.",
            },
            {
              id: "errors",
              text: "Clients get errors until the server is replaced",
              correct: false,
              explanation: "Clients still get answers (from the database), just much more slowly. The danger is overload.",
            },
          ],
        },
      ],
    },
    {
      id: "hash-ring",
      title: "The hash ring and virtual nodes",
      estimatedMinutes: 9,
      takeaways: [
        "Hash servers and keys onto the same ring; each key belongs to the first server clockwise from it.",
        "With one position per server, adding a server takes keys only from its clockwise neighbour and removing one hands its keys only to that neighbour. Either way only about 1/N of keys move.",
        "Virtual nodes (many ring positions per server) even out the load, spread a failed server's keys across many servers, and let bigger servers take more.",
      ],
      interviewRelevance:
        "Consistent hashing is the standard answer for partitioning in key-value stores, distributed caches and sharded databases. Expect to draw the ring and explain virtual nodes.",
      activities: [
        {
          id: "lookup-steps",
          type: "order-steps",
          prompt: "Put the steps for finding which server owns a key on a hash ring in order.",
          hints: [
            "The ring is set up once; lookups happen per key.",
            "After hashing the key, which direction do you walk?",
          ],
          solution:
            "Set-up: hash each server (or each virtual node) onto the ring. Per lookup: hash the key with the same function, walk clockwise from that point to the first server position, and if that position is a virtual node, map it to its physical server. In code, 'walk clockwise' is a binary search in a sorted list of positions.",
          steps: [
            "Hash each server's virtual nodes onto the ring",
            "Hash the key with the same hash function",
            "Move clockwise from the key's position to the first virtual node",
            "Map that virtual node to its physical server and send the request there",
          ],
        },
        {
          id: "keys-moved",
          type: "estimate",
          prompt:
            "A cluster of 9 servers holds 10 million keys on a hash ring with plenty of virtual nodes. You add a tenth server. About how many keys move?",
          answer: 1000000,
          unit: "keys",
          tolerance: 0.25,
          assumptions: [
            "10 million keys, spread evenly.",
            "Enough virtual nodes that each server ends up with roughly an equal share.",
            "Keys only move to the new server, never between existing servers.",
          ],
          hints: [
            "After the change, what share of all keys should the new server own?",
            "Only keys the new server now owns need to move.",
          ],
          solution:
            "With 10 servers sharing evenly, the new server should own 1/10 of the keys: 10,000,000 ÷ 10 = 1,000,000. Those are the only keys that move; everything else stays where it was. Compare hash mod N, where going from 9 to 10 servers would move about 90% (about 9 million keys).",
        },
        {
          id: "vnode-benefits",
          type: "multi-select",
          prompt: "Which of these are benefits of using many virtual nodes per server? Select all that apply.",
          hints: [
            "Think about how evenly arcs are sized with only a few random points on a circle.",
            "One option claims something hashing can't do on its own: fix a single very popular key.",
          ],
          solution:
            "Many virtual nodes give each server many small arcs, so random gaps average out and load is even. When a server fails, its many arcs are absorbed by many different neighbours instead of one. A more powerful server can be given more virtual nodes. But virtual nodes don't fix a single hot key: that key still maps to one server and needs caching or key splitting.",
          options: [
            { id: "even", text: "Keys spread more evenly across servers", correct: true, explanation: "Many small arcs average out the random gaps between positions." },
            { id: "failure", text: "A failed server's load spreads over many servers, not just one neighbour", correct: true, explanation: "Each of its virtual nodes hands keys to a different neighbour." },
            { id: "weighted", text: "Bigger machines can take a bigger share", correct: true, explanation: "Give them more virtual nodes and they own more of the ring." },
            { id: "hot-key", text: "A single extremely popular key is spread across several servers", correct: false, explanation: "One key still hashes to one position and one server. Hot keys need caching or splitting." },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why is hash(key) mod N a problem when N changes?",
        answer:
          "Almost every key's remainder changes, so most keys move. Going from N to N + 1 servers keeps only about 1/(N + 1) of keys in place, e.g. about 80% move going from 4 to 5.",
      },
      {
        question: "On a hash ring, which server owns a key?",
        answer: "The first server (virtual node) found by moving clockwise from the key's hash position.",
      },
      {
        question: "Name two benefits of virtual nodes.",
        answer:
          "More even load distribution, a failed server's keys spread across many servers, and the ability to give bigger servers more of the ring.",
      },
    ],
    summary:
      "Hash-mod-N spreads keys evenly but remaps most of them when servers are added or removed. Consistent hashing puts servers and keys on a ring and gives each key to the next server clockwise, so a change only moves about 1/N of keys. Virtual nodes give each server many ring positions to balance load and spread failures. It's used in Dynamo-style key-value stores, distributed caches, CDNs and load balancers.",
    commonMistakes: [
      "Saying consistent hashing moves no keys. It moves only the new or departing server's share, roughly 1/N, which is the minimum needed.",
      "Using one ring position per server, which leaves load very uneven.",
      "Assuming consistent hashing fixes hot keys. A single popular key still lands on one server.",
    ],
    applicationQuestion: {
      question:
        "You run 20 cache servers and need to add 5 more during the day without a spike of database traffic. How would you assign keys?",
      answer:
        "Use consistent hashing with many virtual nodes per server. Adding 5 servers to 20 moves only the keys the new servers take over, about 5/25 = 20%, rather than about 80% with mod N. Add servers one at a time to spread the cache warm-up, and watch database load while they fill.",
    },
    visual: "consistent-hashing",
  },
  sources: [{ title: "system-design-notes: Consistent Hashing", url: CH_SOURCE }],
  status: "draft",
};
