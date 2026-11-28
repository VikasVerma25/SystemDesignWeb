import type { TopicInput } from "../../schema";

export const whatIsSystemDesign: TopicInput = {
  id: "what-is-system-design",
  title: "What is system design?",
  stage: 0,
  summary: "What a system design is, why there is no single right answer, and what interviewers are really evaluating.",
  level: "beginner",
  objectives: [
    "Explain system design in one sentence",
    "Tell functional from non-functional requirements",
    "Describe what interviewers look for and the common ways candidates go wrong",
  ],
  glossary: ["system-design", "functional-requirement", "non-functional-requirement", "trade-off", "scalability"],
  units: [
    {
      id: "what-it-means",
      title: "What system design means",
      estimatedMinutes: 6,
      takeaways: [
        "System design is choosing components, how they connect, and how data flows, to meet requirements.",
        "Functional requirements say what the system does; non-functional requirements say how well.",
        "Every design is a set of trade-offs. 'It depends' is the start of a good answer, not the end.",
      ],
      interviewRelevance:
        "Interviews open with a vague prompt. Turning it into clear functional and non-functional requirements is the first thing you are judged on.",
      activities: [
        {
          id: "nfr-pick",
          type: "mcq",
          prompt: "You're designing a photo-sharing app. Which of these is a non-functional requirement?",
          hints: [
            "Non-functional requirements describe a quality of the system, not a feature.",
            "Look for the option that talks about speed, scale, or availability rather than something a user can do.",
          ],
          solution:
            "Feature-style statements (upload, follow, comment) are functional. 'The feed loads in under 300 ms for 95% of requests' is a quality target: it says how well, so it is non-functional.",
          options: [
            {
              id: "upload",
              text: "Users can upload photos from their phone.",
              correct: false,
              explanation: "This is something the system does, a feature, so it's a functional requirement.",
            },
            {
              id: "latency",
              text: "The home feed loads in under 300 ms for 95% of requests.",
              correct: true,
              explanation: "Yes. It describes how well the system performs (latency), not what it does.",
            },
            {
              id: "follow",
              text: "Users can follow other users.",
              correct: false,
              explanation: "Following is a feature, so it's functional.",
            },
          ],
        },
        {
          id: "vocab-match",
          type: "match",
          prompt: "Match each term to what it means.",
          hints: [
            "Two of these are kinds of requirement; one is about growth; one is about giving something up.",
            "'Scalability' is about handling more load; a 'trade-off' always has a cost.",
          ],
          solution:
            "Functional = what the system does. Non-functional = how well it does it. Scalability = handling more load by adding resources. Trade-off = gaining one property by giving up another.",
          pairs: [
            { left: "Functional requirement", right: "What the system must do" },
            { left: "Non-functional requirement", right: "How well it must do it" },
            { left: "Scalability", right: "Handling more load by adding resources" },
            { left: "Trade-off", right: "Gaining one property by giving up another" },
          ],
        },
      ],
    },
    {
      id: "interview-expectations",
      title: "What interviewers look for",
      estimatedMinutes: 7,
      takeaways: [
        "Interviewers assess your process and reasoning, not whether you recreate one 'correct' diagram.",
        "Clarify requirements and scale before designing; get agreement on a simple design before deep dives.",
        "Think out loud, state assumptions, and name trade-offs and failure modes.",
      ],
      interviewRelevance:
        "This unit is the interview itself: the four-step flow and the signals interviewers write down.",
      activities: [
        {
          id: "framework-order",
          type: "order-steps",
          prompt: "Put the four steps of a system design interview in a sensible order.",
          hints: [
            "You can't design well until you know what you're building and for how many users.",
            "Agree on the big picture before zooming into any single component.",
          ],
          solution:
            "1) Understand the problem and agree the scope, 2) propose a high-level design and get buy-in, 3) deep dive into the most important parts, 4) wrap up with bottlenecks, failures and improvements.",
          steps: [
            "Clarify requirements and scope",
            "Propose a high-level design and get buy-in",
            "Deep dive into the most important components",
            "Wrap up: bottlenecks, failures, and improvements",
          ],
        },
        {
          id: "jump-to-shards",
          type: "spot-the-flaw",
          prompt: "What is the biggest problem with this candidate's opening?",
          scenario:
            "Interviewer: \"Design a URL shortener.\" Candidate, after five seconds: \"We'll use 64 database shards with consistent hashing, a Kafka cluster, and a Redis cache in every region.\"",
          hints: [
            "Think about what the candidate does not yet know.",
            "How many users? How many links per day? Are analytics required? None of this has been asked.",
          ],
          solution:
            "The components may even turn out reasonable, but the candidate chose them before learning the requirements or scale. Interviewers read this as pattern-matching rather than reasoning. Ask clarifying questions and estimate scale first, then justify each component against the requirements.",
          options: [
            {
              id: "no-clarify",
              text: "They picked components before clarifying requirements or scale.",
              correct: true,
              explanation: "Right. Without knowing traffic, read/write ratio or features, there's no basis for 64 shards or multiple regions.",
            },
            {
              id: "wrong-tech",
              text: "Kafka and Redis are the wrong technologies for a URL shortener.",
              correct: false,
              explanation:
                "Not necessarily: a cache is often useful here. The issue isn't the specific tools, it's choosing them before knowing the requirements.",
            },
            {
              id: "too-slow",
              text: "They answered too slowly.",
              correct: false,
              explanation: "Speed isn't the problem. Taking a minute to ask questions is expected and encouraged.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      { question: "Define system design in one sentence.", answer: "Choosing components, how they connect, and how data flows so a system meets its requirements." },
      {
        question: "What's the difference between functional and non-functional requirements?",
        answer: "Functional: what the system does (features). Non-functional: how well it does it (latency, availability, scale, cost).",
      },
      {
        question: "What are the four steps of a system design interview?",
        answer: "Clarify scope; high-level design and buy-in; deep dive; wrap up with bottlenecks, failures and improvements.",
      },
    ],
    summary:
      "System design means deciding the parts of a system and how they work together to meet requirements. Interviews reward a structured process: clarify, design simply, go deep where it matters, and discuss trade-offs and failures out loud.",
    commonMistakes: [
      "Jumping to components before asking about requirements and scale.",
      "Presenting one design as the only correct answer instead of discussing trade-offs.",
      "Designing in silence instead of thinking out loud.",
    ],
    applicationQuestion: {
      question: "An interviewer says 'Design a chat app.' Name three clarifying questions you'd ask first.",
      answer:
        "For example: one-to-one or group chats (and max group size)? How many daily active users? Do we need message history, online status, or media attachments? Should messages be delivered when the recipient is offline?",
    },
  },
  sources: [
    {
      title: "system-design-notes: System Design Framework",
      url: "https://github.com/liquidslr/system-design-notes/tree/main/03.%20System%20Design%20Framework",
    },
  ],
  status: "reviewed",
};
