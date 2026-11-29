import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Map as MapIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-12 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-(--shadow-card)" aria-hidden>
        <Compass className="size-8" />
      </span>
      <p className="mt-6 text-sm font-semibold tracking-wide text-primary uppercase">404</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">This page doesn&apos;t exist</h1>
      <p className="mt-3 text-muted-foreground">
        The link may be old, or the topic may have moved. Your progress is safe: it lives in this browser, not on this page.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          Go to the dashboard
        </Link>
        <Link href="/roadmap" className={buttonVariants({ size: "lg", variant: "outline" })}>
          <MapIcon aria-hidden /> Open the roadmap
        </Link>
      </div>
    </div>
  );
}
