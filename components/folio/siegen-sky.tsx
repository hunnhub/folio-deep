"use client";

import { useMemo, useSyncExternalStore } from "react";
import { skyOverSiegen } from "@/lib/sky";

const MINUTE = 60_000;

/** The current minute, shared by the drawing and its caption. */
function subscribe(onMinute: () => void) {
  const id = window.setInterval(onMinute, 5_000);
  return () => window.clearInterval(id);
}
const readMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE;
// Pages are built ahead of time, so the sky is worked out in the browser.
const onServer = () => 0;

const useMinute = () => useSyncExternalStore(subscribe, readMinute, onServer);

/** Brighter stars are larger; the eye reads magnitude, not area. */
const size = (mag: number) => 0.34 * Math.pow(10, -0.085 * (mag - 1.8));
export function SiegenSky() {
  const now = useMinute();
  const sky = useMemo(() => (now ? skyOverSiegen(now) : null), [now]);

  return (
    <div className="f-sky">
      {sky && (
        <svg viewBox="-50 -50 100 100" aria-hidden="true">
          <g className="f-sky__stars">
            {sky.dipper.map((star, i) => (
              <g key={i}>
                <circle cx={star.x} cy={star.y} r={size(star.mag)} fill="#ffffff" />
              </g>
            ))}
          </g>
        </svg>
      )}
    </div>
  );
}
