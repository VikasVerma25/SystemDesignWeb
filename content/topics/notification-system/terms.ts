import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "push-notification",
    term: "Push notification",
    definition:
      "A message that appears on a phone or desktop even when the app isn't open. Your servers can't reach devices directly; they hand the message to the platform's push service (APNs for Apple, FCM for Android), which delivers it.",
  },
  {
    id: "device-token",
    term: "Device token",
    definition:
      "An identifier the push service issues for one app on one device. Your servers store it per user and include it when asking the push service to deliver a notification. Tokens can change or expire.",
  },
];
