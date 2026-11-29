import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "least-connections",
    term: "Least connections",
    definition: "A load-balancing algorithm that sends each new request to the server currently handling the fewest open connections.",
  },
  {
    id: "layer-4-load-balancer",
    term: "Layer 4 load balancer",
    definition:
      "A load balancer that routes using only network information (IP address and port) without reading the request itself. Fast and protocol-agnostic, but it can't route by URL or header.",
  },
  {
    id: "layer-7-load-balancer",
    term: "Layer 7 load balancer",
    definition:
      "A load balancer that reads the HTTP request (path, headers, cookies) and can route on it, for example sending /api to one pool and /images to another.",
  },
  {
    id: "connection-draining",
    term: "Connection draining",
    definition:
      "Stopping new traffic to a server while letting its in-flight requests finish, so it can be removed (for a deploy or scale-in) without cutting users off.",
  },
];
