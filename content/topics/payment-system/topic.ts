import type { TopicInput } from "../../schema";

const PAY_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/26.%20Payment%20System";

export const paymentSystem: TopicInput = {
  id: "payment-system",
  title: "Payment system",
  stage: 5,
  summary:
    "Design the backend that takes money from buyers through a payment provider, records it in a double-entry ledger, reconciles with the provider, and never charges anyone twice.",
  level: "advanced",
  optional: true,
  prerequisites: ["consistency", "apis-http"],
  objectives: [
    "Walk through a pay-in flow: payment service, payment executor, PSP and hosted payment page",
    "Record money movements with a double-entry ledger and explain why it's append-only",
    "Explain reconciliation against PSP settlement files and what to do with mismatches",
    "Make payments safe to retry with idempotency keys, backoff and clear handling of timeouts",
  ],
  glossary: ["psp", "ledger", "double-entry-bookkeeping", "reconciliation", "idempotency-key", "pci-dss", "idempotent", "transaction", "api"],
  units: [
    {
      id: "pay-in-flow",
      title: "Requirements and the pay-in flow",
      estimatedMinutes: 9,
      takeaways: [
        "A payment system's hard part is correctness, not throughput: around 12 payments per second is typical even for large shops.",
        "The payment service records intent, the payment executor talks to the PSP, and the wallet and ledger record the result.",
        "A hosted payment page keeps raw card numbers off your servers, which shrinks your PCI DSS burden dramatically.",
      ],
      interviewRelevance:
        "Interviewers expect you to name the components of a pay-in flow and to say early that correctness beats raw speed for money.",
      activities: [
        {
          id: "pay-tps-estimate",
          type: "estimate",
          prompt: "An online marketplace processes 1 million payments a day. Roughly how many payments per second is that on average?",
          answer: 12,
          unit: "payments per second",
          tolerance: 0.3,
          assumptions: ["1,000,000 payments per day, spread evenly.", "A day has 86,400 seconds.", "Ignore peaks for the average."],
          hints: ["Divide daily volume by the seconds in a day.", "1,000,000 ÷ 86,400 is a little over 10."],
          solution:
            "1,000,000 ÷ 86,400 ≈ 11.6, so about 12 payments per second. Even with a 10× peak, that's around 120 per second, which one ordinary database handles. The lesson: a payment system isn't hard because of load; it's hard because every cent must be right.",
        },
        {
          id: "pay-flow-order",
          type: "order-steps",
          prompt: "Put the steps of a pay-in using a PSP's hosted payment page in order.",
          hints: [
            "Your system records what it intends to do before talking to anyone outside.",
            "The wallet and ledger are updated only once the money has actually moved.",
          ],
          solution:
            "Record the payment order first, so there's a durable trace even if later steps fail. Register it with the PSP to get a token, then show the PSP's hosted page so the card details go straight to the PSP. The PSP charges the card and redirects the user, then confirms the final status by webhook. Only then does the payment service mark success and update the wallet and ledger.",
          steps: [
            "The user clicks 'Place order'; the payment service saves a payment order with a unique id and status 'not started'.",
            "The payment executor registers the payment with the PSP (amount, currency, unique id) and receives a token.",
            "The checkout shows the PSP's hosted payment page for that token; the user enters card details there.",
            "The PSP charges the card and redirects the user back to the shop's result page.",
            "The PSP sends a webhook to the payment service with the final payment status.",
            "The payment service marks the order successful and updates the seller's wallet and the ledger.",
          ],
        },
        {
          id: "pay-card-storage",
          type: "mcq",
          prompt: "A start-up wants to store customers' card numbers in its own database so checkout is one click. What's the best advice?",
          hints: [
            "Storing raw card numbers brings strict compliance rules with it.",
            "PSPs can remember a card for you and give you a reference to it.",
          ],
          solution:
            "Let the PSP store the card and keep only the token it returns. Storing raw card numbers puts the whole system in scope for PCI DSS audits and makes you a target for breaches. A token gives the same one-click experience without the risk.",
          options: [
            {
              id: "encrypt",
              text: "Store them, but encrypted, and they're compliant.",
              correct: false,
              explanation: "Encryption is required but not sufficient: you'd still be storing card data, with the full PCI DSS scope and breach risk.",
            },
            {
              id: "browser",
              text: "Store them in the customer's browser local storage instead.",
              correct: false,
              explanation: "That's insecure: any script on the page could read them, and it doesn't work across devices.",
            },
            {
              id: "token",
              text: "Let the PSP store the card and keep only the token it returns.",
              correct: true,
              explanation: "Yes. The PSP holds the sensitive data; you keep a reference that's useless to a thief outside your PSP account.",
            },
          ],
        },
      ],
    },
    {
      id: "ledger-and-reconciliation",
      title: "Ledger, wallet and reconciliation",
      estimatedMinutes: 8,
      takeaways: [
        "Double-entry bookkeeping records every movement as an equal debit and credit, so all entries always sum to zero.",
        "The ledger is append-only: corrections are new entries, which keeps a full audit trail.",
        "Reconciliation compares your records with the PSP's settlement file; mismatches are fixed automatically or sent for manual review.",
      ],
      interviewRelevance:
        "Mentioning a double-entry ledger and nightly reconciliation signals that you understand how real money systems catch their own mistakes.",
      activities: [
        {
          id: "pay-double-entry",
          type: "mcq",
          prompt: "A buyer pays £50 for a seller's item. Which pair of ledger entries follows double-entry bookkeeping?",
          hints: [
            "Each movement appears twice: once leaving an account, once arriving in another.",
            "The two entries must cancel out exactly.",
          ],
          solution:
            "Debit the buyer £50 and credit the seller £50. The two entries are equal and opposite, so the ledger still sums to zero. Any entry without a matching opposite would make the sum non-zero, which is how bugs are spotted.",
          options: [
            { id: "credit-only", text: "Credit the seller £50.", correct: false, explanation: "That's single-entry: money appears from nowhere and the ledger no longer sums to zero." },
            { id: "debit-credit", text: "Debit the buyer £50 and credit the seller £50.", correct: true, explanation: "Correct: equal and opposite entries, so the total stays at zero." },
            { id: "both-debit", text: "Debit the buyer £50 and debit the seller £50.", correct: false, explanation: "Both sides lose money, so £100 disappears and the books don't balance." },
          ],
        },
        {
          id: "pay-recon-match",
          type: "match",
          prompt: "Match each reconciliation finding to a sensible response.",
          hints: [
            "Some mismatches are known patterns and can be fixed by code; others need a person.",
            "Timing differences often resolve themselves in the next file.",
          ],
          solution:
            "A payment the PSP settled that you marked failed means money moved: fix your records with a correcting entry. A payment you recorded that's missing from today's file may just be settling tomorrow, so recheck. Amounts that differ with no known cause go to a finance queue for manual review. A known, classified issue such as a fee rounding rule can be corrected automatically.",
          pairs: [
            { left: "PSP settled it, but you marked it failed", right: "Mark it successful and add the missing ledger entries" },
            { left: "You recorded it, but it's missing from today's file", right: "Wait for the next settlement file, then flag it if still missing" },
            { left: "Amounts differ for an unknown reason", right: "Send to a finance team's manual review queue" },
            { left: "A known fee rounding difference", right: "Apply an automatic correcting entry" },
          ],
        },
      ],
    },
    {
      id: "reliable-payments",
      title: "Retries, idempotency and failures",
      estimatedMinutes: 9,
      takeaways: [
        "Networks give at-least-once delivery at best; idempotency keys turn retries into effectively exactly-once processing.",
        "Retry transient failures with exponential backoff and jitter; send repeatedly failing work to a dead-letter queue.",
        "A timeout means 'unknown', not 'failed': ask the PSP for the status before charging again.",
      ],
      interviewRelevance:
        "'How do you avoid charging a customer twice?' is the most likely deep-dive question in a payment design, and idempotency is the answer they want explained.",
      activities: [
        {
          id: "pay-double-charge",
          type: "spot-the-flaw",
          prompt: "Why do some customers get charged twice?",
          scenario:
            "When a customer clicks 'Pay', the app calls POST /payments. If no response arrives within 5 seconds, the app automatically retries the same call. Each POST /payments creates a new payment and calls the PSP.",
          hints: [
            "A timeout doesn't tell the app whether the first request was processed.",
            "How would the server know the second POST is the same payment as the first?",
          ],
          solution:
            "If the first request reached the server and was charged but the response was slow or lost, the retry creates a second payment. The server has no way to recognise the retry. Fix: the client generates an idempotency key per checkout and sends it with every attempt; the server stores the key with the result (unique constraint) and returns the stored result for repeats. Pass the same key to the PSP too.",
          options: [
            {
              id: "timeout-short",
              text: "The 5-second timeout is too short; a longer one would fix it.",
              correct: false,
              explanation: "A longer timeout makes duplicates rarer, not impossible. A lost response still triggers a retry.",
            },
            {
              id: "no-key",
              text: "Retries can't be told apart from new payments, so a retry after a lost response charges again.",
              correct: true,
              explanation: "Exactly. Without an idempotency key the server treats every POST as new.",
            },
            {
              id: "post",
              text: "It should use GET instead of POST so the request is safe.",
              correct: false,
              explanation: "GET must not change state. Charging a card is a state change; the fix is idempotency, not a different method.",
            },
          ],
        },
        {
          id: "pay-retry-practices",
          type: "multi-select",
          prompt: "Which practices make a payment executor safe to retry? Select all that apply.",
          hints: [
            "Think about duplicates, overload and what happens to work that keeps failing.",
            "One option sounds safe but loses information.",
          ],
          solution:
            "Idempotency keys stop duplicates; exponential backoff with jitter stops retries from hammering a struggling PSP; a dead-letter queue keeps repeatedly failing payments for investigation. Silently dropping failed payments loses track of money and is never acceptable.",
          options: [
            { id: "idem", text: "Send the same idempotency key on every attempt, to both your service and the PSP", correct: true, explanation: "This is what makes a repeat harmless." },
            { id: "backoff", text: "Retry with exponential backoff plus random jitter", correct: true, explanation: "Spreads retries out so a recovering PSP isn't flooded." },
            { id: "dlq", text: "Move payments that fail repeatedly to a dead-letter queue for investigation", correct: true, explanation: "Nothing is lost, and humans or tools can look at the cause." },
            { id: "drop", text: "Drop a payment after three failures to keep queues short", correct: false, explanation: "The customer may have been charged; dropping it hides a real money problem." },
          ],
        },
        {
          id: "pay-timeout-answer",
          type: "short-answer",
          prompt:
            "Your payment executor calls the PSP and the call times out. Explain what state the payment is in and what your system should do next.",
          hints: [
            "Did the charge happen? Can you know from a timeout alone?",
            "PSPs usually let you look up a payment by your own id or idempotency key.",
          ],
          solution:
            "Treat it as unknown. Keep the payment in a pending state, query the PSP for its status using your id, and retry with the same idempotency key only if the PSP has no record. Webhooks and reconciliation will eventually confirm the truth.",
          rubric: [
            "Says the outcome is unknown, not failed",
            "Keeps the payment in a pending or unknown state rather than marking it failed",
            "Queries the PSP for the status, or retries with the same idempotency key",
            "Mentions a backstop: the PSP webhook or nightly reconciliation",
            "Tells the user the payment is processing rather than asking them to pay again",
          ],
          modelAnswer:
            "A timeout only means I didn't hear back; the PSP may or may not have charged the card. I'd keep the payment order as 'pending', not 'failed', and show the user a 'processing' message instead of inviting them to pay again. A background job then asks the PSP for the payment's status using our unique id. If the PSP has it, I record the outcome; if not, I retry with the same idempotency key, so even a race can't create a second charge. The PSP's webhook and the next reconciliation run act as backstops, and anything still unresolved after that goes to a manual queue.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Name the main components of a pay-in flow and what each does.",
        answer:
          "The payment service records the payment and coordinates; the payment executor sends payment orders to the PSP; the PSP moves the money with card networks and banks; the wallet tracks balances; the ledger records every movement with double entries.",
      },
      {
        question: "How does a system achieve effectively exactly-once payment processing over an unreliable network?",
        answer:
          "Retry until success (at-least-once delivery) and make processing idempotent with a unique idempotency key, so duplicate attempts return the original result instead of charging again.",
      },
      {
        question: "What is reconciliation and why is it needed?",
        answer:
          "Regularly comparing your records with the PSP's settlement file. Distributed systems can get out of step (lost webhooks, bugs, timeouts), and reconciliation is the last line of defence that finds and fixes mismatches.",
      },
    ],
    summary:
      "A payment system records intent first, charges through a PSP (ideally via a hosted payment page so card data never touches you), and records results in a wallet and an append-only double-entry ledger. Idempotency keys plus retries with backoff give effectively exactly-once charging; timeouts are treated as unknown. Nightly reconciliation against the PSP's settlement file catches whatever slipped through.",
    commonMistakes: [
      "Retrying payment calls without an idempotency key, causing double charges.",
      "Marking a timed-out payment as failed when it may have succeeded.",
      "Updating a balance column in place with no ledger, so there's no audit trail.",
      "Storing raw card numbers instead of PSP tokens.",
    ],
    applicationQuestion: {
      question: "The PSP's webhook for a successful payment never arrives. How does your system eventually find out the payment succeeded?",
      answer:
        "A background job polls the PSP for payments stuck in 'pending' beyond a threshold, using the payment's unique id. Failing that, the next reconciliation against the settlement file shows the payment as settled, and a correcting update marks it successful and writes the ledger entries.",
    },
  },
  sources: [{ title: "system-design-notes: Payment System", url: PAY_SOURCE }],
  status: "draft",
};
