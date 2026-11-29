"use client";

import { Server, ServerOff } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { scalingStats, SERVER_RPS, VERTICAL_SIZES } from "./models";
import { Slider, Stat } from "./token-bucket";

type Props = Partial<Record<"traffic" | "servers", number>>;

/** Vertical vs horizontal scaling, with failure injection. */
export function ScalingSim({ traffic: initialTraffic = 3500, servers: initialServers = 4 }: Props) {
  const uid = useId();
  const [mode, setMode] = useState<"vertical" | "horizontal">("vertical");
  const [size, setSize] = useState<(typeof VERTICAL_SIZES)[number]>(4);
  const [servers, setServers] = useState(initialServers);
  const [traffic, setTraffic] = useState(initialTraffic);
  const [failed, setFailed] = useState(false);
  const s = scalingStats({ mode, size, servers, traffic, failed });
  const boxes = mode === "vertical" ? 1 : servers;

  return (
    <figure className="my-6 rounded-xl border bg-background p-4 sm:p-5" aria-label="Scaling simulation">
      <fieldset className="mb-4 flex flex-wrap gap-4 text-sm">
        <legend className="sr-only">Scaling approach</legend>
        {(["vertical", "horizontal"] as const).map((m) => (
          <label key={m} className="flex items-center gap-2">
            <input
              type="radio"
              name={`${uid}-mode`}
              checked={mode === m}
              onChange={() => {
                setMode(m);
                setFailed(false);
              }}
              className="accent-primary"
            />
            {m === "vertical" ? "Vertical: one bigger server" : "Horizontal: more servers"}
          </label>
        ))}
      </fieldset>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="grid content-start gap-4">
          {mode === "vertical" ? (
            <Slider
              label="Server size"
              unit={`× (${size * SERVER_RPS} req/s)`}
              min={0}
              max={VERTICAL_SIZES.length - 1}
              step={1}
              value={VERTICAL_SIZES.indexOf(size)}
              onChange={(i) => setSize(VERTICAL_SIZES[i])}
            />
          ) : (
            <Slider label="Servers" unit={`(${servers * SERVER_RPS} req/s)`} min={1} max={8} step={1} value={servers} onChange={setServers} />
          )}
          <Slider label="Incoming traffic" unit="req/s" min={500} max={8000} step={500} value={traffic} onChange={setTraffic} />
          <div>
            <Button size="sm" variant={failed ? "outline" : "destructive"} onClick={() => setFailed(!failed)} aria-pressed={failed}>
              {failed ? "Repair the server" : "Fail a server"}
            </Button>
          </div>
        </div>

        <div className="grid content-start gap-3 text-sm">
          <div className="flex flex-wrap gap-2" aria-hidden>
            {Array.from({ length: boxes }, (_, i) => {
              const down = failed && i === 0;
              const Icon = down ? ServerOff : Server;
              return (
                <span
                  key={i}
                  className={cn(
                    "grid place-items-center rounded-lg border",
                    mode === "vertical" ? "size-20" : "size-12",
                    down ? "border-red-500 bg-red-500/10 text-red-600" : "border-primary/50 bg-primary/10 text-primary",
                  )}
                >
                  <Icon className={mode === "vertical" ? "size-9" : "size-6"} />
                </span>
              );
            })}
          </div>
          <dl className="grid grid-cols-2 gap-2">
            <Stat label="Capacity" value={`${s.capacity.toLocaleString("en-US")} req/s`} />
            <Stat label="Relative cost" value={`${s.relativeCost}×`} />
            <Stat label="Served" value={s.served.toLocaleString("en-US")} className="text-emerald-700 dark:text-emerald-400" />
            <Stat label="Dropped" value={s.dropped.toLocaleString("en-US")} className={s.dropped ? "text-red-700 dark:text-red-400" : undefined} />
          </dl>
          <p className="text-sm" aria-live="polite">
            {s.dropped === 0
              ? "All traffic is served."
              : s.capacity === 0
                ? "Total outage: the only server is down."
                : `${Math.round((s.dropped / traffic) * 100)}% of requests are dropped.`}
          </p>
        </div>
      </div>
      <figcaption className="mt-4 border-t pt-3 text-sm text-muted-foreground">
        Assumptions for illustration: a standard server handles {SERVER_RPS.toLocaleString("en-US")} req/s, and bigger machines cost
        disproportionately more. Try failing a server in each mode.
      </figcaption>
    </figure>
  );
}
