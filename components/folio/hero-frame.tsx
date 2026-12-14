"use client";

import {
  createContext,
  use,
  useCallback,
  useState,
  type ReactNode,
} from "react";

export type HeroView = "human" | "agent";

const ViewContext = createContext<{
  view: HeroView;
  change: (next: HeroView) => void;
}>({ view: "human", change: () => {} });

export const useHeroView = () => use(ViewContext);

/**
 * The hero's section element and the one piece of state it owns: whether the
 * page is being read as a person reads it or as an AI agent reads it. Both
 * readings are the same DOM; app/folio.css restyles it for the agent view, so
 * the facts can never drift apart.
 */
export function HeroFrame({
  className = "",
  labelledBy,
  children,
}: {
  className?: string;
  labelledBy: string;
  children: ReactNode;
}) {
  const [view, setView] = useState<HeroView>("human");

  const change = useCallback(
    (next: HeroView) => {
      setView(next);
    },
    []
  );

  return (
    <ViewContext value={{ view, change }}>
      <section
        aria-labelledby={labelledBy}
        data-view={view}
        className={`f-hero ${className}`}
      >
        {children}
      </section>
    </ViewContext>
  );
}
