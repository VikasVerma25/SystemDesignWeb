import type { TopicInput } from "../../schema";

const SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/14.%20Youtube";

export const youtube: TopicInput = {
  id: "youtube",
  title: "YouTube",
  stage: 4,
  summary:
    "Design a video platform: direct uploads to object storage, a transcoding pipeline that produces many formats, adaptive streaming through a CDN, and keeping delivery costs and failures under control.",
  level: "advanced",
  prerequisites: ["object-storage", "caching", "queues"],
  objectives: [
    "Scope a video platform and estimate its storage and delivery costs",
    "Design an upload flow using pre-signed URLs and a separate metadata path",
    "Explain transcoding as a DAG of tasks and how adaptive bitrate streaming works",
    "Reduce CDN cost for long-tail content and handle errors in the pipeline",
  ],
  glossary: ["pre-signed-url", "transcoding", "adaptive-bitrate-streaming", "object-storage", "cdn", "cache", "back-of-the-envelope", "dau"],
  units: [
    {
      id: "scope-and-upload",
      title: "Requirements, scale and the upload flow",
      estimatedMinutes: 9,
      takeaways: [
        "Agree scope first: upload and watch videos, several resolutions, many devices, low cost and high availability.",
        "Video bytes go straight from the client to object storage using a pre-signed URL; API servers only handle the small metadata.",
        "Metadata (title, owner, status, URLs) lives in a database with a cache in front, because it's read far more often than written.",
      ],
      interviewRelevance:
        "YouTube is a top-ten interview question. Interviewers expect you to keep heavy video traffic away from your API servers and to estimate storage and CDN cost.",
      activities: [
        {
          id: "storage-estimate",
          type: "estimate",
          prompt: "Estimate how much new video storage is needed per day.",
          answer: 150,
          unit: "TB per day",
          tolerance: 0.2,
          assumptions: [
            "5 million daily active users.",
            "10% of users upload one video per day.",
            "The average upload is 300 MB.",
            "Ignore the extra copies created by transcoding and replication.",
          ],
          hints: [
            "First work out how many videos are uploaded per day.",
            "5,000,000 × 10% = 500,000 videos. Multiply by 300 MB and convert to terabytes (1 TB = 1,000,000 MB).",
          ],
          solution:
            "Uploads per day: 5,000,000 × 0.1 = 500,000. Storage: 500,000 × 300 MB = 150,000,000 MB = 150 TB per day, before transcoded versions and replicas, which can multiply it several times.",
        },
        {
          id: "presigned-mcq",
          type: "mcq",
          prompt: "Why do clients upload video files directly to object storage using a pre-signed URL, rather than through the API servers?",
          hints: [
            "Think about what a 2 GB upload does to an application server's network and memory.",
            "The signed URL controls who may upload, to which key, and for how long.",
          ],
          solution:
            "Video files are huge. Routing them through API servers would tie up their bandwidth and connections for minutes per upload. A pre-signed URL lets the client send bytes straight to object storage, which is built for it, while the API server keeps control by deciding who gets a URL, for which key, and for how long.",
          options: [
            {
              id: "faster-cpu",
              text: "Object storage has faster CPUs, so it transcodes the video during upload.",
              correct: false,
              explanation: "Object storage doesn't transcode. Transcoding happens later in a separate pipeline.",
            },
            {
              id: "no-auth",
              text: "It removes the need for authentication.",
              correct: false,
              explanation: "The opposite: the server authenticates the user before signing a URL, and the URL itself expires and is limited to one object.",
            },
            {
              id: "offload",
              text: "It keeps huge file transfers off the API servers while the server still controls access.",
              correct: true,
              explanation: "Right. The API tier stays small and fast; object storage handles the heavy bytes.",
            },
          ],
        },
      ],
    },
    {
      id: "transcoding-pipeline",
      title: "Transcoding and adaptive streaming",
      estimatedMinutes: 9,
      takeaways: [
        "Raw uploads are transcoded into several resolutions and codecs so every device and network can play them.",
        "Model the pipeline as a DAG: independent tasks (video, audio, thumbnails) run in parallel, dependent ones wait.",
        "Adaptive bitrate streaming splits video into short segments at several qualities so players can switch as bandwidth changes.",
      ],
      interviewRelevance:
        "The transcoding deep dive tests whether you can break a slow job into parallel tasks and connect workers with queues, a pattern used well beyond video.",
      activities: [
        {
          id: "dag-parallel",
          type: "multi-select",
          prompt:
            "A pipeline splits an upload into video, audio and metadata, then: encodes video to 1080p, 720p and 360p; generates thumbnails; encodes audio; and finally merges audio and video. Which tasks can run in parallel with each other? Select all that apply.",
          hints: [
            "A task can run once the inputs it needs exist. Which tasks need each other's output?",
            "Encoding to 720p doesn't need the 1080p version; audio encoding doesn't need any video output.",
          ],
          solution:
            "After the split, the three video encodes, thumbnail generation and audio encoding all depend only on the split output, so they can run at the same time. The final step that merges audio and video waits for both.",
          options: [
            { id: "res", text: "Encoding 1080p, 720p and 360p versions", correct: true, explanation: "Each encode works from the same source and doesn't need the others." },
            { id: "thumb", text: "Generating thumbnails", correct: true, explanation: "Thumbnails only need the source frames." },
            { id: "audio", text: "Encoding the audio track", correct: true, explanation: "Audio is split off early and processed on its own." },
            {
              id: "merge",
              text: "Merging the final audio and video into the output files",
              correct: false,
              explanation: "Merging needs the finished audio and video, so it must wait for them.",
            },
          ],
        },
        {
          id: "abr-predict",
          type: "predict-reveal",
          prompt:
            "A viewer is watching at 1080p on a train. Their bandwidth suddenly drops to a third of what it was for 30 seconds. With adaptive bitrate streaming, what happens?",
          hints: [
            "The video is delivered as short segments, each available at several qualities.",
            "The player measures download speed and chooses the quality of the next segment.",
          ],
          solution:
            "The player notices segments downloading too slowly and requests the next few at a lower quality (say 480p), using the buffer it already has to hide the switch. When bandwidth recovers, it steps back up. Quality dips briefly instead of the video freezing.",
          options: [
            { id: "freeze", text: "The video freezes until bandwidth returns, then continues at 1080p.", correct: false, explanation: "That's what a single fixed-quality file would do. Adaptive streaming avoids it." },
            { id: "switch", text: "The player switches to a lower quality for the next segments, then steps back up later.", correct: true, explanation: "Yes: quality adapts segment by segment." },
            { id: "server", text: "The server re-encodes the video at a lower bitrate for this viewer.", correct: false, explanation: "All qualities were encoded in advance. The client just picks which one to fetch." },
          ],
          reveal:
            "Quality drops for a few segments and playback continues. The player keeps choosing the best quality its measured bandwidth and buffer allow, which is why the same video can look sharp at home and blurry on a train without stopping.",
        },
        {
          id: "pipeline-match",
          type: "match",
          prompt: "Match each part of the transcoding architecture to its job.",
          hints: [
            "One part decides what tasks exist and in which order; another decides which machine runs each.",
            "The preprocessor works on the raw upload before any encoding.",
          ],
          solution:
            "The preprocessor splits the video into chunks (groups of pictures) and reads the DAG config. The DAG scheduler turns the DAG into stages of tasks and puts them on a queue. The resource manager matches tasks to free workers. Task workers run the encoders. Temporary storage keeps intermediate files between stages.",
          pairs: [
            { left: "Preprocessor", right: "Splits the upload into small chunks and loads the DAG config" },
            { left: "DAG scheduler", right: "Breaks the DAG into stages and queues ready tasks" },
            { left: "Resource manager", right: "Assigns each queued task to a suitable free worker" },
            { left: "Task workers", right: "Run the actual encoding, thumbnail or watermark jobs" },
            { left: "Temporary storage", right: "Holds intermediate outputs between pipeline stages" },
          ],
        },
      ],
    },
    {
      id: "cdn-and-failures",
      title: "Delivery cost, safety and errors",
      estimatedMinutes: 8,
      takeaways: [
        "CDNs make playback fast but are usually the biggest cost, so serve popular videos from the CDN and long-tail videos from your own servers.",
        "Protect content with pre-signed URLs, encryption or DRM, and watermarks, depending on the content owner's needs.",
        "Retry recoverable errors (a failed encode) with backoff; stop and report non-recoverable ones (a corrupt or unsupported file).",
      ],
      interviewRelevance:
        "Interviewers like candidates who talk about money. Explaining why not every video belongs on the CDN, and how the pipeline recovers from failures, shows real-world judgement.",
      activities: [
        {
          id: "cdn-flaw",
          type: "spot-the-flaw",
          prompt: "What's the weakness of this delivery plan?",
          scenario:
            "Every transcoded version of every video, including the millions uploaded each day that get fewer than ten views, is pushed to every CDN edge location worldwide as soon as transcoding finishes.",
          hints: [
            "Video views follow a long-tail pattern: a few videos get most of the views.",
            "What are you paying for at the CDN, and who benefits from a copy that is never watched?",
          ],
          solution:
            "Most videos are rarely watched, so copying all of them to every edge pays storage and transfer costs for little benefit. Serve popular videos from the CDN, keep long-tail videos in your own regional storage and video servers, and let the CDN pull a video on demand once it becomes popular.",
          options: [
            {
              id: "slow",
              text: "Playback for popular videos will be slow.",
              correct: false,
              explanation: "Popular videos would be fast; they're at every edge. The issue is cost, not speed.",
            },
            {
              id: "cost",
              text: "It pays CDN storage and transfer for huge numbers of videos that are almost never watched.",
              correct: true,
              explanation: "Yes. Matching delivery to popularity cuts the largest bill in the system.",
            },
            {
              id: "consistency",
              text: "Viewers may see different video titles in different countries.",
              correct: false,
              explanation: "Titles come from the metadata service, not the CDN copy of the video file.",
            },
          ],
        },
        {
          id: "errors-short",
          type: "short-answer",
          prompt:
            "Give one example each of a recoverable and a non-recoverable error in the upload and transcoding pipeline, and say how the system should handle each.",
          hints: [
            "Some failures go away if you try again; others will fail every time.",
            "Think of a worker crashing mid-encode versus a file that isn't really a video.",
          ],
          solution:
            "Recoverable: a worker crashes or an encode times out; put the task back on the queue and retry with backoff, possibly on another worker. Non-recoverable: the file is corrupt or uses an unsupported format; stop the pipeline for that video, mark it failed and tell the uploader.",
          rubric: [
            "Gives a recoverable example (worker crash, timeout, temporary storage error, failed upload chunk)",
            "Handles it with a retry, ideally with backoff and a limit",
            "Gives a non-recoverable example (corrupt file, unsupported format, policy violation)",
            "Handles it by stopping, marking the video failed and informing the user",
          ],
          modelAnswer:
            "A recoverable error is something temporary, like a transcoding worker crashing halfway through a 720p encode. Because tasks sit on a queue, the task can be retried on another worker with exponential backoff, up to a limit, and only then flagged for investigation. Uploads are similar: a failed part of a multipart upload is retried on its own. A non-recoverable error is one that will fail every time, such as a corrupt file or an unsupported format. Retrying wastes compute, so the pipeline stops for that video, sets its status to 'failed' in the metadata database, and shows the uploader a clear error.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why upload videos with pre-signed URLs?",
        answer:
          "So large files go straight to object storage instead of through the API servers, while the server still controls who can upload, to which key and for how long.",
      },
      {
        question: "What is adaptive bitrate streaming?",
        answer:
          "Video is stored as short segments at several qualities; the player measures bandwidth and picks the quality of each next segment, so playback continues when the network slows.",
      },
      {
        question: "How can you cut CDN costs for a video platform?",
        answer:
          "Serve only popular videos from the CDN, serve long-tail videos from your own servers, use regional popularity to decide where to cache, and encode rarely watched videos in fewer formats or on demand.",
      },
    ],
    summary:
      "A video platform separates the heavy path (video bytes to object storage via pre-signed URLs, transcoding, CDN delivery) from the light path (metadata in a cached database). Transcoding runs as a DAG of parallel tasks fed by queues, producing several resolutions for adaptive streaming. The CDN is the main cost, so match delivery to popularity, and design the pipeline to retry temporary failures and report permanent ones.",
    commonMistakes: [
      "Sending video uploads through the application servers.",
      "Storing only the original file and expecting every device to play it.",
      "Putting every video on the CDN regardless of popularity.",
      "Treating every pipeline error the same way instead of separating retryable from permanent failures.",
    ],
    applicationQuestion: {
      question:
        "Your platform launches in a new country where most viewers are on slow mobile networks. What would you change?",
      answer:
        "Make sure low resolutions (for example 240p and 360p) and efficient codecs are always produced, rely on adaptive streaming to start at low quality, and place CDN capacity close to those viewers for regionally popular videos. Consider shorter segments so quality can adjust faster.",
    },
  },
  sources: [{ title: "system-design-notes: YouTube", url: SOURCE }],
  status: "draft",
};
