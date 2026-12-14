const W = 640;
const H = 380;
const PLOT = { x0: 14, x1: 436, y0: 22, y1: 268 };
const VOL = { y0: 290, y1: 344 };
const COUNT = 42;

type Candle = { o: number; h: number; l: number; c: number; v: number };
type Feed = { candles: Candle[] };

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
  return { candles };
}

export function TerminalVisual() {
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
    </svg>
  );
}
