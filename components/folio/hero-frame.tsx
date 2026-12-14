"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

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
 *
 * Where the browser supports view transitions the change plays as a wipe
 * passing down the hero; otherwise it simply swaps.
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
  const section = useRef<HTMLElement>(null);
  const edge = useRef<HTMLSpanElement>(null);
  // The view most recently asked for. A transition applies its update a
  // frame later, so quick clicks are compared with this, not with `view`,
  // and every pending update applies whatever was asked for last.
  const wanted = useRef<HeroView>("human");

  // The header is see-through at the top of this sky, night blue once the
  // hero's own text starts to pass under it ("over"), and back to paper when
  // the hero has gone ("past"). app/folio.css reads data-sky.
  useEffect(() => {
    const el = section.current;
    const top = edge.current;
    if (!el || !top) return;
    const root = document.documentElement;
    let atTop = true;
    let onHero = true;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === top) atTop = entry.isIntersecting;
          else onHero = entry.isIntersecting;
        }
        if (!onHero) root.dataset.sky = "past";
        else if (!atTop) root.dataset.sky = "over";
        else delete root.dataset.sky;
      },
      { rootMargin: "-64px 0px 0px 0px" }
    );
    observer.observe(el);
    observer.observe(top);
    return () => {
      observer.disconnect();
      delete root.dataset.sky;
    };
  }, []);

  const change = useCallback(
    (next: HeroView) => {
      if (next === wanted.current) return;
      wanted.current = next;
      const apply = () => flushSync(() => setView(wanted.current));
      const el = section.current;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!el || calm || typeof document.startViewTransition !== "function") {
        apply();
        return;
      }
      // Named only for its own wipe, so page transitions treat the hero
      // like the rest of the page.
      el.style.viewTransitionName = "folio-hero";
      // Switching again mid-sweep skips the running transition, which
      // rejects its promises with an AbortError; that is expected, not an
      // error worth reporting.
      const transition = document.startViewTransition(apply);
      transition.ready.catch(() => {});
      transition.finished
        .catch(() => {})
        .finally(() => {
          if (wanted.current === next) el.style.removeProperty("view-transition-name");
        });
    },
    []
  );

  return (
    <ViewContext value={{ view, change }}>
      <section
        ref={section}
        aria-labelledby={labelledBy}
        data-view={view}
        className={`f-hero ${className}`}
      >
        <span ref={edge} aria-hidden className="f-hero__edge" />
        {children}
      </section>
    </ViewContext>
  );
}

/** Human or Agent: who the hero is being read as. */
export function ViewSwitch({
  label,
  hint,
  human,
  agent,
}: {
  label: string;
  hint: string;
  human: string;
  agent: string;
}) {
  const { view, change } = useHeroView();

  return (
    <div role="group" aria-label={label} title={hint} className="f-view">
      <span aria-hidden>{label}</span>
      <button
        type="button"
        aria-pressed={view === "human"}
        onClick={() => change("human")}
      >
        {human}
      </button>
      <button
        type="button"
        aria-pressed={view === "agent"}
        onClick={() => change("agent")}
      >
        {agent}
      </button>
    </div>
  );
}
