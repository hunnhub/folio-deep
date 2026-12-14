const W = 640;
const H = 380;
const PLOT = { x0: 14, x1: 436, y0: 22, y1: 268 };
const VOL = { y0: 290, y1: 344 };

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
