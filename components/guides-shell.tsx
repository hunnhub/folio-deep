"use client";

import type { ReactNode } from "react";
import { useSelectedLayoutSegments } from "next/navigation";

type GuidesShellProps = {
  children: ReactNode;
  header: ReactNode;
  footer: ReactNode;
  backToTop: ReactNode;
};

/** Keep the game immersive on the first render and during client navigation. */
export function GuidesShell({
  children,
  header,
  footer,
  backToTop,
}: GuidesShellProps) {
  const segments = useSelectedLayoutSegments();
  const playingObjectGrove =
    segments.length === 2 &&
    segments[0] === "oop-java" &&
    segments[1] === "play";

  return (
    <>
      {playingObjectGrove ? null : header}
      <main id="main" className="flex-1">
        {children}
      </main>
      {playingObjectGrove ? null : footer}
      {playingObjectGrove ? null : backToTop}
    </>
  );
}
