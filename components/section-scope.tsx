"use client";

import { usePathname } from "next/navigation";

// Maps a route to its "room" theme in globals.css ([data-section]). Settings keeps the brand default.
function sectionFor(pathname: string) {
  if (pathname === "/") return "dashboard";
  const first = pathname.split("/")[1];
  if (first === "learn" || first === "roadmap" || first === "glossary") return "learn";
  if (first === "practice" || first === "revision" || first === "progress") return first;
  return undefined;
}

export function SectionScope({ children }: { children: React.ReactNode }) {
  const section = sectionFor(usePathname());
  return (
    <div data-section={section} className="relative isolate flex flex-1 flex-col overflow-x-clip">
      {children}
    </div>
  );
}
