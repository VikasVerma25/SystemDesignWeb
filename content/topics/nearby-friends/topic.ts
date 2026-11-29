import type { TopicInput } from "../../schema";

const SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/17.%20Nearby%20Friends";

export const nearbyFriends: TopicInput = {
  id: "nearby-friends",
  title: "Nearby friends",
  stage: 4,
  summary:
    "Design a feature that shows which friends are close by, updated live: location updates over WebSockets, a location cache with expiry, a pub/sub channel per user, and scaling the fan-out to friends.",
  level: "advanced",
  prerequisites: ["proximity-service", "chat-system"],
  objectives: [
    "Scope a nearby-friends feature and estimate its update and fan-out rates",
    "Trace a location update through WebSocket servers, a location cache and a pub/sub channel to nearby friends",
    "Explain why the location cache uses a TTL and how inactive users disappear",
    "Scale stateful WebSocket servers and the pub/sub layer, and handle privacy and opt-in",
  ],
  glossary: ["redis", "ttl", "cache", "stateless", "horizontal-scaling", "sharding", "dau"],
  units: [
    {
      id: "scope-and-design",
      title: "Requirements and the live update flow",
      estimatedMinutes: 9,
      takeaways: [
        "Users who opt in see friends within a set distance (say 5 miles), refreshed every 30 seconds or so; inactive friends drop off.",
        "Clients keep a WebSocket open; each location update goes to the location cache (with a TTL), the history store, and the user's pub/sub channel.",
        "Each friend's WebSocket handler is subscribed to that channel, checks the distance, and pushes the update only if the friend is close enough.",
      ],
      interviewRelevance:
        "Nearby friends looks like proximity search but is really a real-time fan-out problem. Interviewers check that you notice the difference: locations change constantly and only friends matter.",
      activities: [
        {
          id: "update-estimate",
          type: "estimate",
          prompt: "Estimate how many location updates per second the system receives.",
          answer: 334000,
          unit: "updates per second",
          tolerance: 0.2,
          assumptions: [
            "100 million daily active users.",
            "10% of them are using the feature at the same moment.",
            "Each active user sends one location update every 30 seconds.",
          ],
          hints: [
            "First find how many users are active at the same time.",
            "100,000,000 × 10% = 10,000,000 concurrent users, each sending 1 update per 30 seconds.",
          ],
          solution:
            "Concurrent users: 100,000,000 × 0.1 = 10,000,000. Updates per second: 10,000,000 ÷ 30 ≈ 333,333, so about 334,000. Each update then fans out to friends, so outgoing messages are many times higher.",
        },
        {
          id: "update-order",
          type: "order-steps",
          prompt: "Put the steps of one location update in order, from Alice's phone to her friend Bob's screen.",
          hints: [
            "Alice's update must be saved and published before anyone subscribed can react to it.",
            "Bob's server decides whether to forward it by checking the distance.",
          ],
          solution:
            "Alice's phone sends her location over its WebSocket. Her WebSocket server saves it to the location cache (resetting the TTL) and the history store, then publishes it to Alice's pub/sub channel. Bob's WebSocket handler, subscribed to that channel, receives it, computes the distance to Bob's latest location, and if it's within range pushes it to Bob's phone.",
          steps: [
            "Alice's phone sends her latest location over its WebSocket connection",
            "Her WebSocket server writes it to the location cache with a fresh TTL, and to the location history store",
            "The server publishes the location to Alice's pub/sub channel",
            "Bob's WebSocket handler, subscribed to Alice's channel, receives the update",
            "It computes the distance between Alice and Bob and, if within range, pushes it to Bob's phone",
          ],
        },
        {
          id: "ttl-mcq",
          type: "mcq",
          prompt: "Why are entries in the location cache stored with a TTL of, say, 10 minutes?",
          hints: [
            "What should happen to a friend who closes the app or loses signal?",
            "Without expiry, how would the system know a stored location is stale?",
          ],
          solution:
            "Active users refresh their entry every 30 seconds, which resets the TTL. When someone stops sending updates (app closed, phone off), their entry expires and they stop appearing as nearby. It also keeps memory bounded to roughly the active users.",
          options: [
            {
              id: "durability",
              text: "So locations are written to disk before they expire.",
              correct: false,
              explanation: "TTL is about removing data automatically, not persisting it. History goes to a separate store.",
            },
            {
              id: "inactive",
              text: "So users who stop sending updates disappear automatically, and memory stays bounded.",
              correct: true,
              explanation: "Right. Each update resets the timer; silence lets the entry expire.",
            },
            {
              id: "rate-limit",
              text: "To stop a user from sending more than one update per 10 minutes.",
              correct: false,
              explanation: "Users update every 30 seconds or so. The TTL doesn't limit updates; it expires stale ones.",
            },
          ],
        },
      ],
    },
    {
      id: "scaling-and-privacy",
      title: "Scaling WebSockets, pub/sub and privacy",
      estimatedMinutes: 9,
      takeaways: [
        "WebSocket servers are stateful: scale them behind a load balancer and drain connections gently before removing a server.",
        "The pub/sub layer is limited by CPU for fan-out more than memory; spread channels across servers with consistent hashing and resize carefully.",
        "Location is sensitive: make the feature opt-in, keep history only as long as needed, and let users hide from specific friends.",
      ],
      interviewRelevance:
        "The deep dive focuses on the stateful parts of the system. Showing that you can scale WebSocket servers and pub/sub without dropping everyone's connection, and that you care about privacy, is what separates strong answers.",
      activities: [
        {
          id: "scale-down-flaw",
          type: "spot-the-flaw",
          prompt: "What goes wrong with this deployment plan?",
          scenario:
            "Traffic is low at night, so the autoscaler removes half of the WebSocket servers immediately, the same way it removes stateless API servers.",
          hints: [
            "What does each WebSocket server hold that an API server doesn't?",
            "Think about millions of phones whose connections are cut at the same moment.",
          ],
          solution:
            "Each WebSocket server holds long-lived connections. Killing servers abruptly disconnects every client on them at once, and they all reconnect at the same moment, spiking load. Instead, mark a server as draining so the load balancer sends it no new connections, let existing ones close naturally or move gradually, and remove it once it's (nearly) empty.",
          options: [
            {
              id: "abrupt",
              text: "Millions of open connections are cut at once and all reconnect together, causing a spike; servers should be drained first.",
              correct: true,
              explanation: "Yes. Stateful servers need connection draining before removal.",
            },
            {
              id: "data-loss",
              text: "Locations stored on those servers are lost forever.",
              correct: false,
              explanation: "Locations live in the location cache and history store, not on the WebSocket servers.",
            },
            {
              id: "nothing",
              text: "Nothing: WebSocket servers are just like API servers.",
              correct: false,
              explanation: "They hold long-lived, stateful connections, so removing them needs care.",
            },
          ],
        },
        {
          id: "pubsub-multi",
          type: "multi-select",
          prompt: "Which statements about scaling the Redis pub/sub layer are true? Select all that apply.",
          hints: [
            "Count the messages: each update is pushed to every subscriber of the channel.",
            "Channels are spread over servers by hashing the channel name. What happens to that mapping when servers are added?",
          ],
          solution:
            "Fan-out (about 334,000 updates/s × roughly 40 online friends ≈ 13 million pushes/s) makes CPU the bottleneck, so many pub/sub servers are needed. Channels are distributed by consistent hashing, often with the mapping held in a service discovery store. Resizing moves channels, and subscribers must resubscribe, so it's done at quiet times. Each channel's subscribers are a user's friends, not every user, so subscriptions stay bounded.",
          options: [
            { id: "cpu", text: "Pushing each update to many subscribers makes CPU, not memory, the main limit.", correct: true, explanation: "Millions of pushes per second need many servers' worth of CPU." },
            { id: "hash", text: "Channels can be spread across servers with consistent hashing.", correct: true, explanation: "Each user's channel lives on one server chosen by hashing its name." },
            { id: "resize", text: "Adding pub/sub servers moves channels and forces resubscription, so it's best done at quiet times.", correct: true, explanation: "Resizing is disruptive, so over-provision a little and resize rarely." },
            {
              id: "all-users",
              text: "Every user subscribes to every other user's channel so no updates are missed.",
              correct: false,
              explanation: "Users only subscribe to their friends' channels. Subscribing to everyone wouldn't scale and isn't needed.",
            },
          ],
        },
        {
          id: "privacy-short",
          type: "short-answer",
          prompt: "What privacy protections would you build into a nearby-friends feature, and how do they affect the design?",
          hints: [
            "Think about consent, who can see what, and how long data is kept.",
            "Each protection changes something concrete: subscriptions, history retention, or what the client sends.",
          ],
          solution:
            "Make it opt-in (no updates sent until a user turns it on), let users hide from specific friends or pause sharing (which removes those subscriptions), keep location history only as long as needed and only for stated purposes, encrypt data in transit, and send coarse locations where precise ones aren't required.",
          rubric: [
            "Opt-in consent: no location is sent or stored until the user enables the feature",
            "Fine-grained control: hide from specific friends or pause sharing",
            "Limits on history retention and who can access it",
            "Connects at least one protection to a design change (e.g. unsubscribing from channels, not storing history)",
          ],
          modelAnswer:
            "I'd make the feature opt-in, so the app sends no location until the user turns it on, and turning it off closes the stream and deletes their entry from the location cache. Users could hide from specific friends or pause sharing; in the design that means those friends' handlers are unsubscribed from the user's channel, so updates never reach them. The location history store would keep data only for a limited period and for stated purposes such as improving the product, with strict access controls. All traffic would be encrypted, and the distance check would happen on the server so friends see 'about 1 mile away' rather than exact coordinates if that's all the feature needs.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why does nearby friends use a pub/sub channel per user?",
        answer:
          "Each user's location updates are published to their own channel, and their friends' WebSocket handlers subscribe to it. That delivers each update only to that user's friends, who then filter by distance.",
      },
      {
        question: "What does the TTL on the location cache achieve?",
        answer:
          "Active users refresh it with every update; users who stop sending updates expire automatically and disappear from friends' lists, and memory stays bounded.",
      },
      {
        question: "Why is scaling WebSocket servers harder than scaling API servers?",
        answer:
          "They hold long-lived connections (state). Removing one disconnects all its clients, so servers must be drained gradually before removal.",
      },
    ],
    summary:
      "Nearby friends is a real-time fan-out system. Clients send locations over WebSockets every 30 seconds or so; servers store them in a TTL-based location cache and a history store, then publish to the user's pub/sub channel. Friends' handlers receive updates, check distance and push only nearby ones. The hard parts are scaling stateful WebSocket servers, the CPU-heavy pub/sub layer, and protecting users' privacy.",
    commonMistakes: [
      "Treating it like proximity search and querying a geospatial index for every update.",
      "Storing locations without a TTL, so offline friends appear nearby forever.",
      "Scaling down WebSocket servers abruptly like stateless servers.",
      "Ignoring opt-in and data retention for location history.",
    ],
    applicationQuestion: {
      question: "Product asks for 'show random nearby people who opted in, not just friends'. How would you adapt the design?",
      answer:
        "Use geography instead of friendships for channels: one pub/sub channel per geohash cell. Users publish to the channel for their current cell and subscribe to their cell plus its neighbours, switching subscriptions as they move. The distance check and opt-in rules still apply.",
    },
  },
  sources: [{ title: "system-design-notes: Nearby Friends", url: SOURCE }],
  status: "draft",
};
