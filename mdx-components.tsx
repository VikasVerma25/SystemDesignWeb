import type { MDXComponents } from "mdx/types";
import { isValidElement, type ReactNode } from "react";
import { slugify } from "@/lib/format";
import { Callout, Deeper } from "@/features/learning/prose";
import { Term } from "@/features/learning/term";
import { CacheSim } from "@/features/learning/visuals/cache-sim";
import { RequestFlow } from "@/features/learning/visuals/request-flow";
import { ScalingSim } from "@/features/learning/visuals/scaling-sim";
import { TokenBucketSim } from "@/features/learning/visuals/token-bucket";

/** Prose styling + components available in every lesson MDX file. */
const components: MDXComponents = {
  // The id matches the "On this page" links built from the MDX source.
  h2: (p) => (
    <h2
      id={slugify(textOf(p.children))}
      className="mt-10 mb-3 scroll-mt-20 text-xl font-semibold tracking-tight first:mt-0"
      {...p}
    />
  ),
  h3: (p) => <h3 className="mt-6 mb-2 text-lg font-semibold" {...p} />,
  p: (p) => <p className="my-4 leading-7" {...p} />,
  ul: (p) => <ul className="my-4 list-disc space-y-2 pl-6" {...p} />,
  ol: (p) => <ol className="my-4 list-decimal space-y-2 pl-6" {...p} />,
  li: (p) => <li className="leading-7" {...p} />,
  strong: (p) => <strong className="font-semibold text-foreground" {...p} />,
  a: (p) => (
    <a
      className="font-medium text-primary underline underline-offset-4"
      {...p}
    />
  ),
  code: (p) => (
    <code
      className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em]"
      {...p}
    />
  ),
  pre: (p) => (
    <pre
      className="my-4 overflow-x-auto rounded-lg bg-muted p-4 font-mono text-sm"
      {...p}
    />
  ),
  table: (p) => (
    <div className="my-6 overflow-x-auto">
      <table className="w-full border-collapse text-sm" {...p} />
    </div>
  ),
  th: (p) => (
    <th className="border-b px-3 py-2 text-left font-semibold" {...p} />
  ),
  td: (p) => <td className="border-b px-3 py-2 align-top" {...p} />,
  Callout,
  Deeper,
  Term,
  RequestFlow,
  TokenBucketSim,
  CacheSim,
  ScalingSim,
};

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return isValidElement<{ children?: ReactNode }>(node)
    ? textOf(node.props.children)
    : "";
}

export function useMDXComponents(): MDXComponents {
  return components;
}
