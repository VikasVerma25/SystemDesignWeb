"use client";

import { Plus, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { ComponentKind, type ArchitectureDiagram as Diagram } from "@/content/schema";
import { ArchitectureDiagram, KIND_LABELS } from "./architecture-diagram";

type Kind = Diagram["nodes"][number]["kind"];

const inputClass =
  "h-9 rounded-lg border bg-background px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

/**
 * Structured builder: add components from a fixed palette and connect them with labelled
 * arrows. Forms and buttons only, so it works by keyboard and screen reader.
 */
export function ArchitectureBuilder({
  value,
  onChange,
  disabled,
}: {
  value: Diagram;
  onChange: (d: Diagram) => void;
  disabled?: boolean;
}) {
  const uid = useId();
  const [kind, setKind] = useState<Kind>("service");
  const [label, setLabel] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [edgeLabel, setEdgeLabel] = useState("");
  const [announce, setAnnounce] = useState("");
  const name = (id: string) => value.nodes.find((n) => n.id === id)?.label ?? id;

  const addNode = () => {
    const text = label.trim() || KIND_LABELS[kind];
    let id = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || kind;
    for (let i = 2; value.nodes.some((n) => n.id === id); i++) id = `${id.replace(/-\d+$/, "")}-${i}`;
    onChange({ ...value, nodes: [...value.nodes, { id, kind, label: text }] });
    setLabel("");
    setAnnounce(`Added ${text}`);
  };

  const addEdge = () => {
    if (!from || !to || from === to) return;
    if (value.edges.some((e) => e.from === from && e.to === to)) return setAnnounce("That connection already exists");
    onChange({ ...value, edges: [...value.edges, { from, to, label: edgeLabel.trim() }] });
    setEdgeLabel("");
    setAnnounce(`Connected ${name(from)} to ${name(to)}`);
  };

  return (
    <div className="grid gap-4">
      <ArchitectureDiagram diagram={value} label="Your architecture diagram" />

      <fieldset disabled={disabled} className="grid gap-4 md:grid-cols-2">
        <form
          className="grid content-start gap-2 rounded-lg border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            addNode();
          }}
        >
          <p className="text-sm font-medium">Add a component</p>
          <label className="grid gap-1 text-xs text-muted-foreground" htmlFor={`${uid}-kind`}>
            Type
            <select id={`${uid}-kind`} className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
              {ComponentKind.options.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground" htmlFor={`${uid}-label`}>
            Name (optional)
            <input
              id={`${uid}-label`}
              className={inputClass}
              value={label}
              maxLength={40}
              placeholder={`e.g. ${KIND_LABELS[kind]}`}
              onChange={(e) => setLabel(e.target.value)}
            />
          </label>
          <Button type="submit" size="sm" variant="outline">
            <Plus aria-hidden /> Add component
          </Button>
        </form>

        <form
          className="grid content-start gap-2 rounded-lg border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            addEdge();
          }}
        >
          <p className="text-sm font-medium">Connect two components</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 text-xs text-muted-foreground" htmlFor={`${uid}-from`}>
              From
              <select id={`${uid}-from`} className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)}>
                <option value="">Choose…</option>
                {value.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-xs text-muted-foreground" htmlFor={`${uid}-to`}>
              To
              <select id={`${uid}-to`} className={inputClass} value={to} onChange={(e) => setTo(e.target.value)}>
                <option value="">Choose…</option>
                {value.nodes
                  .filter((n) => n.id !== from)
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          <label className="grid gap-1 text-xs text-muted-foreground" htmlFor={`${uid}-elabel`}>
            Label (optional)
            <input
              id={`${uid}-elabel`}
              className={inputClass}
              value={edgeLabel}
              maxLength={30}
              placeholder="e.g. read / write"
              onChange={(e) => setEdgeLabel(e.target.value)}
            />
          </label>
          <Button type="submit" size="sm" variant="outline" disabled={!from || !to || from === to}>
            <Plus aria-hidden /> Connect
          </Button>
        </form>
      </fieldset>

      {(value.nodes.length > 0 || value.edges.length > 0) && (
        <div className="grid gap-4 text-sm md:grid-cols-2">
          <div>
            <p className="mb-1 font-medium">Components ({value.nodes.length})</p>
            <ul className="grid gap-1">
              {value.nodes.map((n) => (
                <li key={n.id} className="flex items-center gap-2 rounded-md border px-2 py-1">
                  <span className="flex-1">
                    {n.label} <span className="text-xs text-muted-foreground">({KIND_LABELS[n.kind]})</span>
                  </span>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    disabled={disabled}
                    aria-label={`Remove ${n.label}`}
                    onClick={() => {
                      onChange({
                        nodes: value.nodes.filter((x) => x.id !== n.id),
                        edges: value.edges.filter((e) => e.from !== n.id && e.to !== n.id),
                      });
                      setAnnounce(`Removed ${n.label} and its connections`);
                    }}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-1 font-medium">Connections ({value.edges.length})</p>
            <ul className="grid gap-1">
              {value.edges.map((e, i) => (
                <li key={`${e.from}-${e.to}`} className="flex items-center gap-2 rounded-md border px-2 py-1">
                  <span className="flex-1">
                    {name(e.from)} → {name(e.to)}
                    {e.label && <span className="text-xs text-muted-foreground"> ({e.label})</span>}
                  </span>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    disabled={disabled}
                    aria-label={`Remove connection ${name(e.from)} to ${name(e.to)}`}
                    onClick={() => onChange({ ...value, edges: value.edges.filter((_, j) => j !== i) })}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
