"use client";

import { useState } from "react";
import { cacheStats } from "./models";
import { Slider, Stat } from "./token-bucket";

type Props = Partial<Record<"hitRatio" | "cacheMs" | "dbMs" | "qps", number>>;

/** Cache-aside calculator: how hit ratio changes average latency and database load. */
export function CacheSim({ hitRatio = 0.8, cacheMs = 1, dbMs = 20, qps = 10_000 }: Props) {
  const [h, setH] = useState(Math.round(hitRatio * 100));
  const [c, setC] = useState(cacheMs);
  const [d, setD] = useState(dbMs);
  const s = cacheStats({ hitRatio: h / 100, cacheMs: c, dbMs: d, qps });
  const noCache = d;

  return (
    <figure className="my-6 rounded-xl border bg-background p-4 sm:p-5" aria-label="Cache hit ratio calculator">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="grid gap-4">
          <Slider label="Cache hit ratio" unit="%" min={0} max={100} step={5} value={h} onChange={setH} />
          <Slider label="Cache read time" unit="ms" min={0.5} max={5} step={0.5} value={c} onChange={setC} />
          <Slider label="Database read time" unit="ms" min={5} max={100} step={5} value={d} onChange={setD} />
        </div>
        <div className="grid content-start gap-3 text-sm">
          <dl className="grid grid-cols-2 gap-2">
            <Stat label="Average read time" value={`${s.avgLatencyMs.toFixed(1)} ms`} />
            <Stat label="Without a cache" value={`${noCache} ms`} />
            <Stat label={`DB reads/s (of ${qps.toLocaleString("en-US")})`} value={Math.round(s.dbQps).toLocaleString("en-US")} />
            <Stat label="DB load saved" value={`${h}%`} />
          </dl>
          {/* Stacked bar: share of requests served from cache vs database. */}
          <div className="flex h-4 overflow-hidden rounded-full border" aria-hidden>
            <div className="bg-emerald-600" style={{ width: `${h}%` }} />
            <div className="bg-amber-500" style={{ width: `${100 - h}%` }} />
          </div>
          <p className="text-xs text-muted-foreground">
            Green: served from cache. Amber: misses that also hit the database.
          </p>
        </div>
      </div>
      <figcaption className="mt-4 border-t pt-3 text-sm text-muted-foreground">
        Every read checks the cache first. A miss also reads the database, so: average = cache time + miss ratio × database time.
        Numbers are illustrative assumptions you can change.
      </figcaption>
    </figure>
  );
}
