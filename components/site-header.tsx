"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, Network } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { NAV_ITEMS, isActive } from "@/lib/nav";
import { useAppStore } from "@/lib/storage/store";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // A dot on Practice while an AI interview question is waiting for an answer.
  const waiting = !!useAppStore()?.state.aiQuestion.current;
  const dot = (href: string) =>
    waiting && href === "/practice" ? (
      <>
        <span aria-hidden className="ml-1.5 inline-block size-2 rounded-full bg-primary align-middle" />
        <span className="sr-only"> (question waiting)</span>
      </>
    ) : null;

  return (
    <header className="sticky top-0 z-40 border-t-2 border-b border-t-section bg-background">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 rounded-md font-heading font-semibold text-primary focus-visible:ring-3 focus-visible:ring-ring/50">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-(--shadow-xs)">
            <Network className="size-4.5" aria-hidden />
          </span>
          <span>System Design Prep</span>
        </Link>

        <nav aria-label="Main" className="ml-auto hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-sm transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                      active ? "bg-section-surface font-medium text-section-ink ring-1 ring-section/40" : "text-muted-foreground",
                    )}
                  >
                    {item.label}
                    {dot(item.href)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-2">
          <ThemeToggle />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" />}>
              <Menu />
            </SheetTrigger>
            <SheetContent side="right">
              <SheetTitle className="px-4 pt-4">Menu</SheetTitle>
              <nav aria-label="Main (mobile)">
                <ul className="flex flex-col gap-1 px-2">
                  {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                    const active = isActive(pathname, href);
                    return (
                      <li key={href}>
                        <Link
                          href={href}
                          onClick={() => setOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                            active && "bg-section-surface font-medium text-section-ink",
                          )}
                        >
                          <Icon className="size-4 text-muted-foreground" aria-hidden />
                          {label}
                          {dot(href)}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
