"use client";

import { useEffect, useState } from "react";
import { useLive } from "../instrument";

/**
 * The trading terminal in miniature: candles, a last-price line, volume,
 * and an order book, all on a simulated feed. Up candles are lit, down
 * candles are dusk blue, so the chart stays inside the site's colours.
 *
 * The opening frame comes from a fixed seed, so the server and the first
 * client render agree; after that the feed ticks while it is on screen.
 */

const W = 640;
const H = 380;
const PLOT = { x0: 14, x1: 436, y0: 22, y1: 268 };
const VOL = { y0: 290, y1: 344 };
const BOOK_X = 498;
const COUNT = 42;
const TICK_MS = 650;
const TICKS_PER_CANDLE = 5;

type Candle = { o: number; h: number; l: number; c: number; v: number };
type Feed = { candles: Candle[]; asks: number[]; bids: number[]; seed: number; ticks: number };

/** mulberry32: small, fast, and the same everywhere for the same seed. */
function next(seed: number): [number, number] {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, (seed + 0x6d2b79f5) | 0];
}

function createFeed(): Feed {
  let seed = 20260413;
  let r = 0;
  const rand = () => {
    [r, seed] = next(seed);
    return r;
  };
  const candles: Candle[] = [];
  let price = 64180;
  for (let i = 0; i < COUNT; i++) {
    const drift = (rand() - 0.47) * 120;
    const o = price;
    const c = o + drift;
    const h = Math.max(o, c) + rand() * 60;
    const l = Math.min(o, c) - rand() * 60;
    candles.push({ o, h, l, c, v: 0.3 + rand() * 0.7 });
    price = c;
  }
  const asks = Array.from({ length: 7 }, () => 0.2 + rand() * 0.8);
  const bids = Array.from({ length: 7 }, () => 0.2 + rand() * 0.8);
  return { candles, asks, bids, seed, ticks: 0 };
}

function tick(feed: Feed): Feed {
  let seed = feed.seed;
  let r = 0;
  const rand = () => {
    [r, seed] = next(seed);
    return r;
  };
  const candles = feed.candles.slice();
  const last = { ...candles[candles.length - 1] };
  last.c += (rand() - 0.49) * 46;
  last.h = Math.max(last.h, last.c);
  last.l = Math.min(last.l, last.c);
  last.v = Math.min(1, last.v + rand() * 0.08);
  candles[candles.length - 1] = last;

  const ticks = feed.ticks + 1;
  if (ticks % TICKS_PER_CANDLE === 0) {
    candles.shift();
    candles.push({ o: last.c, h: last.c, l: last.c, c: last.c, v: 0.1 });
  }
  const jitter = (size: number) =>
    Math.min(1, Math.max(0.12, size + (rand() - 0.5) * 0.3));
  return {
    candles,
    asks: feed.asks.map(jitter),
    bids: feed.bids.map(jitter),
    seed,
    ticks,
  };
}

const price = (value: number) =>
  value.toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

