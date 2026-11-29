import type { TopicInput } from "../../schema";

export const howToUse: TopicInput = {
  id: "how-to-use",
  title: "How to use this platform",
  stage: 0,
  summary: "How the course, reviews, practice problems and progress tracking fit together, so you can plan your preparation.",
  level: "beginner",
  prerequisites: [],
  objectives: [
    "Find your way around the 7 stages and pick what to study next",
    "Explain when a unit and a topic count as finished",
    "Predict when a review will come back and what each review button does",
    "Keep your progress safe with an export",
  ],
  glossary: ["spaced-repetition"],
  units: [
    {
      id: "getting-around",
      title: "Getting around: lessons, reviews and practice",
      estimatedMinutes: 5,
      takeaways: [
        "Nothing is locked: follow the hints on topic cards, or jump to whatever your interview needs.",
        "Finishing a topic schedules reviews 3, 7 and 30 days apart, each counted from the day you actually review; after the third it's Mastered.",
        "Your progress lives only in this browser, so export a backup from Settings now and then.",
      ],
      interviewRelevance:
        "Interviews reward ideas you can recall quickly under pressure. Short, spaced reviews and timed practice build exactly that, far better than one long cram.",
      activities: [
        {
          id: "review-date",
          type: "mcq",
          prompt:
            "You finish the Caching topic on 1 March. You do its first review on 6 March, two days after it was due. When does the second review come up?",
          hints: [
            "The gaps are 3, 7 and 30 days. Which gap applies to the second review?",
            "Each gap is counted from the day you actually reviewed, not from the day the review was due.",
          ],
          solution:
            "The first review was due on 4 March (1 March + 3 days), but you did it on 6 March. The next gap is 7 days, counted from 6 March, so the second review is due on 13 March. After that comes a 30-day gap, and after the third review the topic is Mastered.",
          options: [
            {
              id: "mar-11",
              text: "11 March",
              correct: false,
              explanation: "That counts 7 days from the original due date (4 March). The gap is measured from the day you actually reviewed.",
            },
            {
              id: "mar-13",
              text: "13 March",
              correct: true,
              explanation: "Correct: 7 days after 6 March, the day you really did the review.",
            },
            {
              id: "mar-8",
              text: "8 March",
              correct: false,
              explanation: "Every topic follows the same 3, 7, 30 sequence: the second gap is 7 days, not 2.",
            },
            {
              id: "mar-31",
              text: "31 March",
              correct: false,
              explanation: "30 days is the gap before the third review, not the second.",
            },
          ],
        },
        {
          id: "platform-facts",
          type: "multi-select",
          prompt: "Which of these statements about the platform are true? Select all that apply.",
          hints: [
            "Think about what counts as answering an activity, and where your data is stored.",
            "Three statements are true. The app has no account on a server, and it never locks topics.",
          ],
          solution:
            "True: wrong answers still complete a unit (every activity just needs an answer); in Practice the reference solution unlocks after you attempt; progress is stored only in this browser, so Settings → Export is your backup. False: topics are never locked (you only see 'Prerequisite not done' as a hint), and there are no notifications, since due reviews appear on the dashboard when you open the app.",
          options: [
            {
              id: "wrong-ok",
              text: "A unit counts as complete once every activity is answered, even if some answers were wrong.",
              correct: true,
              explanation: "True. Activities are for learning, so retries are allowed and a wrong answer still counts as answered.",
            },
            {
              id: "locked",
              text: "You can't open a topic until its prerequisites are finished.",
              correct: false,
              explanation: "False. Nothing is ever locked. A card shows 'Prerequisite not done' as a hint, but you can open it anyway.",
            },
            {
              id: "solution-after",
              text: "In Practice, a problem's reference solution unlocks after you've made an attempt.",
              correct: true,
              explanation: "True. Attempting first, then comparing, is how you find the gaps in your own answer.",
            },
            {
              id: "notify",
              text: "The app sends you a notification when a review is due.",
              correct: false,
              explanation: "False. There are no notifications: due reviews appear on the dashboard when you open the app.",
            },
            {
              id: "browser-only",
              text: "Your progress is stored only in this browser, so clearing site data without an export loses it.",
              correct: true,
              explanation: "True. Nothing is sent to a server. Use Settings → Export to keep a backup or move to another device.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "When does a unit count as complete?",
        answer: "Once every activity in it has been answered. Wrong answers are fine and retries are allowed.",
      },
      {
        question: "What are the review gaps after you finish a topic?",
        answer: "3 days, then 7, then 30, each counted from the day you actually review. After the third review the topic is Mastered.",
      },
      {
        question: "Where is your progress stored, and how do you back it up?",
        answer: "Only in this browser. Back it up with Settings → Export.",
      },
    ],
    summary:
      "The course has 7 stages and nothing is locked; topic cards suggest what to do next. Finishing a topic starts a 3, 7, 30 day review cycle, and the Practice area lets you work through full interview problems. All progress lives in this browser, so export it now and then.",
    commonMistakes: [
      "Skipping reviews because the topic 'felt easy' the first time. Recall fades fastest in the first few days.",
      "Making a token attempt just to unlock the reference solution, which hides what you'd actually get stuck on.",
      "Never exporting a backup, then clearing browser data or switching devices.",
    ],
    applicationQuestion: {
      question: "You have an interview in three weeks and haven't started. How would you use the platform?",
      answer:
        "Work through the early stages roughly in the recommended order, a few units a day, and do every review that appears on the dashboard. From the second week, add a Practice problem every couple of days, trying the 45-minute timed mode near the end. Export a backup each week.",
    },
  },
  sources: [],
  status: "draft",
};
