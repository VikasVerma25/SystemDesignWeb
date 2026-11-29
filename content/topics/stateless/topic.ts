import type { TopicInput } from "../../schema";

export const stateless: TopicInput = {
  id: "stateless",
  title: "Stateless services",
  stage: 1,
  summary:
    "Why keeping sessions in a web server's memory breaks horizontal scaling, and how a shared session store or signed tokens make servers interchangeable.",
  level: "beginner",
  prerequisites: ["scaling"],
  objectives: [
    "Explain what state is and why in-memory sessions break when there are many servers",
    "Tell which local data is safe to keep on a server and which must be shared",
    "Compare a shared session store with signed tokens (JWT), including the revocation trade-off",
    "Describe how stateless servers enable autoscaling, failover and easy deploys",
  ],
  glossary: ["stateless", "session", "sticky-session", "session-store", "jwt", "autoscaling", "redis", "horizontal-scaling"],
  units: [
    {
      id: "where-state-lives",
      title: "What state is and where it lives",
      estimatedMinutes: 7,
      takeaways: [
        "State is anything a server remembers between requests, such as sessions, carts and uploaded files.",
        "Keeping it in one server's memory breaks as soon as requests can reach other servers, or that server restarts.",
        "Sticky sessions hide the problem but don't fix it; data safe to lose and rebuild (read-only caches, temporary files) can stay local.",
      ],
      interviewRelevance:
        "When you scale the web tier horizontally, interviewers expect you to say 'the servers are stateless, sessions live in X'. Missing this is a common gap.",
      activities: [
        {
          id: "logged-out",
          type: "predict-reveal",
          prompt:
            "Sessions are stored in each web server's memory. A round-robin load balancer sits in front of four servers. A user logs in (handled by server 1), then clicks to their account page. What's most likely?",
          hints: [
            "Where was the session written, and which server handles the next request?",
            "With round robin across four servers, how likely is the next request to reach server 1 again?",
          ],
          solution:
            "Round robin sends the next request to a different server most of the time (about 3 times in 4 with four servers and evenly spread traffic). That server has no record of the session, so it treats the user as logged out. The fix is to move sessions out of server memory.",
          options: [
            {
              id: "works",
              text: "The account page loads normally.",
              correct: false,
              explanation: "Only if the request happens to land on server 1 again, which round robin makes unlikely.",
            },
            {
              id: "logged-out",
              text: "They are probably asked to log in again.",
              correct: true,
              explanation: "Right: the next request most likely reaches a server that never saw the session.",
            },
            {
              id: "lb-forwards",
              text: "The load balancer notices the session and forwards to server 1.",
              correct: false,
              explanation: "Only if sticky sessions are configured. A plain round-robin balancer doesn't track sessions.",
            },
          ],
          reveal:
            "Most of the time the user appears logged out, at random. That randomness is what makes this bug confusing in production. Sticky sessions would hide it, but a shared session store or signed tokens fix it.",
        },
        {
          id: "state-or-not",
          type: "multi-select",
          prompt: "Which of these must be moved off the individual web servers before you can add and remove servers freely? Select all that apply.",
          hints: [
            "Ask of each one: if this server vanished right now, would a user lose something?",
            "Data that can be reloaded from a shared source is safe to keep locally.",
          ],
          solution:
            "Login sessions, shopping carts, and uploads saved to local disk awaiting processing would all be lost if the server vanished, so they must live in shared storage. A read-only copy of the product catalogue can be reloaded from the database, and a temporary file used within one request is gone by the time it matters.",
          options: [
            { id: "sessions", text: "Logged-in users' sessions", correct: true, explanation: "Yes: losing them logs users out." },
            { id: "carts", text: "Shopping carts kept in memory", correct: true, explanation: "Yes: users would lose their carts." },
            {
              id: "catalogue",
              text: "A read-only cached copy of the product catalogue",
              correct: false,
              explanation: "Safe locally: it can be reloaded from the database, and every server can hold its own copy.",
            },
            {
              id: "uploads",
              text: "Uploaded photos saved on local disk, waiting to be resized later",
              correct: true,
              explanation: "Yes: if the server goes, the uploads go with it. Store them in shared object storage.",
            },
            {
              id: "temp",
              text: "A temporary file created and deleted within a single request",
              correct: false,
              explanation: "Safe: nothing outlives the request, so no later request depends on it.",
            },
          ],
        },
        {
          id: "scale-in-flaw",
          type: "spot-the-flaw",
          scenario:
            "A shop runs 4 web servers during the day and autoscales to 12 in the evening peak, then back to 4 at midnight. Carts are stored in each server's memory, and the load balancer uses sticky sessions so each user always returns to the same server.",
          prompt: "What goes wrong?",
          hints: [
            "Sticky sessions solve the routing problem. What happens to the servers themselves?",
            "Think about midnight, when 8 servers are removed.",
          ],
          solution:
            "Sticky sessions keep each user on their server, but when autoscaling removes 8 servers at midnight, every cart held in their memory disappears. Users on those servers also lose their logins. The fix is to keep carts and sessions in a shared store so any server can be removed safely.",
          options: [
            {
              id: "too-many",
              text: "12 servers is too many for an evening peak.",
              correct: false,
              explanation: "We don't know the traffic. Autoscaling to match demand is sensible.",
            },
            {
              id: "sticky-slow",
              text: "Sticky sessions make every request slower.",
              correct: false,
              explanation: "Stickiness adds negligible routing cost. Its problems are uneven load and data loss, not speed.",
            },
            {
              id: "lose-carts",
              text: "When servers are removed at midnight, the carts in their memory are lost.",
              correct: true,
              explanation: "Right: sticky sessions don't protect data on a server that's shut down.",
            },
          ],
        },
      ],
    },
    {
      id: "moving-state-out",
      title: "Moving state out: session stores and tokens",
      estimatedMinutes: 8,
      takeaways: [
        "A shared session store makes revocation easy but adds a lookup per request and a critical dependency that must be replicated.",
        "Signed tokens (JWT) need no lookup, but can't easily be revoked before they expire; short expiry plus refresh tokens is the usual compromise.",
        "Stateless servers make autoscaling, failover and deploys routine; the state still exists, in shared components built to hold it.",
      ],
      interviewRelevance:
        "'How do you handle sessions with many servers?' and 'How would you log a user out everywhere?' are frequent follow-ups. Naming both options and the revocation trade-off is a strong answer.",
      activities: [
        {
          id: "approach-match",
          type: "match",
          prompt: "Match each property to the session approach it describes.",
          hints: [
            "One approach stores session data on the server side; the other puts it in the client's hands.",
            "Which approach needs a lookup on every request, and which can't easily be cancelled?",
          ],
          solution:
            "Shared session store: logout is just deleting a record, but every request needs a lookup. JWT: servers verify a signature locally with no lookup, but a token stays valid until it expires. Sticky sessions: users are pinned to one server and lose data if it dies. Access plus refresh tokens: short-lived tokens limit how long a stolen one works, and revoking the refresh token stops new ones being issued.",
          pairs: [
            { left: "Logging a user out means deleting one record, at the cost of a lookup per request", right: "Shared session store" },
            { left: "Servers verify a signature with no lookup, but it stays valid until it expires", right: "Signed token (JWT)" },
            { left: "A user's data is lost if their server dies", right: "Sticky sessions with in-memory state" },
            { left: "Access lasts minutes; a revocable credential issues new access", right: "Short-lived access token plus refresh token" },
          ],
        },
        {
          id: "revoke-answer",
          type: "short-answer",
          prompt:
            "Your API uses JWTs that expire after 24 hours. A user reports their phone stolen and clicks 'log out of all devices'. Explain the problem and propose a design that makes this work, with its trade-off.",
          hints: [
            "Servers trust any token with a valid signature. What stops the stolen token from working?",
            "Think about making tokens short-lived and having something that can be revoked centrally.",
          ],
          solution:
            "A signed token stays valid until it expires, so the thief can keep using it for up to 24 hours. Shorten access tokens (e.g. 15 minutes) and pair them with refresh tokens stored server-side; revoking the refresh tokens stops new access tokens being issued. For instant revocation, add a deny list of token ids checked on each request, accepting a small shared lookup.",
          rubric: [
            "Explains that a JWT stays valid until expiry because servers don't look it up",
            "Proposes short-lived access tokens with server-side refresh tokens that can be revoked",
            "Mentions a deny list (or a session store) for immediate revocation",
            "States the trade-off: faster revocation brings back a shared lookup",
          ],
          modelAnswer:
            "Because servers accept any token with a valid signature and never check a central record, the stolen phone's token keeps working until it expires, up to 24 hours. I'd shorten access tokens to about 15 minutes and issue a refresh token stored in a database. 'Log out everywhere' revokes all of the user's refresh tokens, so the thief loses access within 15 minutes at most. If that's still too slow (say for a bank), I'd keep a small deny list of revoked token ids in Redis and check it on every request, or simply use server-side sessions. The trade-off is that faster revocation means a shared lookup again, which costs latency and adds a dependency.",
        },
        {
          id: "stateless-benefit",
          type: "mcq",
          prompt: "Your web tier is now fully stateless, with sessions in a replicated session store. Which of these has become simple that wasn't before?",
          hints: [
            "What used to happen to users when a server was removed?",
            "Statelessness affects the web servers, not the shared stores behind them.",
          ],
          solution:
            "With no user data on the web servers, they can be added and removed freely, so autoscaling and rolling deploys no longer log anyone out. The session store and database still need their own scaling, and statelessness doesn't remove the need for a load balancer.",
          options: [
            {
              id: "no-db",
              text: "You no longer need to scale the database.",
              correct: false,
              explanation: "The data moved to shared stores. They still need scaling and redundancy.",
            },
            {
              id: "no-lb",
              text: "You no longer need a load balancer.",
              correct: false,
              explanation: "You still need something to spread requests across servers. Statelessness just lets it pick any server.",
            },
            {
              id: "autoscale",
              text: "Adding and removing web servers at any time without logging users out.",
              correct: true,
              explanation: "Right: any server can handle any request, so servers are interchangeable.",
            },
            {
              id: "no-failures",
              text: "Server crashes no longer cause any failed requests.",
              correct: false,
              explanation: "Requests in flight on a crashing server can still fail. What changes is that the user's next request works on another server.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why do in-memory sessions break when you add servers behind a load balancer?",
        answer: "A user's next request may reach a server that never saw their session, so they appear logged out; sessions are also lost when a server restarts or is removed.",
      },
      {
        question: "What's the main trade-off between a shared session store and JWTs?",
        answer: "A session store makes revocation easy but needs a lookup per request; JWTs need no lookup but stay valid until they expire.",
      },
      {
        question: "Name two things stateless servers make easier.",
        answer: "Autoscaling (adding and removing servers freely), failover after a crash, rolling deploys, and even load balancing.",
      },
    ],
    summary:
      "State kept in a web server's memory ties users to that server and is lost when it goes away. Moving sessions to a shared store or into signed tokens makes servers interchangeable, which unlocks autoscaling, failover and easy deploys. The store gives easy revocation at the cost of a lookup; tokens skip the lookup but are hard to revoke early.",
    commonMistakes: [
      "Using sticky sessions as the permanent fix for in-memory state.",
      "Claiming JWT logout is instant, without short expiry, refresh tokens or a deny list.",
      "Thinking 'stateless' means the system stores no data at all.",
    ],
    applicationQuestion: {
      question:
        "A chat app stores which room each user is viewing in the web server's memory and wants to autoscale. What would you change, and what new dependency do you introduce?",
      answer:
        "Move that per-user data to a shared store such as Redis (or the database) so any server can serve any user. The store becomes a critical dependency, so it must be replicated and monitored; long-lived connections also need a way to route messages to whichever server holds them.",
    },
  },
  sources: [{ title: "system-design-notes: Scaling", url: "https://github.com/liquidslr/system-design-notes/tree/main/01.%20Scaling" }],
  status: "draft",
};
