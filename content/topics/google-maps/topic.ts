import type { TopicInput } from "../../schema";

const SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/18.%20Google%20Maps";

export const googleMaps: TopicInput = {
  id: "google-maps",
  title: "Google Maps",
  stage: 4,
  summary:
    "Design an interview-sized Google Maps: pre-rendered map tiles served from a CDN, a location service that ingests batched updates, and navigation that finds routes on a partitioned road graph with live-traffic ETAs and rerouting.",
  level: "advanced",
  prerequisites: ["proximity-service"],
  objectives: [
    "Scope a maps product to three services: map rendering, location and navigation",
    "Explain how pre-rendered tiles at zoom levels and a CDN make map display cheap and fast",
    "Estimate location update traffic and explain why clients batch updates",
    "Describe route-finding on routing tiles, ETA from live traffic, and adaptive rerouting at an intuitive level",
  ],
  glossary: ["map-tile", "routing-tile", "geocoding", "geohash", "cdn", "qps", "dau"],
  units: [
    {
      id: "scope-and-tiles",
      title: "Scope and serving the map",
      estimatedMinutes: 9,
      takeaways: [
        "Keep scope to three services: map rendering (show the map), location (collect user positions) and navigation (routes and ETAs).",
        "The map is pre-rendered into tiles at each zoom level; zoom level z has 4 to the power z tiles, so the deepest levels dominate storage.",
        "Tiles rarely change and everyone sees the same ones, so they're static files served from object storage through a CDN.",
      ],
      interviewRelevance:
        "Google Maps is huge, so interviewers judge how well you scope it. Pre-rendered tiles plus a CDN is the key insight for the display side.",
      activities: [
        {
          id: "tile-count",
          type: "predict-reveal",
          prompt:
            "At zoom level 0 the whole world is one tile. Each zoom level splits every tile into 4. How many tiles cover the world at zoom level 3?",
          hints: [
            "Level 1 has 4 tiles. What does level 2 have?",
            "Multiply by 4 for each level: 1, 4, 16, ...",
          ],
          solution:
            "Level 0: 1. Level 1: 4. Level 2: 16. Level 3: 64. In general, level z has 4 to the power z tiles, so the count explodes: level 21 has about 4.4 trillion tiles.",
          options: [
            { id: "12", text: "12 tiles", correct: false, explanation: "That would be adding 4 per level. Each level multiplies by 4." },
            { id: "64", text: "64 tiles", correct: true, explanation: "Yes: 4 × 4 × 4 = 64." },
            { id: "27", text: "27 tiles", correct: false, explanation: "That's 3 cubed. Each tile splits into 4 (2 × 2), not 3." },
          ],
          reveal:
            "64 tiles. The count grows as 4 to the power of the zoom level, so the most detailed levels hold almost all the tiles. That's why tile storage runs into petabytes, why empty areas like oceans are compressed heavily, and why the total across all levels is only about a third more than the deepest level alone.",
        },
        {
          id: "tiles-cdn",
          type: "mcq",
          prompt: "Why serve pre-rendered map tiles from a CDN rather than drawing the map on a server for each request?",
          hints: [
            "Do two users looking at the same street at the same zoom need different images?",
            "How often does the base map of a city change?",
          ],
          solution:
            "Tiles are identical for everyone and change rarely, so render them once, store them in object storage, and let a CDN cache them near users. Drawing on demand would repeat the same expensive work billions of times. The trade-off is storage for all the tiles and a delay before map changes appear.",
          options: [
            {
              id: "personal",
              text: "Because each user needs a personalised map image.",
              correct: false,
              explanation: "The base map is the same for everyone. Personal items (pins, routes) are drawn on top by the app.",
            },
            {
              id: "security",
              text: "Because CDNs encrypt images and servers can't.",
              correct: false,
              explanation: "Both can use HTTPS. The reason is cost and speed, not encryption.",
            },
            {
              id: "static",
              text: "Because tiles are the same for everyone and rarely change, so rendering once and caching near users is fast and cheap.",
              correct: true,
              explanation: "Right. Static, shared and rarely changing is exactly what CDNs are for.",
            },
          ],
        },
      ],
    },
    {
      id: "location-and-navigation",
      title: "Location updates, routing and ETA",
      estimatedMinutes: 10,
      takeaways: [
        "Clients record GPS positions often but send them in batches (say every 15 seconds), cutting request rates many times over.",
        "The road network is split into routing tiles, often in layers of detail, so route-finding with A* or Dijkstra loads only the pieces it needs.",
        "ETAs combine route length with live and historical traffic; the system watches active trips and reroutes when a faster route appears.",
      ],
      interviewRelevance:
        "The navigation deep dive tests whether you can make a graph problem fit at world scale, and whether you treat live traffic and rerouting as part of the design, not an afterthought.",
      activities: [
        {
          id: "location-estimate",
          type: "estimate",
          prompt: "Estimate the average location update requests per second if clients batch updates every 15 seconds.",
          answer: 230000,
          unit: "requests per second",
          tolerance: 0.25,
          assumptions: [
            "1 billion daily active users.",
            "Each uses navigation for 35 minutes a week, which is 5 minutes a day.",
            "While navigating, the phone records one GPS position per second.",
            "Positions are sent in batches every 15 seconds, spread evenly across the 86,400 seconds of a day.",
          ],
          hints: [
            "Without batching: total navigation seconds per day, divided by 86,400.",
            "1,000,000,000 × 5 minutes × 60 = 300 billion positions a day, about 3.5 million per second. Then divide by 15.",
          ],
          solution:
            "Navigation time: 1 billion × 5 minutes = 5 billion minutes a day = 300 billion seconds, so 300 billion positions. Per second: 300,000,000,000 ÷ 86,400 ≈ 3.47 million. Batching 15 positions per request: 3.47 million ÷ 15 ≈ 231,000 requests per second. Peaks could be several times higher.",
        },
        {
          id: "graph-flaw",
          type: "spot-the-flaw",
          prompt: "What's the problem with this navigation design?",
          scenario:
            "The navigation service loads the entire world's road network (hundreds of millions of intersections and roads) into one in-memory graph, and runs Dijkstra's algorithm on that whole graph for every route request.",
          hints: [
            "How much memory does a graph of the whole world need, and how many servers would each hold it?",
            "Dijkstra explores outward in all directions. How much of the world might it touch for a cross-country trip?",
          ],
          solution:
            "The whole graph is enormous, so every server would need huge memory and long load times, and updating it is hard. A plain search over it explores far too much. Split the network into routing tiles, load only the tiles near the route, use coarser tiles (major roads only) for long trips, and use a guided search like A* that heads towards the destination.",
          options: [
            {
              id: "too-big",
              text: "The whole-world graph is too big to load and search efficiently; it should be split into routing tiles loaded on demand.",
              correct: true,
              explanation: "Yes. Partitioning, layers of detail and guided search make routing practical.",
            },
            {
              id: "wrong-algo",
              text: "Dijkstra's algorithm can't find shortest paths on road networks.",
              correct: false,
              explanation: "It finds correct shortest paths. The issue is how much of the graph it must load and explore.",
            },
            {
              id: "cdn",
              text: "Routes should be pre-rendered as images and served from the CDN.",
              correct: false,
              explanation: "There are far too many origin and destination pairs, and traffic changes constantly, so routes must be computed.",
            },
          ],
        },
        {
          id: "reroute-short",
          type: "short-answer",
          prompt:
            "A driver is 20 minutes into a trip when an accident blocks the motorway ahead. Explain how the system could detect this and reroute the driver.",
          hints: [
            "Where does the system learn about traffic from? Think of the location updates it already collects.",
            "To push a new route, the system needs to know which active trips use the affected road.",
          ],
          solution:
            "Location updates from many drivers show speeds dropping sharply on that stretch. A traffic service updates the road's travel time. The system tracks which active trips include that road (for example by indexing active routes by routing tile), recomputes their routes and ETAs, and pushes a faster alternative to drivers over an open connection.",
          rubric: [
            "Uses live location updates from many users to detect slow traffic",
            "Updates travel times for the affected roads in the routing data",
            "Finds which active trips are affected (some index of active routes by tile or road)",
            "Recomputes route and ETA, and pushes the new route to the driver (e.g. via a persistent connection)",
          ],
          modelAnswer:
            "The location service already receives batched GPS positions from millions of drivers. A traffic pipeline turns those into current speeds per road segment, and when speeds on the motorway ahead collapse, it updates that segment's travel time. The navigation service keeps track of active trips, for example by recording which routing tiles each route passes through, so it can quickly find trips that use the affected tile. For each one it recomputes the best route from the driver's current position using the updated travel times. If the new route saves meaningful time, it pushes it to the driver's phone over an open connection (WebSocket or similar), along with a new ETA.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why are map tiles served from a CDN?",
        answer:
          "They're the same for everyone and rarely change, so they can be rendered once, stored in object storage and cached near users, which is fast and cheap.",
      },
      {
        question: "Why do clients batch location updates?",
        answer:
          "Sending each GPS reading separately would mean millions of requests a second. Batching (for example every 15 seconds) cuts request volume about 15 times with little loss of usefulness.",
      },
      {
        question: "What are routing tiles?",
        answer:
          "The road network split into small graph pieces by area (often at several levels of detail), so route-finding loads only the tiles it needs instead of the whole world.",
      },
    ],
    summary:
      "An interview-sized Google Maps has three services. Map rendering serves pre-rendered tiles for each zoom level from a CDN. The location service ingests batched GPS updates at very high write rates and feeds traffic data. Navigation geocodes addresses, finds routes with A* or Dijkstra over routing tiles at several levels of detail, estimates ETAs from live and historical traffic, and reroutes active trips when conditions change.",
    commonMistakes: [
      "Trying to design every Google Maps feature instead of scoping to rendering, location and navigation.",
      "Rendering map images on demand instead of serving pre-rendered tiles from a CDN.",
      "Loading the whole world's road graph for each route request.",
      "Computing ETA from distance alone and ignoring live traffic.",
    ],
    applicationQuestion: {
      question: "Users in a rural area with poor mobile signal complain the map is slow to load. What could you change?",
      answer:
        "Switch to vector tiles (compact drawing instructions instead of images), which are much smaller and scale smoothly between zoom levels; let the app pre-download tiles for an area for offline use; and make sure CDN edges serve that region. Batching and compressing location uploads also helps on weak connections.",
    },
  },
  sources: [{ title: "system-design-notes: Google Maps", url: SOURCE }],
  status: "draft",
};
