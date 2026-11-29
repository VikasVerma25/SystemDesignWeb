import type { TopicInput } from "../../schema";

const HOTEL_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/22.%20Hotel%20Reservation%20System";

export const hotelReservation: TopicInput = {
  id: "hotel-reservation",
  title: "Hotel reservation",
  stage: 5,
  summary:
    "Design a hotel booking system that never double-books: inventory per room type per date, pessimistic and optimistic locking, database constraints, idempotency keys, overbooking, and transactions across services.",
  level: "advanced",
  optional: true,
  prerequisites: ["consistency"],
  objectives: [
    "Model room inventory per hotel, room type and date, and estimate the booking load",
    "Prevent double booking with pessimistic locking, optimistic locking or database constraints, and choose between them",
    "Use idempotency keys so retries and double clicks don't create duplicate reservations",
    "Explain when to keep data in one database and how 2PC or a saga keeps services consistent",
  ],
  glossary: ["pessimistic-locking", "optimistic-locking", "two-phase-commit", "saga", "transaction", "idempotent", "race-condition", "relational-database", "cache"],
  units: [
    {
      id: "requirements-and-data-model",
      title: "Requirements, scale and the data model",
      estimatedMinutes: 8,
      takeaways: [
        "Booking traffic is small (a few reservations per second) compared with browsing; the hard part is correctness, not volume.",
        "Guests book a room type, not a specific room, so track inventory as counts per hotel, room type and date.",
        "A relational database with transactions is a natural fit because reservations need strong consistency.",
      ],
      interviewRelevance:
        "Interviewers want to see you notice that this is a correctness problem at modest scale, and that the inventory table keyed by date is the core of the design.",
      activities: [
        {
          id: "booking-estimate",
          type: "estimate",
          prompt:
            "A chain has 1 million rooms in total, with 70% average occupancy and an average stay of 3 nights. Roughly how many new reservations per second does it handle on average?",
          answer: 2.7,
          unit: "reservations per second",
          tolerance: 0.3,
          assumptions: [
            "1,000,000 rooms, 70% occupied on an average night.",
            "Each reservation covers one room for 3 nights on average.",
            "Bookings spread evenly over the day (86,400 seconds).",
          ],
          hints: [
            "First find how many rooms are occupied on a typical night.",
            "If each booking fills a room for 3 nights, how many new bookings per day keep occupancy steady?",
          ],
          solution:
            "Occupied rooms per night: 1,000,000 × 0.7 = 700,000. Each reservation occupies a room for 3 nights, so about 700,000 ÷ 3 ≈ 233,000 new reservations per day keep that level. 233,000 ÷ 86,400 ≈ 2.7 per second. Even at 10× peak that's under 30 writes per second: easy for one database. Searches and page views are far more numerous.",
        },
        {
          id: "model-choice",
          type: "mcq",
          prompt: "How should the system track availability so that 'Is a double room free on 12 to 14 May?' is fast and correct?",
          hints: [
            "Guests choose 'a double room', not room 214.",
            "What row would you need to check and update for each night?",
          ],
          solution:
            "Keep a row per hotel, room type and date with total inventory and total reserved. Checking availability is reading two rows (12 and 13 May; check-out day isn't a night), and booking increments their reserved counts in one transaction. Specific room numbers are assigned at check-in.",
          options: [
            {
              id: "per-type-date",
              text: "A row per hotel, room type and night, holding total and reserved counts.",
              correct: true,
              explanation: "Yes. One small row per night to check and update, inside a single transaction.",
            },
            {
              id: "per-room",
              text: "A row per physical room with a list of booked dates.",
              correct: false,
              explanation: "You'd have to scan every double room and parse date lists, and lock several rows to pick one. Guests don't need a specific room at booking time.",
            },
            {
              id: "count-reservations",
              text: "Count overlapping rows in the reservations table each time.",
              correct: false,
              explanation: "Works at small scale, but it's slow and hard to make safe under concurrency, because there's no single row to lock or version.",
            },
          ],
        },
        {
          id: "requirements-select",
          type: "multi-select",
          prompt: "Which of these are sensible non-functional requirements for a hotel reservation system? Select all that apply.",
          hints: [
            "What would make a guest or a hotel furious?",
            "One option asks for a level of real-time scale this domain doesn't have.",
          ],
          solution:
            "No double booking (strong consistency on inventory), tolerance of client retries without duplicate charges, and decent availability for search are all sensible. Handling a million bookings per second isn't: the estimate shows a few per second.",
          options: [
            { id: "no-double", text: "Never sell the same night twice beyond the allowed limit", correct: true, explanation: "The core correctness requirement." },
            { id: "retries", text: "Retries must not create duplicate reservations or charges", correct: true, explanation: "Networks fail; clients will retry." },
            { id: "search-up", text: "Search should stay available even if it shows slightly stale prices", correct: true, explanation: "Reasonable: browsing can be eventually consistent; booking can't." },
            { id: "million", text: "Handle a million bookings per second", correct: false, explanation: "Far beyond real demand; the estimate gives a few per second on average." },
          ],
        },
      ],
    },
    {
      id: "concurrency-control",
      title: "Preventing double booking",
      estimatedMinutes: 10,
      takeaways: [
        "Read-check-write on inventory races; two guests can both see the last room free.",
        "Pessimistic locking makes others wait; optimistic locking lets them fail and retry; a database constraint rejects any update that would oversell.",
        "An idempotency key from the client makes retries return the original reservation instead of creating a second one.",
      ],
      interviewRelevance:
        "This is the deep dive in every hotel or ticket-booking question. Explaining at least two concurrency options and when each fits is expected.",
      activities: [
        {
          id: "last-room",
          type: "predict-reveal",
          prompt:
            "One double room is left for 12 May (total 100, reserved 99). Two guests press 'Book' at the same moment. Each request reads the row, checks reserved is less than total, then writes reserved + 1. No locking is used. What happens?",
          hints: [
            "Both transactions read before either writes.",
            "What does each read, and what does each write?",
          ],
          solution:
            "Both read 99, both see 99 is less than 100, both create a reservation and both write 100. Two guests hold the last room, and the counter shows 100 instead of 101. This is a race condition; a lock, a version check, or a constraint on an in-SQL increment is needed.",
          options: [
            { id: "one-wins", text: "One booking succeeds, the other is told the hotel is full.", correct: false, explanation: "That's what should happen, but nothing here enforces it." },
            { id: "both", text: "Both bookings succeed and the room is double-booked.", correct: true, explanation: "Yes: both read 99 before either wrote." },
            { id: "error", text: "The database throws an error for both.", correct: false, explanation: "Without a lock or constraint, neither write looks wrong to the database." },
          ],
          reveal:
            "Both succeed and the counter ends at 100: two reservations for one room. Fix it with a row lock (pessimistic), a version check (optimistic), a constraint such as reserved never exceeding total (which only catches this if the write is reserved = reserved + 1 in SQL, not a value computed in the application), or a single atomic UPDATE with the check in its WHERE clause.",
        },
        {
          id: "locking-match",
          type: "match",
          prompt: "Match each approach to the situation it fits best.",
          hints: [
            "Which approach is cheapest when conflicts are rare? Which copes best when everyone wants the same row?",
            "One approach puts the rule in the schema itself.",
          ],
          solution:
            "Pessimistic locking suits high contention such as a popular concert or New Year's Eve, since retries would mostly fail. Optimistic locking suits normal hotel traffic, where two people rarely book the same type and night. A database constraint is a simple safety net that works with either. An idempotency key handles a client retrying the same request.",
          pairs: [
            { left: "Pessimistic locking (SELECT ... FOR UPDATE)", right: "Many guests competing for the same few rooms at once" },
            { left: "Optimistic locking (version column)", right: "Normal traffic where conflicts on one row are rare" },
            { left: "Check constraint: reserved must not exceed total", right: "A last-line safety net enforced by the database itself" },
            { left: "Idempotency key", right: "The same client retrying a request after a timeout" },
          ],
        },
        {
          id: "double-click-flaw",
          type: "spot-the-flaw",
          prompt: "Why did this guest end up with two reservations?",
          scenario:
            "The booking API uses optimistic locking correctly. A guest on a slow train connection taps 'Confirm', sees a spinner for 20 seconds, then taps again. The first request had actually succeeded; its response was lost. The second request also succeeds.",
          hints: [
            "Locking stops two different bookings from overselling. Does it know these two requests are the same booking?",
            "What could the client send so the server can recognise a repeat?",
          ],
          solution:
            "Concurrency control protects inventory, but each request looked like a new, valid booking, and there was still room. The client should generate an idempotency key (a unique id per booking attempt) and send it with every retry. The server stores it with a unique constraint; a repeat finds the existing reservation and returns it instead of creating another.",
          options: [
            {
              id: "lock",
              text: "Optimistic locking should have been pessimistic locking.",
              correct: false,
              explanation: "Either lock prevents overselling, but neither knows the second request is a repeat. Both requests were valid on their own.",
            },
            {
              id: "timeout",
              text: "The API timeout was too short.",
              correct: false,
              explanation: "A longer timeout makes it rarer, but lost responses still happen. The fix must make retries safe.",
            },
            {
              id: "idem",
              text: "There was no idempotency key, so the retry looked like a brand-new booking.",
              correct: true,
              explanation: "Right. With a key, the server would have returned the first reservation.",
            },
          ],
        },
      ],
    },
    {
      id: "services-and-scale",
      title: "Services, distributed transactions and scale",
      estimatedMinutes: 9,
      takeaways: [
        "Keeping reservation and inventory in one database lets one local transaction do the job; split them only for a good reason.",
        "Across services, 2PC gives atomicity but blocks on coordinator failure; a saga uses compensating steps and is eventually consistent.",
        "Cache inventory for search, but always check and update the database when booking. Overbooking is a business policy, set as a limit.",
      ],
      interviewRelevance:
        "Interviewers often ask 'what if reservation and payment are separate services?'. Knowing 2PC and sagas at this level, and when to avoid needing them, is enough for most interviews.",
      activities: [
        {
          id: "saga-or-2pc",
          type: "mcq",
          prompt:
            "Booking touches three services, each with its own database: Reservation, Payment (calls an external card provider) and Loyalty points. Which approach fits best to keep them consistent?",
          hints: [
            "Can an external card provider take part in your two-phase commit protocol?",
            "Which approach lets each step be undone with a follow-up action?",
          ],
          solution:
            "A saga: reserve the room, charge the card, add points, each as a local transaction. If payment fails, run the compensating step (release the room). 2PC needs every participant to support prepare and commit and holds locks while waiting, which an external provider won't do and which hurts availability.",
          options: [
            {
              id: "2pc",
              text: "Two-phase commit across all three databases.",
              correct: false,
              explanation: "The external card provider can't participate, and 2PC holds locks and blocks if the coordinator fails.",
            },
            {
              id: "saga",
              text: "A saga with a compensating action for each step.",
              correct: true,
              explanation: "Yes. Each service commits locally; failures trigger undo steps such as releasing the room or refunding.",
            },
            {
              id: "hope",
              text: "Call the services in order and log any failures for someone to fix.",
              correct: false,
              explanation: "That leaves rooms held without payment, or charges without rooms, until a human notices.",
            },
          ],
        },
        {
          id: "cache-flaw",
          type: "spot-the-flaw",
          prompt: "What's the problem with this caching plan?",
          scenario:
            "To cut database load, the team caches inventory in Redis with a 5-minute TTL. The booking service reads availability from the cache, and if a room is free it inserts the reservation row and updates the cache.",
          hints: [
            "Where is the authoritative inventory check happening?",
            "What can change in the database within 5 minutes?",
          ],
          solution:
            "The booking decision relies on a cache that can be stale, and the cache check isn't atomic with the database write, so two bookings can both see a free room. Use the cache for search and display only; the booking itself must check and update inventory in the database transaction (with a lock, version or constraint), then update or invalidate the cache.",
          options: [
            {
              id: "ttl",
              text: "The TTL should be 1 minute instead of 5.",
              correct: false,
              explanation: "Shorter staleness helps the display, but any staleness still allows double booking if the cache decides.",
            },
            {
              id: "redis",
              text: "Redis can't store inventory counts.",
              correct: false,
              explanation: "It can; the issue is using a non-authoritative copy to make a decision that needs strong consistency.",
            },
            {
              id: "stale-decision",
              text: "Booking decisions are made on possibly stale cached data instead of in the database transaction.",
              correct: true,
              explanation: "Right. Caches are fine for browsing; the database must be the gate for booking.",
            },
          ],
        },
        {
          id: "overbooking-answer",
          type: "short-answer",
          prompt:
            "Hotels often sell slightly more rooms than they have, expecting cancellations and no-shows. How would you support a 10% overbooking policy without losing control of inventory?",
          hints: [
            "Where is the 'can we still sell?' check done today?",
            "Make the limit data, not code, and keep the check atomic.",
          ],
          solution:
            "Keep the check in the same atomic inventory update, but compare against a limit: reserved must stay at most total × (1 + overbooking ratio). Store the ratio per hotel or room type so it's a business setting. Mention the trade-off: more revenue versus occasionally having to relocate guests, so track no-show rates and have a process for walking guests to another hotel.",
          rubric: [
            "Keeps the check atomic in the database (lock, version, constraint or conditional update)",
            "Expresses the policy as a configurable limit, e.g. reserved at most 110% of total",
            "Notes rounding (10% of 7 rooms is not a whole room)",
            "Discusses the business trade-off and how to handle the night when everyone turns up",
          ],
          modelAnswer:
            "I'd add an overbooking ratio to each hotel and room type and change the check from reserved + 1 at most total to reserved + 1 at most floor(total × 1.1). It stays in the same conditional update or locked transaction, so concurrency safety is unchanged. Because it's configuration, revenue managers can tune it per hotel and season from historical no-show rates. The risk is a night when everyone arrives: the system should flag at-risk nights and the hotel needs a process to rebook guests elsewhere, which is a business cost weighed against the extra revenue.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why track inventory per room type per date rather than per physical room?",
        answer: "Guests book a type, not a room number. A row per hotel, room type and night gives one small row to check and update per night, which is easy to lock or version.",
      },
      {
        question: "When would you choose optimistic over pessimistic locking?",
        answer: "When conflicts on the same row are rare, as with normal hotel bookings. Under heavy contention for the same rows, most optimistic attempts fail and retry, so pessimistic locking or a queue works better.",
      },
      {
        question: "What does an idempotency key protect against that locking doesn't?",
        answer: "The same client retrying the same booking. Locking only prevents overselling between different requests; the key lets the server recognise a repeat and return the original reservation.",
      },
    ],
    summary:
      "A hotel reservation system is low-volume but correctness-critical. Store inventory as total and reserved counts per hotel, room type and night in a relational database. Prevent double booking with pessimistic locking, optimistic locking or a constraint, and make retries safe with idempotency keys. Prefer one local transaction; across services use a saga (or 2PC where all participants support it). Cache for search only, and treat overbooking as a configurable limit.",
    commonMistakes: [
      "Using read-check-write on inventory without a lock, version check or constraint.",
      "Relying on locking alone and forgetting idempotency for client retries.",
      "Making booking decisions from cached inventory.",
      "Splitting services early and then needing distributed transactions for every booking.",
    ],
    applicationQuestion: {
      question:
        "You're adapting this design for concert tickets: 50,000 people try to buy 5,000 seats in the first minute. What changes?",
      answer:
        "Contention is extreme, so optimistic locking would cause mass retries. Use a short-lived hold (reserve a seat or count for a few minutes while the buyer pays, released automatically), pessimistic or atomic conditional updates, and a virtual waiting room or queue in front so only as many buyers as there are seats proceed at once. Keep idempotency keys, and expect the read side to need heavy caching.",
    },
  },
  sources: [{ title: "system-design-notes: Hotel Reservation System", url: HOTEL_SOURCE }],
  status: "draft",
};
