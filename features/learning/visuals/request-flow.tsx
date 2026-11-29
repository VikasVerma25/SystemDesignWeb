"use client";

import { useId, useState } from "react";
import { type Diagram, type DiagramStep, StepDiagram } from "./step-diagram";

const NODES: Diagram["nodes"] = {
  browser: { x: 70, y: 150, label: "Browser" },
  dns: { x: 70, y: 40, label: "DNS" },
  lb: { x: 260, y: 150, label: "Load balancer" },
  app: { x: 450, y: 150, label: "App server" },
  cache: { x: 640, y: 70, label: "Cache" },
  db: { x: 640, y: 230, label: "Database" },
};

const hop = (from: string, to: string, text: string): DiagramStep => ({ moves: [[from, to]], text });

const START = [
  hop("browser", "dns", "The browser asks DNS: what is the IP address of shop.example.com?"),
  hop("dns", "browser", "DNS answers with the IP address of the load balancer (browsers cache this answer)."),
  hop("browser", "lb", "The browser opens a secure connection and sends the HTTP request: GET /products/42."),
  hop("lb", "app", "The load balancer picks a healthy app server and forwards the request."),
  hop("app", "cache", "The app server first checks the cache for product 42."),
];
const HIT = [hop("cache", "app", "Cache hit: the data is in memory and comes back in about a millisecond.")];
const MISS = [
  hop("cache", "app", "Cache miss: product 42 isn't cached yet."),
  hop("app", "db", "The app server queries the database: slower, because it may read from disk."),
  hop("db", "app", "The database returns the product row."),
  hop("app", "cache", "The app server stores the result in the cache so the next request is a hit."),
];
const END = [
  hop("app", "lb", "The app server builds the HTTP response (200 OK with the product as JSON)."),
  hop("lb", "browser", "The load balancer passes the response back and the browser renders the page."),
];

const diagram = (mode: "hit" | "miss"): Diagram => ({
  label: "Request flow diagram",
  height: 280,
  nodes: NODES,
  edges: [
    ["browser", "dns"],
    ["browser", "lb"],
    ["lb", "app"],
    ["app", "cache"],
    // On a hit the database is skipped.
    mode === "hit" ? ["app", "db", "dashed"] : ["app", "db"],
  ],
  steps: [...START, ...(mode === "hit" ? HIT : MISS), ...END],
});

export function RequestFlow({ initialMode = "miss" }: { initialMode?: "hit" | "miss" }) {
  const uid = useId();
  const [mode, setMode] = useState(initialMode);

  // key={mode} restarts the walkthrough at step 1 when the scenario changes.
  return (
    <StepDiagram key={mode} diagram={diagram(mode)}>
      <fieldset className="mb-3 flex flex-wrap items-center gap-4 text-sm">
        <legend className="sr-only">Cache scenario</legend>
        {(["miss", "hit"] as const).map((m) => (
          <label key={m} className="flex items-center gap-2">
            <input type="radio" name={`${uid}-mode`} checked={mode === m} onChange={() => setMode(m)} className="accent-primary" />
            {m === "miss" ? "Cache miss (first visit)" : "Cache hit (data already cached)"}
          </label>
        ))}
      </fieldset>
    </StepDiagram>
  );
}
