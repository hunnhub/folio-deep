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

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "80px 0px" }
    );
    observer.observe(el);
    const onVisibility = () =>
      setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const live = inView && visible;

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
