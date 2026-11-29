"use client";

import Link from "next/link";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dismissRecovery, useAppStore } from "@/lib/storage/store";

/** Non-blocking banner for storage problems. Never a modal. */
export function StorageNotice() {
  const snap = useAppStore();
  if (!snap || (!snap.recovered && !snap.writeError)) return null;
  return (
    <div role="status" className="border-b border-warning-border bg-warning-surface">
      <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-2.5 text-sm">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning-ink" aria-hidden />
        <p className="flex-1">
          {snap.writeError ? (
            <>Progress couldn&apos;t be saved: {snap.writeError} </>
          ) : (
            <>
              Your saved progress couldn&apos;t be read ({snap.recovered!.reason}), so we started fresh. A copy of the old data was
              kept.{" "}
            </>
          )}
          <Link href="/settings" className="font-medium underline underline-offset-4">
            Manage your data
          </Link>
        </p>
        {snap.recovered && !snap.writeError && (
          <Button variant="ghost" size="icon-sm" aria-label="Dismiss" onClick={dismissRecovery}>
            <X />
          </Button>
        )}
      </div>
    </div>
  );
}
