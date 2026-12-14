"use client";

import { useMemo, useSyncExternalStore, type CSSProperties } from "react";
import { skyOverSiegen, sunAltitude } from "@/lib/sky";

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

/**
 * The stars above the town, where they really are at this minute: the Big
 * Dipper in the middle, the other bright northern stars around it, and faint
 * dust between them. One unit is one degree; app/folio.css sets its size.
 */
export function SiegenSky() {
  const now = useMinute();
  const sky = useMemo(() => (now ? skyOverSiegen(now) : null), [now]);

  return (
    <div className="f-sky">
      {sky && (
        <svg viewBox="-50 -50 100 100" aria-hidden="true">
          <radialGradient id="star-glow">
            <stop offset="0.1" stopColor="#dcebfa" stopOpacity="0.5" />
            <stop offset="0.45" stopColor="#cfe3f7" stopOpacity="0.14" />
            <stop offset="1" stopColor="#cfe3f7" stopOpacity="0" />
          </radialGradient>
          <g className="f-sky__dust" fill="#dfe9f5">
            {sky.dust.map((star, i) => (
              <circle
                key={i}
                cx={star.x}
                cy={star.y}
                r="0.11"
                opacity={Math.round((0.72 - (star.mag - 4.7) * 0.3) * 100) / 100}
              />
            ))}
          </g>
          <g className="f-sky__stars" fill="#f3f7fc">
            {sky.stars.map((star, i) => (
              <circle key={i} cx={star.x} cy={star.y} r={size(star.mag) * 0.7} opacity="0.9" />
            ))}
          </g>
          <g className="f-sky__lines" stroke="#dce9f5" strokeWidth="0.13" opacity="0.55">
            {sky.lines.map(({ from, to }, i) => {
              // Like a star chart, the lines stop short of the stars.
              const length = Math.hypot(to.x - from.x, to.y - from.y);
              const gap = Math.min(1.05, length * 0.2) / length;
              const dx = (to.x - from.x) * gap;
              const dy = (to.y - from.y) * gap;
              return (
                <line
                  key={i}
                  pathLength={1}
                  x1={from.x + dx}
                  y1={from.y + dy}
                  x2={to.x - dx}
                  y2={to.y - dy}
                  style={{ "--i": i } as CSSProperties}
                />
              );
            })}
          </g>
          <g className="f-sky__stars">
            {sky.dipper.map((star, i) => (
              <g key={i}>
                <circle cx={star.x} cy={star.y} r={size(star.mag) * 4.5} fill="url(#star-glow)" />
                <circle cx={star.x} cy={star.y} r={size(star.mag)} fill="#ffffff" />
              </g>
            ))}
          </g>
        </svg>
      )}
    </div>
  );
}

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Berlin",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/**
 * What the reader is looking at, in a sentence. The stars are there all day;
 * while the sun is up the caption admits that nobody in Siegen can see them.
 */
export function SkyCaption({
  still,
  night,
  day,
}: {
  /** Before the browser has the time. */
  still: string;
  /** Both hold `{time}`. */
  night: string;
  day: string;
}) {
  const now = useMinute();
  if (!now) return <>{still}</>;
  const text = sunAltitude(now) > -6 ? day : night;
  return <>{text.replace("{time}", clock.format(now))}</>;
}
