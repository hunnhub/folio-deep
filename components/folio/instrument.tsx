"use client";

import {
  createContext,
  use,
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
  const live = false;

  return (
    <LiveContext value={live}>
      <figure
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
