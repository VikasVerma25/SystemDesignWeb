import type { TopicInput } from "../../schema";

const SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/15.%20Google%20Drive";

export const googleDrive: TopicInput = {
  id: "google-drive",
  title: "Google Drive",
  stage: 4,
  summary:
    "Design a file sync service: upload and download, block-level sync that sends only what changed, a strongly consistent metadata store, conflict handling, and notifying a user's other devices.",
  level: "advanced",
  prerequisites: ["object-storage"],
  objectives: [
    "Scope a file sync service and estimate its traffic",
    "Sketch the high-level design: block servers, object storage, metadata database and notification service",
    "Explain block-level sync, deduplication and compression and how they save bandwidth and storage",
    "Handle sync conflicts and keep a user's devices up to date with long polling",
  ],
  glossary: ["block-level-sync", "deduplication", "object-storage", "cache", "transaction", "qps", "dau"],
  units: [
    {
      id: "scope-and-design",
      title: "Requirements and high-level design",
      estimatedMinutes: 9,
      takeaways: [
        "Core features: upload, download, sync across devices, revision history and sharing; reliability and strong consistency matter most.",
        "Files are split into blocks by block servers and stored in object storage; file information lives in a separate metadata database.",
        "When two devices edit the same file, the first change processed wins and the other becomes a conflict copy for the user to resolve.",
      ],
      interviewRelevance:
        "Google Drive (or Dropbox) is a common interview question. Interviewers expect you to separate metadata from file data and to explain what happens when two devices edit the same file.",
      activities: [
        {
          id: "upload-qps",
          type: "estimate",
          prompt: "Estimate the average number of file uploads per second.",
          answer: 230,
          unit: "uploads per second",
          tolerance: 0.2,
          assumptions: [
            "10 million daily active users.",
            "Each active user uploads 2 files a day on average.",
            "Uploads are spread evenly over the 86,400 seconds in a day.",
          ],
          hints: [
            "Start with the total uploads per day.",
            "10,000,000 × 2 = 20,000,000 uploads a day. Divide by 86,400.",
          ],
          solution:
            "20,000,000 ÷ 86,400 ≈ 231 uploads per second on average. Traffic isn't flat, so plan for a peak of roughly twice that, about 460 per second.",
        },
        {
          id: "conflict-mcq",
          type: "mcq",
          prompt:
            "Alice edits report.docx on her laptop while offline. Bob edits the same file on his phone and syncs first. Alice reconnects. What does a typical sync service do?",
          hints: [
            "The server processes changes in the order it receives them.",
            "Silently throwing away either person's work is the worst outcome.",
          ],
          solution:
            "Bob's version reached the server first, so it becomes the current version. Alice's change is based on an older version, so the service detects the conflict and saves her edit as a separate conflict copy, letting the users merge or choose. Nothing is silently lost.",
          options: [
            {
              id: "last-wins",
              text: "Alice's version overwrites Bob's because it arrived last.",
              correct: false,
              explanation: "Last-write-wins would silently delete Bob's work. File sync services avoid that.",
            },
            {
              id: "merge",
              text: "The server automatically merges the two documents line by line.",
              correct: false,
              explanation: "Automatic merging of arbitrary files (images, spreadsheets) isn't reliable. Real-time co-editing tools do it with special algorithms, but basic file sync doesn't.",
            },
            {
              id: "conflict-copy",
              text: "Bob's version stays current and Alice's edit is saved as a conflict copy for them to resolve.",
              correct: true,
              explanation: "Right: first processed wins, and the later change is kept separately rather than lost.",
            },
          ],
        },
      ],
    },
    {
      id: "sync-deep-dive",
      title: "Block sync, consistency and notifications",
      estimatedMinutes: 10,
      takeaways: [
        "Block-level sync uploads only changed blocks; deduplication stores identical blocks once; compression and encryption are applied per block.",
        "The metadata database must be strongly consistent (relational with transactions is a natural fit), and caches must be invalidated on every write.",
        "A notification service, typically long polling, tells a user's other devices to fetch the latest metadata and changed blocks.",
      ],
      interviewRelevance:
        "The deep dive is about bandwidth, storage and consistency. Explaining block-level sync with concrete numbers and justifying long polling are the parts interviewers probe most.",
      activities: [
        {
          id: "block-estimate",
          type: "estimate",
          prompt: "How much data does the client upload after the edit?",
          answer: 4,
          unit: "MB",
          tolerance: 0.25,
          assumptions: [
            "A 100 MB file is split into fixed 4 MB blocks (25 blocks).",
            "The user edits a few bytes that fall inside one block.",
            "The edit doesn't shift data into other blocks.",
            "Ignore compression and metadata.",
          ],
          hints: [
            "With block-level sync, which blocks need to be sent?",
            "Only the block whose hash changed: one block of 4 MB.",
          ],
          solution:
            "The client recomputes the hash of each block and finds that only one changed, so it uploads 4 MB instead of 100 MB, a 96% saving. (If an edit inserts bytes and shifts everything after it, fixed blocks would all change; smarter content-defined chunking avoids that.)",
        },
        {
          id: "notify-choice",
          type: "mcq",
          prompt: "Why do many designs use long polling rather than WebSockets to tell a device that a file changed?",
          hints: [
            "Which direction do notifications travel, and how often do they happen for a typical user?",
            "WebSockets shine when both sides send frequent messages, as in chat.",
          ],
          solution:
            "File change notifications are infrequent and only flow from server to client. Long polling (the client holds a request open until there's news or a timeout, then reconnects) handles that simply over plain HTTP. WebSockets would also work, but their two-way, always-on channel is more than this use case needs.",
          options: [
            {
              id: "one-way",
              text: "Notifications are infrequent and one-way (server to client), which long polling handles simply.",
              correct: true,
              explanation: "Yes. It's a fit-for-purpose choice, not the only valid one.",
            },
            {
              id: "faster",
              text: "Long polling has lower latency than WebSockets.",
              correct: false,
              explanation: "WebSockets usually have equal or lower latency. The argument is simplicity, not speed.",
            },
            {
              id: "carries-files",
              text: "Long polling responses carry the changed file blocks directly.",
              correct: false,
              explanation: "The notification only says 'something changed'. The client then fetches metadata and blocks separately.",
            },
          ],
        },
        {
          id: "storage-savings",
          type: "multi-select",
          prompt: "Which techniques reduce how much storage a file sync service uses, or what that storage costs? Select all that apply.",
          hints: [
            "Some techniques avoid storing the same bytes twice; others limit how long old bytes are kept.",
            "One option makes reads faster but adds storage rather than saving it.",
          ],
          solution:
            "Deduplicating identical blocks, capping the number of stored revisions (or thinning old ones), and moving rarely accessed data to cheaper cold storage all save space or money. Adding replicas of the metadata cache improves read speed but adds storage.",
          options: [
            { id: "dedupe", text: "Deduplicating identical blocks by their content hash", correct: true, explanation: "Identical blocks, across versions or users, are stored once." },
            { id: "versions", text: "Limiting the number of revisions kept per file", correct: true, explanation: "Old versions can be capped or thinned out over time." },
            { id: "cold", text: "Moving files nobody has opened for months to cold storage", correct: true, explanation: "Cold storage is much cheaper per GB, at the cost of slower access." },
            {
              id: "cache-replicas",
              text: "Adding more replicas of the metadata cache",
              correct: false,
              explanation: "That speeds up reads and improves availability, but it uses more memory, not less.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "What is block-level sync and why use it?",
        answer:
          "Files are split into blocks; after a change, only blocks whose hash changed are uploaded. It saves bandwidth and time, especially for large files with small edits.",
      },
      {
        question: "Why must the metadata database be strongly consistent?",
        answer:
          "Different devices must never see different versions of a file's block list, or they could download a mix of old and new blocks or overwrite each other's changes. A relational database is a natural fit, because a transaction updates a file's version and its block list together.",
      },
      {
        question: "How are a user's other devices told about a change?",
        answer:
          "A notification service, often using long polling: each device holds a request open; when a change happens the server responds, and the device fetches the new metadata and changed blocks.",
      },
    ],
    summary:
      "A file sync service stores file data as blocks in object storage and keeps file information in a strongly consistent metadata database with a cache. Block-level sync, deduplication and compression cut bandwidth and storage. Conflicts are handled by letting the first processed change win and saving the other as a conflict copy, and a long-polling notification service keeps other devices in step.",
    commonMistakes: [
      "Re-uploading the whole file on every change.",
      "Choosing an eventually consistent store for metadata without explaining how conflicting versions are prevented.",
      "Silently overwriting one user's edit when two devices conflict.",
      "Pushing file contents through the notification channel instead of just a change signal.",
    ],
    applicationQuestion: {
      question:
        "A user's laptop is offline for a week while their phone makes many changes. What happens when the laptop reconnects?",
      answer:
        "The laptop asks the metadata service for changes since its last known version, downloads only the blocks it doesn't have, and rebuilds the files. Any files it changed offline that were also changed elsewhere become conflict copies. Changes the server couldn't deliver while it was offline were held for it (for example in an offline backup queue) so nothing is missed.",
    },
  },
  sources: [{ title: "system-design-notes: Google Drive", url: SOURCE }],
  status: "draft",
};
