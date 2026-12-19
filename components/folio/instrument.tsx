"use client";

import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const LiveContext = createContext(false);

/** True while the surrounding instrument is on screen and allowed to move. */
export const useLive = () => use(LiveContext);

/**
 * The screen every living project visual runs on: a title bar and the visual
 * under it. It decides when the visual may move:
 * only while on screen, while the tab is visible, and never for readers who
 * prefer less motion. Until then (and in the server render) every visual
 * shows a complete, still frame.
 */
export function Instrument({
  title,
  meta,
  label,
  children,
}: {
  title: string;
  meta?: string;
  /** What the visual shows, for assistive tech. */
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(true);
  const [calm, setCalm] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "80px 0px" }
    );
    observer.observe(el);
    const onVisibility = () =>
      setVisible(document.visibilityState === "visible");
    const onMotion = () => setCalm(motion.matches);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotion);
    // Read the preference after mount, through the same callback path.
    queueMicrotask(onMotion);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
    };
  }, []);

  const live = inView && visible && !calm;

  return (
    <LiveContext value={live}>
      <figure
        ref={ref}
        data-live={live}
        className="f-inst"
        aria-label={label}
        role="img"
      >
        <figcaption className="f-inst__bar">
          <span className="f-inst__title">{title}</span>
          {meta && <span className="truncate">{meta}</span>}
        </figcaption>
        <div className="relative overflow-hidden">{children}</div>
      </figure>
    </LiveContext>
  );
}
