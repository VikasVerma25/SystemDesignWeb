import type { TopicInput } from "../../schema";

const ID_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/07.%20Unique-Id%20Generator";

export const uniqueIdGenerator: TopicInput = {
  id: "unique-id-generator",
  title: "Unique ID generator",
  stage: 2,
  summary:
    "Generate unique, roughly time-ordered 64-bit ids across many machines: the simple options, why they fall short, and how a Snowflake-style layout works.",
  level: "intermediate",
  prerequisites: ["databases"],
  objectives: [
    "Turn a vague 'generate ids' request into concrete requirements",
    "Compare multi-master auto-increment, UUIDs, a ticket server and Snowflake-style ids",
    "Explain the Snowflake bit layout and calculate its lifetime and throughput",
    "Describe how clock problems affect time-based ids and how to handle them",
  ],
  glossary: ["uuid", "snowflake-id", "clock-skew", "primary-key", "single-point-of-failure", "throughput"],
  units: [
    {
      id: "id-options",
      title: "Requirements and the simple options",
      estimatedMinutes: 8,
      takeaways: [
        "Typical requirements: unique, numeric, fits in 64 bits, roughly ordered by time, and thousands of ids per second without a bottleneck.",
        "A single database's auto-increment doesn't scale; multi-master auto-increment scales but isn't time-ordered and is awkward to resize.",
        "UUIDs need no coordination but are 128 bits and (for random UUIDs) unordered; a ticket server is simple but is a central bottleneck and single point of failure.",
      ],
      interviewRelevance:
        "Id generation comes up inside many designs (URL shortener, chat, payments). Interviewers want you to compare options against requirements, not just say 'use a UUID'.",
      activities: [
        {
          id: "uuid-fit",
          type: "mcq",
          prompt:
            "The requirements say ids must be numeric, fit in 64 bits and be roughly sortable by creation time. What rules out random (version 4) UUIDs?",
          hints: [
            "How many bits is a UUID?",
            "Random UUIDs carry no information about when they were made.",
          ],
          solution:
            "A UUID is 128 bits, twice the 64-bit limit, and random UUIDs are not ordered by time. Their collision risk is negligible in practice, and they can be generated on any machine with no coordination, which are real strengths when the requirements allow them.",
          options: [
            {
              id: "collisions",
              text: "They collide too often at high volume",
              correct: false,
              explanation: "With 122 random bits, collisions are vanishingly unlikely. That's not the problem.",
            },
            {
              id: "coordination",
              text: "Servers must coordinate with each other to generate them",
              correct: false,
              explanation: "The opposite: any machine can generate them independently. That's their big advantage.",
            },
            {
              id: "size-order",
              text: "They are 128 bits and not ordered by time",
              correct: true,
              explanation: "Yes. They break both the 64-bit and the sortable requirements.",
            },
          ],
        },
        {
          id: "options-match",
          type: "match",
          prompt: "Match each id-generation approach to its main weakness.",
          hints: [
            "Which approach relies on one central service?",
            "Which one makes adding a server awkward because every server's step size depends on the server count?",
          ],
          solution:
            "Single-database auto-increment: one database can't keep up and is a single point of failure. Multi-master auto-increment (each of k servers counts up in steps of k): ids aren't time-ordered across servers, and adding servers changes k. UUID: 128 bits and unordered. Ticket server: a central bottleneck and single point of failure unless replicated, which adds sync problems. Snowflake: depends on machine clocks.",
          pairs: [
            { left: "Single database auto-increment", right: "One database becomes the bottleneck" },
            { left: "Multi-master auto-increment", right: "Not time-ordered across servers; awkward to add servers" },
            { left: "Random UUID", right: "128 bits and no time ordering" },
            { left: "Ticket server", right: "Central service: bottleneck and single point of failure" },
            { left: "Snowflake-style id", right: "Relies on reasonably accurate machine clocks" },
          ],
        },
      ],
    },
    {
      id: "snowflake",
      title: "Snowflake-style ids",
      estimatedMinutes: 9,
      takeaways: [
        "Layout: 1 sign bit (0), 41-bit millisecond timestamp, 5-bit datacentre id, 5-bit machine id, 12-bit sequence: 64 bits in total.",
        "41 bits of milliseconds last about 69 years from a custom epoch; 12 bits allow 4,096 ids per millisecond per machine; 5 + 5 bits allow 1,024 machines.",
        "Ids are only roughly time-ordered: clocks differ between machines, and a clock moving backwards must be handled (wait, or refuse) to avoid duplicates.",
      ],
      interviewRelevance:
        "The Snowflake layout is the answer interviewers expect for 'design a unique id generator'. Expect to justify each field's size and discuss clock problems.",
      activities: [
        {
          id: "lifetime-estimate",
          type: "estimate",
          prompt:
            "The timestamp field has 41 bits and counts milliseconds since a custom epoch. About how many years until it runs out?",
          answer: 69,
          unit: "years",
          tolerance: 0.1,
          assumptions: [
            "2⁴¹ = 2,199,023,255,552 distinct millisecond values.",
            "1 year ≈ 365.25 days = 31,557,600 seconds.",
          ],
          hints: [
            "Convert 2⁴¹ milliseconds to seconds first.",
            "Then divide by the number of seconds in a year (about 31.6 million).",
          ],
          solution:
            "2⁴¹ ms = 2,199,023,255,552 ms ≈ 2.199 × 10¹² ms. Divide by 1,000 to get about 2.199 × 10⁹ seconds. Divide by 31,557,600 seconds per year to get about 69.7 years. Counting from a custom epoch (for example, the system's launch date) rather than 1970 gives the full 69 years of future ids.",
        },
        {
          id: "sequence-overflow",
          type: "mcq",
          prompt:
            "One machine receives a burst and has already issued 4,096 ids in the current millisecond. A 4,097th request arrives in the same millisecond. What should the generator do?",
          hints: [
            "How many distinct values does a 12-bit sequence have?",
            "What changes if you wait a fraction of a millisecond?",
          ],
          solution:
            "12 bits give 2¹² = 4,096 sequence values (0 to 4,095), all used. The generator waits until the clock ticks to the next millisecond, resets the sequence to 0 and issues the id. The delay is under a millisecond. Reusing a sequence number would create a duplicate, and borrowing bits from another field would break the layout.",
          options: [
            {
              id: "wrap",
              text: "Wrap the sequence back to 0 in the same millisecond",
              correct: false,
              explanation: "That would reproduce the id already issued with sequence 0 in this millisecond: a duplicate.",
            },
            {
              id: "wait",
              text: "Wait for the next millisecond, then reset the sequence to 0",
              correct: true,
              explanation: "Yes. The wait is under a millisecond, and uniqueness is preserved.",
            },
            {
              id: "borrow",
              text: "Use some of the machine id bits as extra sequence bits for this id",
              correct: false,
              explanation: "Then the id could clash with one from another machine. The layout must stay fixed.",
            },
          ],
        },
        {
          id: "clock-backwards",
          type: "predict-reveal",
          prompt:
            "A machine's clock is corrected by NTP and jumps back by 5 ms. The generator keeps using the current time as normal. What can happen?",
          hints: [
            "The machine has already issued ids for those 5 milliseconds.",
            "Same timestamp, same datacentre and machine ids, and the sequence restarts at 0 each millisecond.",
          ],
          solution:
            "For the next 5 ms the generator produces timestamps it has already used, and since the sequence starts again at 0, it can produce exactly the same ids as before: duplicates. Generators store the last timestamp used; if the clock reads earlier, they wait until it catches up (for small jumps) or refuse to issue ids and raise an alert (for large ones).",
          options: [
            { id: "nothing", text: "Nothing: the sequence number keeps ids unique", correct: false, explanation: "The sequence resets every millisecond, so repeated milliseconds repeat sequence numbers." },
            { id: "dupes", text: "It can issue ids identical to ones it issued 5 ms ago", correct: true, explanation: "Right. Same timestamp, same machine, same sequence number: duplicates." },
            { id: "order-only", text: "Ids are slightly out of order but still unique", correct: false, explanation: "Worse than out of order: the same values can be generated again." },
          ],
          reveal:
            "It can produce duplicates. The standard fix is to remember the last timestamp used and never go backwards: wait out small jumps, and stop issuing (with an alert) on large ones. Running NTP in a mode that slows or speeds the clock gradually, rather than jumping, reduces how often this happens.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "What are the five fields of a Snowflake-style id and their sizes?",
        answer:
          "1 sign bit (always 0), 41-bit timestamp in milliseconds, 5-bit datacentre id, 5-bit machine id and 12-bit sequence number: 64 bits in total.",
      },
      {
        question: "How many ids can one machine generate per millisecond, and why?",
        answer: "4,096, because the 12-bit sequence has 2¹² = 4,096 values. That's up to about 4.1 million ids per second per machine.",
      },
      {
        question: "Why aren't UUIDs a fit when ids must be 64-bit and sortable?",
        answer: "UUIDs are 128 bits, and random UUIDs carry no time ordering.",
      },
    ],
    summary:
      "A distributed id generator usually needs unique, numeric, 64-bit, roughly time-ordered ids at high throughput. Auto-increment on one database doesn't scale; multi-master auto-increment and ticket servers have ordering or single-point-of-failure problems; UUIDs are too long and unordered. Snowflake-style ids combine a millisecond timestamp, datacentre id, machine id and sequence so each machine generates ids independently, at the cost of depending on reasonably accurate clocks.",
    commonMistakes: [
      "Saying 'just use a UUID' without checking size and ordering requirements.",
      "Claiming Snowflake ids are strictly ordered across machines; they're only roughly ordered.",
      "Ignoring what happens when the clock moves backwards.",
      "Getting the arithmetic wrong: the fields must add up to 64 bits.",
    ],
    applicationQuestion: {
      question:
        "Your company will run at most 4 datacentres with up to 200 generator machines each. Each machine needs up to 1,000 ids per millisecond. How would you adjust the Snowflake layout?",
      answer:
        "4 datacentres need 2 bits; 200 machines need 8 bits (2⁸ = 256); 1,000 ids per ms need 10 bits (2¹⁰ = 1,024). That's 2 + 8 + 10 = 20 bits, versus 22 in the standard layout, so you could give the spare 2 bits to the timestamp (43 bits, about 279 years) or keep them as extra sequence room. Keep the sign bit at 0 and the total at 64.",
    },
  },
  sources: [{ title: "system-design-notes: Unique-Id Generator", url: ID_SOURCE }],
  status: "draft",
};
