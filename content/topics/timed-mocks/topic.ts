import type { TopicInput } from "../../schema";

export const timedMocks: TopicInput = {
  id: "timed-mocks",
  title: "Timed mock interviews",
  stage: 6,
  summary:
    "How to run a realistic 45-minute mock, score it honestly, decide what to fix, and plan your final weeks of practice.",
  level: "intermediate",
  prerequisites: ["interview-framework"],
  objectives: [
    "Set up and run a 45-minute mock using the app's timed mode",
    "Keep to time with checkpoints, and recover when you fall behind or get stuck",
    "Self-assess on the six rubric dimensions and choose one thing to fix next",
    "Plan the last two to four weeks before an interview, including peer mocks",
  ],
  glossary: ["system-design", "functional-requirement", "non-functional-requirement", "back-of-the-envelope", "trade-off"],
  units: [
    {
      id: "running-a-mock",
      title: "Running a realistic mock",
      estimatedMinutes: 8,
      takeaways: [
        "Recreate the real setting: one problem, a 45-minute timer, talking out loud, and paper or a whiteboard.",
        "The suggested split is 5, 5, 5, 8, 5, 10, 5 and 2 minutes; the deep dive should start around minute 28.",
        "When you fall behind, compress the current step into a sentence and move on; a finished, simple design beats a perfect half.",
      ],
      interviewRelevance:
        "Most candidates know the material but run out of time. Practising under a real clock is the most direct way to fix that.",
      activities: [
        {
          id: "mock-steps",
          type: "order-steps",
          prompt: "Put the eight steps of a timed mock in order.",
          hints: [
            "You can't size a system before you know what it does, and you can't design it before you know its size.",
            "Flows come straight after the diagram; trade-offs and summary close the interview.",
          ],
          solution:
            "Clarify requirements (5 min), estimate scale (5), API and data model (5), high-level design (8), walk through the flows (5), deep dive (10), bottlenecks and trade-offs (5), summarise (2). That's 45 minutes in total. Each step feeds the next: requirements decide what to estimate, numbers shape the data model, the model shapes the boxes, and walking the flows proves the boxes work before you go deep.",
          steps: [
            "Clarify requirements (5 min)",
            "Estimate scale (5 min)",
            "API and data model (5 min)",
            "High-level design (8 min)",
            "Walk through the flows (5 min)",
            "Deep dive (10 min)",
            "Bottlenecks and trade-offs (5 min)",
            "Summarise (2 min)",
          ],
        },
        {
          id: "deep-dive-start",
          type: "estimate",
          prompt: "If you spend exactly the suggested time on each step, at what minute should the deep dive begin?",
          answer: 28,
          unit: "minutes into the mock",
          tolerance: 0.1,
          assumptions: ["You start at minute 0 and follow the suggested times exactly.", "Steps run back to back with no pauses."],
          hints: [
            "Add up the suggested times of every step before the deep dive.",
            "There are five steps before it: 5 + 5 + 5 + 8 + 5.",
          ],
          solution:
            "5 (requirements) + 5 (estimation) + 5 (API and data model) + 8 (high-level design) + 5 (flows) = 28. So the deep dive runs from minute 28 to 38, bottlenecks and trade-offs from 38 to 43, and the summary from 43 to 45. Two checkpoints are worth memorising: have a diagram on the board by about minute 23, and start the deep dive by about minute 28. If you're well past either, it's time to compress.",
        },
        {
          id: "behind-schedule",
          type: "mcq",
          prompt:
            "Thirty minutes into a timed mock, you're still refining the database schema (the API and data model step). What's the best move?",
          hints: [
            "Which steps are still missing entirely, and which of them carry the most credit?",
            "Compare 'perfect schema, no design' with 'rough schema, complete design'.",
          ],
          solution:
            "Say the rest of the schema in one sentence, sketch the simplest high-level design that meets the requirements, walk one main flow, and then spend the remaining time on one deep dive and a quick summary. Interviewers assess the whole design and your reasoning; a polished schema without architecture, trade-offs or failure handling scores low on at least three of the six rubric dimensions (architecture, trade-offs and failure handling).",
          options: [
            {
              id: "finish-schema",
              text: "Finish the schema properly first; a solid data model is the foundation for everything else.",
              correct: false,
              explanation: "The foundation matters, but with 15 minutes left you'd have no design, flows or trade-offs to show.",
            },
            {
              id: "skip-to-summary",
              text: "Skip straight to the summary to finish on time.",
              correct: false,
              explanation: "A summary of a design you haven't drawn has nothing to summarise. You still have enough time for a simple design.",
            },
            {
              id: "compress",
              text: "Wrap the schema up in a sentence, sketch a simple high-level design, then pick one deep dive.",
              correct: true,
              explanation: "Yes. Compress, say so out loud ('I'll keep the schema brief to leave time for the design'), and cover the steps that carry the most credit.",
            },
            {
              id: "ask-time",
              text: "Pause the mock and give yourself ten more minutes, since it's only practice.",
              correct: false,
              explanation: "Pausing is fine for real interruptions, but extending the clock hides exactly the habit this mock should expose.",
            },
          ],
        },
      ],
    },
    {
      id: "review-and-plan",
      title: "Reviewing mocks and the final weeks",
      estimatedMinutes: 9,
      takeaways: [
        "Score yourself honestly on the six dimensions (1 to 4 each, out of 24), then compare with the reference solution.",
        "Fix one thing per mock, usually your lowest-scoring dimension, rather than everything at once.",
        "In the final weeks, do timed mocks on unseen problems, mix in peer mocks, and keep reviewing weak topics.",
      ],
      interviewRelevance:
        "Improvement between mocks comes from the review, not the mock itself. A short, honest review with one clear fix is what turns practice into a better score.",
      activities: [
        {
          id: "what-to-fix",
          type: "mcq",
          prompt:
            "Your self-assessment after a mock: communication 3, requirements 3, estimation 2, architecture 3, trade-offs 1, failure handling 2. What should you focus on for the next mock?",
          hints: [
            "First add up the total and find the lowest score.",
            "Which single change would raise the total most for the least effort?",
          ],
          solution:
            "The total is 3 + 3 + 2 + 3 + 1 + 2 = 14 out of 24. Trade-offs scored 1 ('none discussed'), the lowest. Going from 1 to 3 just means comparing two options and giving a reason at each major choice, a habit you can practise directly. Pick that as the single focus for the next mock, perhaps with a rule like 'say one alternative at every box I draw'. Estimation and failure handling at 2 come next, in later mocks.",
          options: [
            {
              id: "architecture",
              text: "Architecture: redesign how you approach the high-level design.",
              correct: false,
              explanation: "Architecture scored 3, already solid. Reworking a strength gains little.",
            },
            {
              id: "tradeoffs",
              text: "Trade-offs: at each major choice, name an alternative and say why you didn't pick it.",
              correct: true,
              explanation: "Right: it's the lowest score, and a simple, repeatable habit can move it from 1 to 3.",
            },
            {
              id: "estimation",
              text: "Estimation: practise more arithmetic drills.",
              correct: false,
              explanation: "Estimation at 2 is worth improving, but trade-offs at 1 is the bigger gap. Fix that first.",
            },
            {
              id: "everything",
              text: "All six at once, so the next mock is better everywhere.",
              correct: false,
              explanation: "Trying to fix everything usually fixes nothing. One clear focus per mock is easier to practise and to measure.",
            },
          ],
        },
        {
          id: "plan-flaw",
          type: "spot-the-flaw",
          prompt: "What's the biggest weakness in this three-week plan?",
          scenario:
            "Interview in three weeks. Plan: weeks 1 and 2, read reference solutions for 15 different problems and highlight the key points. Week 3, reread the highlights. On the evening before the interview, do one timed mock to check readiness.",
          hints: [
            "Is there any practice of the actual task: designing out loud against a clock?",
            "When would the plan reveal a timing or communication problem, and would there be time to fix it?",
          ],
          solution:
            "The plan is almost entirely passive reading. Reading a solution feels like progress, but the interview tests producing a design under time pressure while talking. With the only timed mock the night before, any problem it reveals can't be fixed, and a rough mock may knock your confidence. A better plan: start timed mocks in week 1 (two or three a week), review each with the rubric and the reference, read solutions only after attempting the problem yourself, and keep the final day light.",
          options: [
            {
              id: "too-many",
              text: "15 problems is too many to cover in two weeks.",
              correct: false,
              explanation: "Volume isn't the issue; the issue is that none of them are actually attempted.",
            },
            {
              id: "passive",
              text: "It's almost all passive reading, and the only timed mock comes too late to act on.",
              correct: true,
              explanation: "Yes. Practise the real task early and often, and leave time to fix what the mocks reveal.",
            },
            {
              id: "highlights",
              text: "Highlighting is a poor way to take notes; it should use flashcards instead.",
              correct: false,
              explanation: "Flashcards help with recall, but they don't fix the missing practice of designing under time pressure.",
            },
          ],
        },
        {
          id: "when-stuck",
          type: "multi-select",
          prompt: "You freeze during a mock: you can't see how to make the main flow work at scale. Which are good recovery moves? Select all that apply.",
          hints: [
            "The interviewer can only help with what they can hear.",
            "Two options involve hiding the problem rather than working through it.",
          ],
          solution:
            "Good moves: narrate what you're stuck on and the options you see; fall back to a simple version that works and improve it; check the requirement that's causing trouble; ask a specific question. Going silent or quietly changing the subject both hide your reasoning, and reasoning is most of what's being assessed.",
          options: [
            {
              id: "narrate",
              text: "Say what you're stuck on and the options you're weighing.",
              correct: true,
              explanation: "Thinking out loud turns a freeze into visible reasoning, and gives the interviewer a chance to nudge you.",
            },
            {
              id: "simplify",
              text: "Describe a simple version that works at small scale, then improve it step by step.",
              correct: true,
              explanation: "A working baseline gives you something concrete to scale, and it's what interviewers want first anyway.",
            },
            {
              id: "silent",
              text: "Go quiet until you've worked out the complete answer.",
              correct: false,
              explanation: "Long silences hide your reasoning and burn time. Even half-formed thoughts are better shared.",
            },
            {
              id: "requirements",
              text: "Go back to the requirements and check which one is making it hard.",
              correct: true,
              explanation: "Often the trouble comes from a requirement you've assumed is stricter than it is. Confirming it can unlock the design.",
            },
            {
              id: "change-subject",
              text: "Move on to a different component and hope it doesn't come up again.",
              correct: false,
              explanation: "The gap stays in your design, and it's usually the very part the interviewer wants to probe.",
            },
            {
              id: "ask",
              text: "Ask a specific question, such as 'Is it acceptable for this to be a few seconds stale?'",
              correct: true,
              explanation: "A targeted question shows judgement and often removes the constraint that was blocking you.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "What are the eight steps of a timed mock and their suggested minutes?",
        answer:
          "Clarify requirements 5, estimate scale 5, API and data model 5, high-level design 8, walk through the flows 5, deep dive 10, bottlenecks and trade-offs 5, summarise 2: 45 minutes in total.",
      },
      {
        question: "What are the six self-assessment dimensions, and what's the maximum score?",
        answer:
          "Communication, requirements, estimation, architecture, trade-offs and failure handling, each scored 1 to 4, for a maximum of 24.",
      },
      {
        question: "After a mock, how do you choose what to work on next?",
        answer:
          "Compare your notes with the reference solution, then pick one focus, usually your lowest-scoring dimension, and turn it into a concrete habit for the next mock.",
      },
    ],
    summary:
      "Run mocks in realistic conditions: one problem, a 45-minute clock, talking out loud, and paper or a whiteboard. Use the suggested step times as checkpoints and compress when behind. Afterwards, score yourself on six dimensions, compare with the reference, fix one thing, and in the final weeks favour timed mocks and peer mocks over passive reading.",
    commonMistakes: [
      "Practising untimed only, then running out of time in the real interview.",
      "Reading reference solutions before attempting the problem.",
      "Scoring generously and trying to fix every weakness at once.",
      "Doing the first timed mock days before the interview.",
    ],
    applicationQuestion: {
      question: "You have two weeks and about an hour a day. Sketch a practice plan.",
      answer:
        "Three timed mocks a week on problems you haven't seen, each followed by a 15-minute review against the rubric and reference with one fix chosen. On other days, 30 to 45 minutes reviewing weak topics and due revision cards, plus at least one peer mock a week. Keep the last day light: skim your notes and get a good night's sleep.",
    },
  },
  sources: [],
  status: "draft",
};