export function TerminalVisual() {
  const live = useLive();
  const [feed, setFeed] = useState(createFeed);

  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => setFeed(tick), TICK_MS);
    return () => window.clearInterval(id);
  }, [live]);

  const { candles, asks, bids } = feed;
  const highs = candles.map((c) => c.h);
  const lows = candles.map((c) => c.l);
  const max = Math.max(...highs) + 30;
  const min = Math.min(...lows) - 30;
  const y = (value: number) =>
    PLOT.y0 + ((max - value) / (max - min)) * (PLOT.y1 - PLOT.y0);
  const slot = (PLOT.x1 - PLOT.x0) / COUNT;
  const body = slot * 0.56;
  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2];
  const falling = last.c < prev.c;
  const lastY = y(last.c);
  const step = 6.5;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      style={{ fontFamily: "var(--font-body)", fontVariantNumeric: "tabular-nums" }}
      aria-hidden="true"
    >
      {/* Grid */}
      <g stroke="rgba(249,244,237,0.06)" strokeWidth="1">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line
            key={`h${i}`}
            x1={PLOT.x0}
            x2={PLOT.x1}
            y1={PLOT.y0 + ((PLOT.y1 - PLOT.y0) / 5) * i}
            y2={PLOT.y0 + ((PLOT.y1 - PLOT.y0) / 5) * i}
          />
        ))}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <line
            key={`v${i}`}
            x1={PLOT.x0 + ((PLOT.x1 - PLOT.x0) / 6) * i}
            x2={PLOT.x0 + ((PLOT.x1 - PLOT.x0) / 6) * i}
            y1={PLOT.y0}
            y2={VOL.y1}
          />
        ))}
      </g>

      {/* Price axis */}
      <g fill="rgba(249,244,237,0.64)" fontSize="10.5">
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const value = max - ((max - min) / 5) * i;
          return (
            <text
              key={i}
              x={PLOT.x1 + 6}
              y={PLOT.y0 + ((PLOT.y1 - PLOT.y0) / 5) * i + 3}
            >
              {price(value)}
            </text>
          );
        })}
      </g>

      {/* Candles and volume */}
      {candles.map((c, i) => {
        const x = PLOT.x0 + slot * i + slot / 2;
        const up = c.c >= c.o;
        const colour = up ? "#f4be8f" : "#4b86b0";
        const top = y(Math.max(c.o, c.c));
        const height = Math.max(1, Math.abs(y(c.o) - y(c.c)));
        return (
          <g key={i}>
            <line
              x1={x}
              x2={x}
              y1={y(c.h)}
              y2={y(c.l)}
              stroke={colour}
              strokeWidth="1"
            />
            <rect
              x={x - body / 2}
              y={top}
              width={body}
              height={height}
              fill={colour}
            />
            <rect
              x={x - body / 2}
              y={VOL.y1 - c.v * (VOL.y1 - VOL.y0)}
              width={body}
              height={c.v * (VOL.y1 - VOL.y0)}
              fill={colour}
              opacity="0.28"
            />
          </g>
        );
      })}

      {/* Last price */}
      <line
        x1={PLOT.x0}
        x2={PLOT.x1}
        y1={lastY}
        y2={lastY}
        stroke="#f4be8f"
        strokeDasharray="3 4"
        strokeWidth="1"
        opacity="0.8"
      />
      <g transform={`translate(${PLOT.x1 + 2} ${lastY - 9})`}>
        <rect width="58" height="18" fill="#f4be8f" />
        <text x="5" y="12.5" fontSize="10.5" fill="#0a1b30" fontWeight="600">
          {price(last.c)}
        </text>
      </g>

      {/* Order book */}
      <g fontSize="10.5">
        <text x={BOOK_X} y="30" fill="rgba(249,244,237,0.64)">
          Price
        </text>
        <text x={W - 14} y="30" fill="rgba(249,244,237,0.64)" textAnchor="end">
          Size
        </text>
        {asks.map((size, i) => {
          const row = 50 + i * 21;
          const value = last.c + (asks.length - i) * step;
          return (
            <g key={`a${i}`}>
              <rect
                x={W - 14 - size * 112}
                y={row - 11}
                width={size * 112}
                height="15"
                fill="rgba(75,134,176,0.28)"
              />
              <text x={BOOK_X} y={row} fill="#8bbbdc">
                {price(value)}
              </text>
              <text x={W - 18} y={row} fill="rgba(249,244,237,0.6)" textAnchor="end">
                {(size * 2.4).toFixed(3)}
              </text>
            </g>
          );
        })}
        <g>
          <line x1={BOOK_X} x2={W - 14} y1="206" y2="206" stroke="rgba(249,244,237,0.12)" />
          <text
            x={BOOK_X}
            y="228"
            fontSize="15"
            fontWeight="600"
            fill={falling ? "#8bbbdc" : "#f4be8f"}
          >
            {price(last.c)}
          </text>
          <text x={W - 14} y="228" fontSize="10.5" fill="rgba(249,244,237,0.64)" textAnchor="end">
            {falling ? "down" : "up"}
          </text>
          <line x1={BOOK_X} x2={W - 14} y1="240" y2="240" stroke="rgba(249,244,237,0.12)" />
        </g>
        {bids.map((size, i) => {
          const row = 262 + i * 21;
          const value = last.c - (i + 1) * step;
          if (row > H - 12) return null;
          return (
            <g key={`b${i}`}>
              <rect
                x={W - 14 - size * 112}
                y={row - 11}
                width={size * 112}
                height="15"
                fill="rgba(244,190,143,0.16)"
              />
              <text x={BOOK_X} y={row} fill="#f4be8f">
                {price(value)}
              </text>
              <text x={W - 18} y={row} fill="rgba(249,244,237,0.6)" textAnchor="end">
                {(size * 2.4).toFixed(3)}
              </text>
            </g>
          );
        })}
      </g>
      <line x1={BOOK_X - 14} x2={BOOK_X - 14} y1="14" y2={H - 14} stroke="rgba(249,244,237,0.08)" />
    </svg>
  );
}
