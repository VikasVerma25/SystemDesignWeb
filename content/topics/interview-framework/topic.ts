import type { TopicInput } from "../../schema";

export const interviewFramework: TopicInput = {
  id: "interview-framework",
  title: "The system design interview framework",
  stage: 1,
  summary:
    "Run a 45-minute design interview in eight steps, know what each should produce, and communicate well: thinking aloud, checking in, handling hints and pushback, getting unstuck and wrapping up.",
  level: "beginner",
  prerequisites: ["what-is-system-design", "estimation"],
  objectives: [
    "Plan a 45-minute interview across eight steps with a sensible time budget",
    "State what each step should produce before you move on",
    "Respond to hints and pushback, and phrase trade-offs clearly",
    "Get unstuck and finish with a strong summary",
  ],
  glossary: ["system-design", "functional-requirement", "non-functional-requirement", "back-of-the-envelope", "api", "trade-off"],
  units: [
    {
      id: "eight-steps",
      title: "Eight steps in 45 minutes",
      estimatedMinutes: 8,
      takeaways: [
        "A 45-minute budget: requirements 5, estimation 5, API and data model 5, high-level design 8, flows 5, deep dive 10, bottlenecks 5, summary 2.",
        "Each step has an output; don't move on until you have it (or the interviewer asks you to).",
        "Manage time aloud, and protect the deep dive and trade-offs, where most of the signal is.",
      ],
      interviewRelevance:
        "Interviewers notice structure immediately. A candidate who moves through clear steps, with outputs and check-ins, is easy to assess and easy to help.",
      activities: [
        {
          id: "steps-order",
          type: "order-steps",
          prompt: "Put the eight interview steps in the order this course recommends.",
          hints: [
            "You can't estimate scale or design anything until you know what you're building.",
            "Design the boxes before tracing requests through them, and save the hardest parts for after the whole system exists.",
          ],
          solution:
            "Clarify requirements → estimate scale → API and data model → high-level design → walk through the flows → deep dive → bottlenecks and trade-offs → summarise. Each step depends on the output of the one before it.",
          steps: [
            "Clarify requirements",
            "Estimate scale",
            "Define the API and data model",
            "Draw the high-level design",
            "Walk through the main flows",
            "Deep dive into the hardest parts",
            "Discuss bottlenecks and trade-offs",
            "Summarise",
          ],
        },
        {
          id: "step-output-match",
          type: "match",
          prompt: "Match each step to what it should produce.",
          hints: [
            "Some outputs are numbers, some are lists, some are diagrams.",
            "Tracing a request uses the diagram; finding what breaks first comes later.",
          ],
          solution:
            "Clarify requirements → scoped features and quality targets. Estimate scale → peak QPS and storage that shape the design. API and data model → endpoints and core entities. High-level design → a box diagram covering every core feature. Walk through the flows → each core request traced end to end. Bottlenecks and trade-offs → failure points and what changes at 10×.",
          pairs: [
            { left: "Clarify requirements", right: "Core features, non-goals and quality targets" },
            { left: "Estimate scale", right: "Peak QPS and storage, with what they imply" },
            { left: "API and data model", right: "Main endpoints and core entities" },
            { left: "High-level design", right: "A box diagram covering every core feature" },
            { left: "Walk through the flows", right: "Each core request traced through the diagram" },
            { left: "Bottlenecks and trade-offs", right: "What breaks first and what changes at 10× scale" },
          ],
        },
        {
          id: "behind-schedule",
          type: "mcq",
          prompt:
            "It's 20 minutes into a 45-minute interview. You've finished requirements and estimation, and you're halfway through a detailed database schema. You haven't drawn the high-level design. What's the best move?",
          hints: [
            "Which steps carry the most weight, and how much time is left for them?",
            "The interviewer can't assess your architecture or trade-offs if you never get there.",
          ],
          solution:
            "You're well behind: the suggested budget has the high-level design finished by about minute 23. Say so, wrap up the schema with the key entities only, and move to the high-level design so there's time for flows, a deep dive and trade-offs. The interviewer can always ask for more schema detail later.",
          options: [
            {
              id: "finish-schema",
              text: "Finish the schema properly first; getting it complete shows rigour.",
              correct: false,
              explanation: "Rigour in one area at the cost of the whole design loses more signal than it gains. The schema can be revisited.",
            },
            {
              id: "compress",
              text: "Say you're watching the time, summarise the key entities, and move to the high-level design.",
              correct: true,
              explanation: "Right: managing time aloud and protecting the later steps is exactly what interviewers want to see.",
            },
            {
              id: "skip-to-deep",
              text: "Skip the high-level design and go straight to a deep dive to save time.",
              correct: false,
              explanation: "A deep dive without the overall design has no context; you can't show how parts fit together.",
            },
            {
              id: "restart",
              text: "Go back and re-clarify requirements to make sure the schema is right.",
              correct: false,
              explanation: "Requirements are already agreed. Revisiting them now would push you further behind.",
            },
          ],
        },
      ],
    },
    {
      id: "communicating",
      title: "Communicating, getting unstuck and wrapping up",
      estimatedMinutes: 8,
      takeaways: [
        "Think aloud in headlines (the decision, the options, your choice and why) and check in at each transition.",
        "Treat hints as gifts and pushback as an invitation to reason; phrase trade-offs as option, benefit, cost, and when you'd choose it.",
        "When stuck, return to the requirements, start simple, or use a concrete example; finish with a crisp summary and a known weakness.",
      ],
      interviewRelevance:
        "Communication is scored directly in most rubrics. Many candidates with good designs fail on it, and many with imperfect designs pass because the interviewer could follow and guide them.",
      activities: [
        {
          id: "pushback-flaw",
          type: "spot-the-flaw",
          scenario:
            "The candidate proposed storing sessions in each web server's memory. Interviewer: 'What happens when we add more servers?' Candidate: 'It'll be fine, the load balancer handles it. Anyway, moving on to the database...'",
          prompt: "What went wrong in this exchange?",
          hints: [
            "Was the interviewer's question really just curiosity?",
            "What should the candidate have done with it?",
          ],
          solution:
            "The question was a hint pointing at a real flaw: in-memory sessions break when requests reach different servers. The candidate brushed it off and changed the subject. Better: pause, think it through aloud, spot that sessions would be lost, and move them to a shared store or signed tokens.",
          options: [
            {
              id: "too-detailed",
              text: "The candidate went into too much detail on sessions.",
              correct: false,
              explanation: "The opposite: they gave almost no detail and moved on.",
            },
            {
              id: "ignored-hint",
              text: "The candidate dismissed a hint about a real flaw instead of reasoning through it.",
              correct: true,
              explanation: "Right: the question pointed at a real problem, and treating it seriously would have fixed the design and earned credit.",
            },
            {
              id: "database-first",
              text: "The candidate should have designed the database before sessions.",
              correct: false,
              explanation: "Order isn't the issue here. Ignoring the interviewer's prompt is.",
            },
          ],
        },
        {
          id: "tradeoff-phrase",
          type: "short-answer",
          prompt:
            "You've decided to precompute each user's news feed when posts are written, instead of building it when the user opens the app. Say how you'd explain this trade-off to the interviewer in two or three sentences.",
          hints: [
            "Use the shape: option, benefit, cost, and when you'd choose it.",
            "What gets faster with precomputing, and what gets more expensive or less fresh?",
          ],
          solution:
            "Name the choice, its benefit (fast reads), its cost (extra work and storage on every write, especially for users with huge followings, plus some staleness), and why it fits these requirements (reads vastly outnumber writes). Mention when you'd choose differently.",
          rubric: [
            "Names the option chosen",
            "States a concrete benefit (e.g. fast feed reads)",
            "States a concrete cost (e.g. heavy write work for popular accounts, storage, staleness)",
            "Links the choice to a requirement or number (e.g. reads far outnumber writes)",
            "Says when the other option would be better",
          ],
          modelAnswer:
            "I'll precompute feeds when posts are written, so opening the app is a single fast read. The cost is extra work and storage on every post, which gets expensive for accounts with millions of followers, and feeds can be a few seconds stale. Since reads outnumber writes by about 100 to 1 here, that's the right trade, but for very popular accounts I'd switch to building their part of the feed at read time.",
        },
        {
          id: "stuck-move",
          type: "mcq",
          prompt: "You're designing the matching part of a ride-sharing app and your mind goes blank. Which move is most helpful?",
          hints: [
            "Interviewers can't help you if they don't know where you are.",
            "Simple, concrete and requirement-driven usually beats clever.",
          ],
          solution:
            "Saying where you are, starting with a simple version (find the nearest available driver by scanning a list) and then improving it keeps you moving and gives the interviewer a chance to steer. Silence or bluffing gives them nothing to credit.",
          options: [
            {
              id: "silence",
              text: "Stay silent until you've worked out the full answer, so you don't say anything wrong.",
              correct: false,
              explanation: "Long silence gives the interviewer nothing to assess and no chance to help.",
            },
            {
              id: "buzzword",
              text: "Name an advanced technology that sounds right and move on quickly.",
              correct: false,
              explanation: "Bluffing usually invites a follow-up you can't answer, which is worse than admitting uncertainty.",
            },
            {
              id: "change-topic",
              text: "Switch to a part you're confident about and hope matching doesn't come up again.",
              correct: false,
              explanation: "Matching is the core of this problem; avoiding it leaves the most important part undesigned.",
            },
            {
              id: "simple-first",
              text: "Say you'll start with a naive version, describe it with a concrete example, then improve it.",
              correct: true,
              explanation: "Right: a simple, explained starting point keeps the conversation moving and shows how you reason.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "What are the eight steps, and roughly how long for each in 45 minutes?",
        answer:
          "Clarify requirements (5), estimate scale (5), API and data model (5), high-level design (8), walk through the flows (5), deep dive (10), bottlenecks and trade-offs (5), summarise (2).",
      },
      {
        question: "How should you respond to a hint?",
        answer: "Take it seriously, reason through it aloud, and update the design visibly rather than brushing it off.",
      },
      { question: "What's a good shape for a trade-off statement?", answer: "Option, benefit, cost, and the conditions under which you'd choose it (or the alternative)." },
    ],
    summary:
      "Plan the interview as eight steps, each with a clear output, and protect time for the deep dive and trade-offs. Think aloud in headlines, check in at transitions, treat hints as gifts and pushback as a chance to reason, and finish with a short summary that names your main trade-offs and a known weakness.",
    commonMistakes: [
      "Spending half the interview on requirements or a detailed schema and never reaching the deep dive.",
      "Dismissing an interviewer's question instead of recognising it as a hint.",
      "Ending without a summary, or claiming the design has no weaknesses.",
    ],
    applicationQuestion: {
      question:
        "Thirty minutes in, the interviewer says: 'Let's say traffic grows 10×. What breaks?' You haven't done a deep dive yet. How do you handle it?",
      answer:
        "Follow their lead: the question is the deep dive they care about. Walk through each tier at 10× (web servers scale out, the database becomes the bottleneck, so add replicas or caching for reads and consider sharding for writes), name the trade-offs, then use any remaining time for a brief summary.",
    },
  },
  sources: [
    { title: "system-design-notes: System Design Framework", url: "https://github.com/liquidslr/system-design-notes/tree/main/03.%20System%20Design%20Framework" },
  ],
  status: "draft",
};
