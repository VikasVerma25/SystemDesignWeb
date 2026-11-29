import type { z } from "zod";
import type { DiagramName } from "@/content/schema";
import { type Diagram as DiagramData, type DiagramNode, StepDiagram } from "./step-diagram";

/** A point on a ring, `deg` measured clockwise from 12 o'clock. */
function onRing(deg: number, label: string, shape?: "dot"): DiagramNode {
  const a = (deg * Math.PI) / 180;
  return {
    x: Math.round(360 + 130 * Math.sin(a)),
    y: Math.round(175 - 130 * Math.cos(a)),
    label,
    shape,
    w: 56,
  };
}

const KEYS = ["k1", "k2", "k3", "k4", "k5", "k6", "k7", "k8"];

/** Step-through animations placed in lessons with `<Diagram id="…" />`. */
export const DIAGRAMS = {
  "consistent-hashing": {
    label: "Consistent hashing ring",
    height: 350,
    ring: { cx: 360, cy: 175, r: 130 },
    nodes: {
      s1: onRing(20, "S1"),
      s2: onRing(140, "S2"),
      s3: onRing(260, "S3"),
      s4: onRing(90, "S4"),
      k1: onRing(45, "k1", "dot"),
      k2: onRing(66, "k2", "dot"),
      k3: onRing(118, "k3", "dot"),
      k4: onRing(170, "k4", "dot"),
      k5: onRing(215, "k5", "dot"),
      k6: onRing(295, "k6", "dot"),
      k7: onRing(322, "k7", "dot"),
      k8: onRing(348, "k8", "dot"),
    },
    edges: [],
    steps: [
      {
        title: "Servers on the ring",
        text: "Each server's name is hashed to a position on a circle of hash values.",
        hidden: [...KEYS, "s4"],
      },
      {
        title: "Keys on the same ring",
        text: "Every key is hashed with the same function onto the same circle.",
        hidden: ["s4"],
      },
      {
        title: "Walk clockwise",
        text: "A key belongs to the first server clockwise from it: k8 to S1, k3 to S2, k5 to S3. Each server owns the arc just before it.",
        hidden: ["s4"],
        moves: [
          ["k8", "s1"],
          ["k3", "s2"],
          ["k5", "s3"],
        ],
      },
      {
        title: "Add a server",
        text: "S4 joins between S1 and S2. It takes over the part of S2's arc that lies between S1 and S4.",
        states: { s4: "new" },
        predict: {
          question: "Which keys change servers now that S4 has joined?",
          options: [
            { text: "All of S2's keys: k1, k2 and k3" },
            { text: "Only k1 and k2", correct: true },
            { text: "Most keys, because there are now 4 servers" },
          ],
          why: "Only keys in the arc S4 takes over, between S1 and S4, move. k3 sits after S4 and still walks on to S2, and keys owned by S1 and S3 aren't affected.",
        },
      },
      {
        title: "Only those keys move",
        text: "k1 and k2 used to walk on to S2; now they stop at S4. Every other key stays where it was: 2 of 8 moved.",
        states: { s4: "new" },
        moves: [
          ["k1", "s4"],
          ["k2", "s4"],
        ],
      },
      {
        title: "Why it matters",
        text: "With hash mod N, going from 3 to 4 servers moves about 3 in 4 keys. On the ring, adding a server moves on average about 1/(N + 1) of keys; the exact share depends on where it lands, which virtual nodes even out.",
        states: { s4: "new" },
      },
    ],
  },

  replication: {
    label: "Leader–follower replication and failover",
    height: 320,
    nodes: {
      writer: { x: 90, y: 80, label: "Writer" },
      reader: { x: 90, y: 240, label: "Reader" },
      leader: { x: 340, y: 160, label: "Leader" },
      f1: { x: 600, y: 80, label: "Follower 1" },
      f2: { x: 600, y: 240, label: "Follower 2" },
    },
    edges: [
      ["writer", "leader"],
      ["reader", "f2"],
      ["leader", "f1"],
      ["leader", "f2"],
    ],
    steps: [
      {
        title: "Writes go to the leader",
        text: "Only the leader accepts writes. A client updates a value from v1 to v2.",
        moves: [["writer", "leader"]],
        notes: { leader: "v2", f1: "v1", f2: "v1" },
      },
      {
        title: "Acknowledge early",
        text: "With asynchronous replication, the leader confirms the write as soon as its own copy is saved, before any follower has v2.",
        moves: [["leader", "writer"]],
        notes: { leader: "v2", f1: "v1", f2: "v1" },
      },
      {
        title: "Stream to followers",
        text: "The leader streams its change log. Follower 1 applies v2 quickly; follower 2 lags. Lag is usually milliseconds, but under load it can grow to seconds.",
        predict: {
          question: "A reader now asks follower 2 for the value. What does it get?",
          options: [
            { text: "v1, the old value", correct: true },
            { text: "v2, because the write was acknowledged" },
            { text: "An error until follower 2 catches up" },
          ],
          why: "A follower serves whatever it has applied so far. The acknowledgement only meant the leader had saved v2; follower 2 hasn't applied it yet.",
        },
        moves: [
          ["leader", "f1"],
          ["leader", "f2"],
        ],
        states: { f2: "stale" },
        notes: { leader: "v2", f1: "v2", f2: "v1" },
      },
      {
        title: "Stale read",
        text: "A read sent to follower 2 still returns v1. That's replication lag: the copies converge eventually, but nothing bounds how long that takes.",
        moves: [["f2", "reader"]],
        states: { f2: "stale" },
        notes: { leader: "v2", f1: "v2", f2: "v1" },
      },
      {
        title: "Leader fails",
        text: "The leader crashes. Until a follower is promoted, no writes can be accepted, though followers can keep serving reads.",
        states: { leader: "down" },
        notes: { f1: "v2", f2: "v2" },
      },
      {
        title: "Failover",
        text: "After a timeout, the follower with the most recent data is promoted and clients send writes to it. Any write the old leader acknowledged but never shipped would be lost: the price of asynchronous replication.",
        moves: [["writer", "f1"]],
        states: { leader: "down", f1: "new" },
        notes: { f1: "v2 · new leader", f2: "v2" },
      },
    ],
  },

  sharding: {
    label: "Sharding and hot spots",
    height: 320,
    nodes: {
      router: { x: 120, y: 160, label: "Router" },
      db: { x: 450, y: 160, label: "One database", w: 160 },
      s0: { x: 450, y: 60, label: "Shard 0" },
      s1: { x: 450, y: 160, label: "Shard 1" },
      s2: { x: 450, y: 260, label: "Shard 2" },
    },
    edges: [
      ["router", "db"],
      ["router", "s0"],
      ["router", "s1"],
      ["router", "s2"],
    ],
    steps: [
      {
        title: "One database hits its limit",
        text: "All data and every write land on one machine. Eventually it runs out of disk or write throughput.",
        hidden: ["s0", "s1", "s2"],
        moves: [["router", "db"]],
        states: { db: "hot" },
        levels: { db: 1 },
      },
      {
        title: "Split by key",
        text: "Rows are spread over three shards by the shard key: shard = hash(user_id) mod 3. The router works it out for each request.",
        hidden: ["db"],
      },
      {
        title: "Route each request",
        text: "Each request goes to exactly one shard. With a key that has many values and even traffic, each shard gets about a third of the load.",
        predict: {
          question: "One user's posts suddenly get 100 times their normal traffic. Where does that traffic go?",
          options: [
            { text: "Evenly across all three shards, since keys are hashed" },
            { text: "To whichever shard is least busy" },
            { text: "All to the one shard that owns that user", correct: true },
          ],
          why: "The hash decides which shard owns a key. Every request for that key goes to the same shard, however busy it gets.",
        },
        hidden: ["db"],
        moves: [
          ["router", "s0"],
          ["router", "s1"],
          ["router", "s2"],
        ],
        notes: { s0: "user 42", s1: "user 8", s2: "user 17" },
        levels: { s0: 0.33, s1: 0.33, s2: 0.33 },
      },
      {
        title: "Hot spot",
        text: "One celebrity account gets a flood of traffic. Hashing spreads keys, not the traffic per key, so all of it lands on shard 1.",
        hidden: ["db"],
        moves: [["router", "s1"]],
        states: { s1: "hot" },
        notes: { s1: "celebrity user" },
        levels: { s0: 0.3, s1: 1, s2: 0.3 },
      },
      {
        title: "Fix the hot spot",
        text: "The fix depends on the cause: cache the hot data in front of the shard, or split the hot key with a suffix (post123#1 … #10) so it spreads across shards, and combine the pieces on read.",
        hidden: ["db"],
        moves: [
          ["router", "s0"],
          ["router", "s1"],
          ["router", "s2"],
        ],
        notes: { s0: "post123#1", s1: "post123#2", s2: "post123#3" },
        levels: { s0: 0.45, s1: 0.45, s2: 0.45 },
      },
    ],
  },

  cap: {
    label: "Network partition: consistency or availability",
    height: 230,
    nodes: {
      ca: { x: 90, y: 110, label: "Client A" },
      ra: { x: 270, y: 110, label: "Replica A" },
      rb: { x: 450, y: 110, label: "Replica B" },
      cb: { x: 630, y: 110, label: "Client B" },
    },
    edges: [
      ["ca", "ra"],
      ["ra", "rb"],
      ["rb", "cb"],
    ],
    steps: [
      {
        title: "Replicas in sync",
        text: "Two replicas in different regions copy every change to each other. Both hold v1.",
        moves: [["ra", "rb"]],
        notes: { ra: "v1", rb: "v1" },
      },
      {
        title: "Partition",
        text: "The link between the regions breaks. Both replicas are still running, but they can't reach each other.",
        cut: [["ra", "rb"]],
        notes: { ra: "v1", rb: "v1" },
      },
      {
        title: "A write on one side",
        text: "Client A writes v2 to replica A. The change can't reach replica B.",
        predict: {
          question: "Client B now reads from replica B. What can replica B do?",
          options: [
            { text: "Return v2, the latest value" },
            {
              text: "Refuse, or answer with v1: it has to pick one",
              correct: true,
            },
            { text: "Forward the read to replica A" },
          ],
          why: "Replica B can't reach A, so it can't learn about v2 or forward anything. It either refuses (staying consistent) or answers with what it has (staying available). The next two steps show each choice.",
        },
        cut: [["ra", "rb"]],
        moves: [["ca", "ra"]],
        notes: { ra: "v2", rb: "v1" },
      },
      {
        title: "Choice 1, consistency (CP)",
        text: "Replica B refuses requests it can't confirm are current. Clients on B's side get errors instead of stale data.",
        cut: [["ra", "rb"]],
        moves: [["rb", "cb"]],
        notes: { ra: "v2", rb: "refuses: error" },
      },
      {
        title: "Choice 2, availability (AP)",
        text: "Replica B keeps answering: it serves the old v1 and even accepts its own write, v3. The two sides now disagree.",
        cut: [["ra", "rb"]],
        moves: [["cb", "rb"]],
        states: { rb: "stale" },
        notes: { ra: "v2", rb: "v3" },
      },
      {
        title: "Heal and reconcile",
        text: "When the network returns, the replicas exchange changes and must resolve the conflict, for example last-write-wins (which drops one write) or keeping both for the app to merge. The forced choice only applies during a partition.",
        moves: [
          ["ra", "rb"],
          ["rb", "ra"],
        ],
        notes: { ra: "merged", rb: "merged" },
      },
    ],
  },

  "queue-spike": {
    label: "A queue absorbs a traffic spike",
    height: 300,
    nodes: {
      producers: { x: 100, y: 150, label: "Producers" },
      queue: { x: 360, y: 150, label: "Queue", w: 160 },
      w1: { x: 610, y: 80, label: "Worker 1" },
      w2: { x: 610, y: 220, label: "Worker 2" },
    },
    edges: [
      ["producers", "queue"],
      ["queue", "w1"],
      ["queue", "w2"],
    ],
    steps: [
      {
        title: "Steady traffic",
        text: "Producers publish 100 messages a second. Two workers can handle 75 a second each, so the queue stays nearly empty.",
        moves: [
          ["producers", "queue"],
          ["queue", "w1"],
          ["queue", "w2"],
        ],
        notes: {
          producers: "100/s",
          queue: "backlog ≈ 0",
          w1: "75/s",
          w2: "75/s",
        },
        levels: { queue: 0.03 },
      },
      {
        title: "A spike hits",
        text: "Producers suddenly publish 600 messages a second. Instead of overloading the workers, the extra messages wait in the queue.",
        predict: {
          question: "The spike lasts 30 seconds and the workers still handle 150 a second. What happens to the extra messages?",
          options: [
            { text: "They build up in the queue as a backlog", correct: true },
            { text: "They are dropped while the workers are busy" },
            { text: "The workers speed up to match" },
          ],
          why: "The queue stores messages until a worker takes one, and workers keep their own pace. As long as the queue has room, the extra (600 − 150) × 30 = 13,500 messages wait.",
        },
        moves: [["producers", "queue"]],
        states: { producers: "hot" },
        notes: {
          producers: "600/s",
          queue: "backlog growing",
          w1: "75/s",
          w2: "75/s",
        },
        levels: { queue: 0.5 },
      },
      {
        title: "Workers keep their pace",
        text: "Workers still take 150 a second between them. A 30-second spike leaves (600 − 150) × 30 = 13,500 messages waiting: delayed, not lost.",
        moves: [
          ["queue", "w1"],
          ["queue", "w2"],
        ],
        states: { producers: "hot" },
        notes: {
          producers: "600/s",
          queue: "13,500 waiting",
          w1: "75/s",
          w2: "75/s",
        },
        levels: { queue: 0.9 },
      },
      {
        title: "Drain",
        text: "The spike ends. Workers have 50 messages a second to spare, so the backlog drains in about 13,500 ÷ 50 = 270 seconds, 4.5 minutes.",
        moves: [
          ["producers", "queue"],
          ["queue", "w1"],
          ["queue", "w2"],
        ],
        notes: {
          producers: "100/s",
          queue: "draining",
          w1: "75/s",
          w2: "75/s",
        },
        levels: { queue: 0.4 },
      },
      {
        title: "The trade-off",
        text: "Nothing was dropped because the queue had room and spare capacity to catch up. The cost was waiting time, so queue only work users don't need instantly. If the queue fills or spikes last longer than spare capacity can absorb, you need backpressure or more workers.",
        notes: {
          producers: "100/s",
          queue: "backlog ≈ 0",
          w1: "75/s",
          w2: "75/s",
        },
        levels: { queue: 0.03 },
      },
    ],
  },

  "load-balancing": {
    label: "Round robin with health checks",
    height: 320,
    nodes: {
      clients: { x: 90, y: 160, label: "Clients" },
      lb: { x: 310, y: 160, label: "Load balancer", w: 140 },
      s1: { x: 600, y: 60, label: "Server 1" },
      s2: { x: 600, y: 160, label: "Server 2" },
      s3: { x: 600, y: 260, label: "Server 3" },
    },
    edges: [
      ["clients", "lb"],
      ["lb", "s1"],
      ["lb", "s2"],
      ["lb", "s3"],
    ],
    steps: [
      {
        title: "Request 1",
        text: "The load balancer receives every request and picks a server. With round robin, request 1 goes to server 1.",
        moves: [
          ["clients", "lb"],
          ["lb", "s1"],
        ],
      },
      {
        title: "Request 2",
        text: "Request 2 goes to the next server in line, server 2.",
        moves: [["lb", "s2"]],
      },
      {
        title: "Request 3",
        text: "Request 3 goes to server 3. Each server has handled one request.",
        moves: [["lb", "s3"]],
      },
      {
        title: "Health checks",
        text: "Every few seconds the load balancer probes GET /health on each server. Server 2 fails several checks in a row and is marked unhealthy.",
        moves: [
          ["lb", "s1"],
          ["lb", "s2"],
          ["lb", "s3"],
        ],
        states: { s2: "down" },
        notes: { s2: "failed 3 checks" },
      },
      {
        title: "Request 4",
        text: "Request 4 wraps back to server 1.",
        moves: [["lb", "s1"]],
        states: { s2: "down" },
        predict: {
          question: "Round robin would send request 5 to server 2 next. Where does it actually go?",
          options: [{ text: "Server 2, which returns an error" }, { text: "Nowhere: it waits for server 2 to recover" }, { text: "Server 3", correct: true }],
          why: "Server 2 is marked unhealthy, so the load balancer leaves it out of rotation and moves on to the next healthy server.",
        },
      },
      {
        title: "Route around failure",
        text: "Request 5 skips server 2. Requests sent during the detection window, before enough checks had failed, could still have hit it; retries at the load balancer can hide some of those.",
        moves: [["lb", "s3"]],
        states: { s2: "down" },
      },
    ],
  },

  cdn: {
    label: "CDN edge caching",
    height: 320,
    nodes: {
      syd: { x: 90, y: 80, label: "User, Sydney", w: 140 },
      lon: { x: 90, y: 240, label: "User, London", w: 140 },
      edgeSyd: { x: 330, y: 80, label: "Edge, Sydney", w: 140 },
      edgeLon: { x: 330, y: 240, label: "Edge, London", w: 140 },
      origin: { x: 600, y: 160, label: "Origin, Virginia", w: 160 },
    },
    edges: [
      ["syd", "edgeSyd"],
      ["lon", "edgeLon"],
      ["edgeSyd", "origin"],
      ["edgeLon", "origin"],
    ],
    steps: [
      {
        title: "Far from the origin",
        text: "Without a CDN, a user in Sydney fetches every image from Virginia: roughly 200–250 ms per round trip before any processing.",
        hidden: ["edgeSyd", "edgeLon"],
        moves: [["syd", "origin"]],
        notes: { origin: "~250 ms away" },
      },
      {
        title: "Nearest edge, first request",
        text: "With a CDN, the request goes to the nearest edge server. The first one misses, so the edge fetches the file from the origin once.",
        predict: {
          question: "Another Sydney user requests the same image. Where is it served from?",
          options: [{ text: "The origin in Virginia, again" }, { text: "The Sydney edge", correct: true }, { text: "The London edge" }],
          why: "The first request left a copy at the Sydney edge, so later Sydney requests hit it there until the copy expires or is purged.",
        },
        moves: [
          ["syd", "edgeSyd"],
          ["edgeSyd", "origin"],
        ],
        notes: { edgeSyd: "miss" },
      },
      {
        title: "Edge hit",
        text: "The next Sydney request is served straight from the edge, typically in tens of milliseconds.",
        moves: [["edgeSyd", "syd"]],
        states: { edgeSyd: "new" },
        notes: { edgeSyd: "hit · ~20 ms" },
      },
      {
        title: "Each region warms up",
        text: "Each edge has its own cache, so London's edge misses once and fills itself the same way.",
        moves: [
          ["lon", "edgeLon"],
          ["edgeLon", "origin"],
        ],
        notes: { edgeSyd: "cached", edgeLon: "miss" },
      },
      {
        title: "Content changes",
        text: "When the file changes, the origin purges the edges, or old copies are served until their TTL expires. Purges take time to reach every edge, so many sites give changed files a new URL instead.",
        moves: [
          ["origin", "edgeSyd"],
          ["origin", "edgeLon"],
        ],
        notes: { origin: "new version", edgeSyd: "purged", edgeLon: "purged" },
      },
    ],
  },
  "fan-out": {
    label: "News feed fan-out: push for most, pull for celebrities",
    height: 330,
    nodes: {
      alice: { x: 80, y: 70, label: "Alice" },
      star: { x: 80, y: 260, label: "Celebrity" },
      fanout: { x: 320, y: 70, label: "Fan-out", w: 130 },
      posts: { x: 320, y: 260, label: "Post store", w: 130 },
      feedBob: { x: 590, y: 70, label: "Bob's feed", w: 140 },
      feedCarol: { x: 430, y: 170, label: "Carol's feed", w: 140 },
      bob: { x: 590, y: 260, label: "Bob reads", w: 140 },
    },
    edges: [
      ["alice", "fanout"],
      ["fanout", "feedBob"],
      ["fanout", "feedCarol"],
      ["star", "posts"],
      ["bob", "feedBob"],
      ["bob", "posts"],
    ],
    steps: [
      {
        title: "An ordinary post",
        text: "Alice has 300 followers. Her post is saved, then handed to the fan-out service.",
        moves: [["alice", "fanout"]],
        notes: { alice: "300 followers" },
      },
      {
        title: "Fan-out on write",
        text: "The post ID is added to every follower's precomputed feed, a short list kept in a cache. Bob and Carol's feeds are ready before they look.",
        moves: [
          ["fanout", "feedBob"],
          ["fanout", "feedCarol"],
        ],
        notes: { alice: "300 followers", feedBob: "+ Alice's post", feedCarol: "+ Alice's post" },
        predict: {
          question: "A celebrity with 20 million followers posts. What should the system do?",
          options: [
            { text: "Add it to all 20 million feeds straight away" },
            { text: "Store it once; followers pick it up when they read", correct: true },
            { text: "Add it only to the feeds of followers who are online" },
          ],
          why: "Pushing to 20 million feeds is a write storm for one post. Above a follower threshold, the post is stored once and merged into feeds at read time. (Pushing only to online followers is a real refinement, but it can still mean millions of writes.)",
        },
      },
      {
        title: "A celebrity post",
        text: "Above a follower threshold (say 10,000), the post isn't fanned out. It's stored once, and it's read so often that it's almost always in the post cache.",
        moves: [["star", "posts"]],
        notes: { star: "20M followers", feedBob: "Alice's post" },
      },
      {
        title: "Reading the feed",
        text: "Bob opens his feed: one lookup of his precomputed list, plus recent posts from the few celebrities he follows, merged by time.",
        moves: [
          ["feedBob", "bob"],
          ["posts", "bob"],
        ],
        notes: { feedBob: "Alice's post", bob: "merged feed" },
      },
      {
        title: "The trade-off",
        text: "Ordinary posts cost one write per follower; celebrity posts cost a little extra work at read time. The threshold is a tuning knob set by your follower numbers, not a fixed rule.",
        notes: { feedBob: "Alice's post", bob: "merged feed" },
      },
    ],
  },

  "chat-message": {
    label: "Sending a one-to-one chat message",
    height: 340,
    nodes: {
      alice: { x: 75, y: 70, label: "Alice" },
      cs1: { x: 245, y: 70, label: "Chat server 1", w: 140 },
      queue: { x: 430, y: 70, label: "Queue", w: 110 },
      cs2: { x: 615, y: 70, label: "Chat server 2", w: 140 },
      bob: { x: 615, y: 190, label: "Bob" },
      store: { x: 430, y: 190, label: "Message store", w: 140 },
      sessions: { x: 245, y: 190, label: "Sessions", w: 140 },
      push: { x: 430, y: 300, label: "Push service", w: 140 },
    },
    edges: [
      ["alice", "cs1"],
      ["cs1", "queue"],
      ["queue", "cs2"],
      ["cs2", "bob"],
      ["queue", "store"],
      ["queue", "sessions"],
    ],
    steps: [
      {
        title: "Send",
        text: "Alice's app sends the message over her open WebSocket to chat server 1.",
        moves: [["alice", "cs1"]],
      },
      {
        title: "Give it an ID",
        text: "Chat server 1 assigns a message ID that orders it within the conversation.",
        states: { cs1: "active" },
        notes: { cs1: "id 1042" },
      },
      {
        title: "Queue and store",
        text: "The message goes onto a queue and is saved in the message store. The queue means a slow database or a busy receiver doesn't stall Alice.",
        moves: [
          ["cs1", "queue"],
          ["queue", "store"],
        ],
        notes: { store: "id 1042" },
      },
      {
        title: "Find Bob",
        text: "The system looks up which chat server Bob is connected to.",
        moves: [["queue", "sessions"]],
        notes: { store: "id 1042", sessions: "Bob → server 2" },
        predict: {
          question: "Bob's WebSocket is open to chat server 2. Which server can push the message to him?",
          options: [
            { text: "Any chat server: they're interchangeable" },
            { text: "Chat server 1, since it received the message" },
            { text: "Only chat server 2", correct: true },
          ],
          why: "Chat servers are stateful. Bob's connection exists on one specific server, so the message has to be routed there.",
        },
      },
      {
        title: "Deliver",
        text: "The message is routed to chat server 2, which pushes it down Bob's WebSocket.",
        moves: [
          ["queue", "cs2"],
          ["cs2", "bob"],
        ],
        notes: { store: "id 1042", sessions: "Bob → server 2" },
      },
      {
        title: "If Bob is offline",
        text: "With no open connection, the message is still stored, and a push notification nudges Bob's phone. When he reconnects, his app asks for messages newer than the last ID it saw.",
        moves: [
          ["queue", "push"],
          ["push", "bob"],
        ],
        states: { bob: "down" },
        notes: { store: "id 1042", bob: "offline" },
      },
    ],
  },

  "crawl-loop": {
    label: "The web crawl loop",
    height: 320,
    nodes: {
      seeds: { x: 90, y: 160, label: "Seed URLs" },
      frontier: { x: 90, y: 60, label: "URL frontier", w: 130 },
      downloader: { x: 270, y: 60, label: "Downloader", w: 130 },
      dns: { x: 270, y: 160, label: "DNS", w: 90 },
      parser: { x: 450, y: 60, label: "Parser", w: 110 },
      contentSeen: { x: 630, y: 60, label: "Content seen?", w: 130 },
      store: { x: 630, y: 260, label: "Content store", w: 130 },
      extractor: { x: 450, y: 260, label: "Link extractor", w: 140 },
      filter: { x: 270, y: 260, label: "URL filter", w: 120 },
      urlSeen: { x: 90, y: 260, label: "URL seen?", w: 120 },
    },
    edges: [
      ["seeds", "frontier"],
      ["frontier", "downloader"],
      ["downloader", "dns"],
      ["downloader", "parser"],
      ["parser", "contentSeen"],
      ["contentSeen", "store"],
      ["contentSeen", "extractor"],
      ["extractor", "filter"],
      ["filter", "urlSeen"],
      ["urlSeen", "frontier"],
    ],
    steps: [
      {
        title: "Seeds",
        text: "The crawl starts from seed URLs, which go into the URL frontier: the to-do list of pages to download.",
        moves: [["seeds", "frontier"]],
      },
      {
        title: "Download",
        text: "The downloader takes a URL, asks DNS for the host's IP address, and fetches the page.",
        hidden: ["seeds"],
        moves: [
          ["frontier", "downloader"],
          ["downloader", "dns"],
        ],
      },
      {
        title: "Parse and check content",
        text: 'The parser checks the HTML is valid. "Content seen?" drops the page if identical content is already stored, which is common with mirrors and copied pages.',
        hidden: ["seeds"],
        moves: [
          ["downloader", "parser"],
          ["parser", "contentSeen"],
        ],
      },
      {
        title: "Store and extract links",
        text: "New content is saved, and the link extractor pulls out every link as a full URL.",
        hidden: ["seeds"],
        moves: [
          ["contentSeen", "store"],
          ["contentSeen", "extractor"],
        ],
        predict: {
          question: "One extracted link points to the home page, crawled an hour ago. What happens to it?",
          options: [
            { text: "It goes back into the frontier to be fetched again" },
            { text: "The downloader fetches it straight away" },
            { text: '"URL seen?" drops it', correct: true },
          ],
          why: '"URL seen?" drops links already crawled or already waiting; without it, pages that link to each other would loop forever. Re-crawling for freshness is scheduled separately.',
        },
      },
      {
        title: "Filter",
        text: 'The URL filter drops unwanted links (blocked sites, file types we don\'t crawl), then "URL seen?" drops ones already crawled or already waiting.',
        hidden: ["seeds"],
        moves: [
          ["extractor", "filter"],
          ["filter", "urlSeen"],
        ],
      },
      {
        title: "Loop",
        text: "Only new URLs go back into the frontier, and the loop continues.",
        hidden: ["seeds"],
        moves: [["urlSeen", "frontier"]],
      },
    ],
  },
} satisfies Record<z.infer<typeof DiagramName>, DiagramData>;

export type DiagramId = keyof typeof DIAGRAMS;

/** MDX: `<Diagram id="consistent-hashing" />`. */
export function Diagram({ id }: { id: DiagramId }) {
  return <StepDiagram diagram={DIAGRAMS[id]} />;
}
