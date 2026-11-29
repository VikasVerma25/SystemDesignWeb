import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "websocket",
    term: "WebSocket",
    definition:
      "A protocol that keeps one connection open between client and server so either side can send messages at any time. It starts as an ordinary HTTP request and is then 'upgraded'.",
  },
  {
    id: "long-polling",
    term: "Long polling",
    definition:
      "The client asks the server for new data and the server holds the request open until something arrives or a timeout passes. The client then immediately asks again.",
  },
  {
    id: "heartbeat",
    term: "Heartbeat",
    definition:
      "A small 'I'm still here' message sent at a regular interval. If heartbeats stop arriving for longer than a timeout, the sender is treated as gone.",
  },
  {
    id: "service-discovery",
    term: "Service discovery",
    definition:
      "A registry that keeps track of which servers are running and healthy, so clients or other services can find the right one to connect to. ZooKeeper, etcd and Consul are common examples.",
  },
];
