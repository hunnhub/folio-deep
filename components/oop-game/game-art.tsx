"use client";

import { useId, type CSSProperties } from "react";

export type GroveColor = "coral" | "mint" | "gold";

export type GroveRobot = {
  id: string;
  name: string;
  color: GroveColor;
  x: number;
  y: number;
  energy?: number;
  carrying?: boolean | GroveColor | null;
};

export type GrovePoint = { x: number; y: number };
export type GroveItem = GrovePoint & { color: GroveColor; delivered?: boolean };
export type GroveCue = "create" | "move" | "collect" | "deliver" | "charge" | "alias" | "error" | "win";

export type GroveSceneProps = {
  rows?: number;
  cols?: number;
  blocked?: readonly GrovePoint[];
  robots: readonly GroveRobot[];
  pickups?: readonly GroveItem[];
  docks?: readonly GroveItem[];
  spawns?: readonly (GroveItem & { name: string })[];
  selectedObjectId?: string;
  feedbackObjectId?: string;
  active?: boolean;
  complete?: boolean;
  cue?: GroveCue | null;
  cueKey?: string | number;
  compact?: boolean;
  className?: string;
};

const palette: Record<GroveColor, { shell: string; light: string; dark: string; name: string }> = {
  coral: { shell: "#f67e68", light: "#ffb59a", dark: "#bb4a4a", name: "coral" },
  mint: { shell: "#67d9b4", light: "#b5f2cc", dark: "#2c8d7d", name: "mint" },
  gold: { shell: "#f5be55", light: "#ffe59a", dark: "#bd7a33", name: "gold" },
};

function CourierBot({ color, happy = false, carrying = false }: {
  color: GroveColor;
  happy?: boolean;
  carrying?: boolean | GroveColor | null;
}) {
  const p = palette[color];
  return (
    <g stroke="#173b47" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cy="1" rx="27" ry="7" fill="#163b47" opacity=".17" stroke="none" />
      <rect x="12" y="-40" width="16" height="30" rx="6" fill={p.dark} />
      <path d="M23-33h6v12h-6" fill="#ffe7ac" />
      <path d="M-11-10l-2 10h-9c-2-7 1-11 7-12m24 2 2 10h11c1-6-1-11-8-12" fill="#254b58" />
      <rect x="-17" y="-34" width="34" height="27" rx="11" fill={p.shell} />
      <path d="M-10-30h20v16h-20z" fill={p.light} stroke="none" />
      <path d="M-7-24h14m-14 5h8" fill="none" stroke={p.dark} strokeWidth="2" />
      <circle cx="10" cy="-14" r="2.4" fill="#fff1bf" stroke="none" />
      <path d="M-18-30q-10 3-10 14l6 2 6-12" fill={p.light} />
      <path d="M17-30q10 3 10 13l-6 2-5-11" fill={p.light} />
      <circle cx="-25" cy="-14" r="5" fill="#fff1d0" />
      <circle cx="25" cy="-14" r="5" fill="#fff1d0" />
      <path d="M0-61v-10" fill="none" />
      <path d="M0-69c-9 0-12-6-11-11 8-1 13 3 11 11" fill="#a5d979" />
      <path d="M0-71c0-7 6-11 12-10 0 7-4 12-12 10" fill="#76b881" />
      <rect x="-25" y="-62" width="50" height="34" rx="13" fill={p.shell} />
      <path d="M-18-56q15-5 34-1" stroke={p.light} fill="none" strokeWidth="4" />
      <rect x="-20" y="-55" width="40" height="21" rx="9" fill="#fff4d5" />
      {happy ? (
        <g fill="none" strokeWidth="2.8">
          <path d="M-12-44q4-6 8 0m8 0q4-6 8 0" />
          <path d="M-4-38q4 4 8 0" />
        </g>
      ) : (
        <g>
          <rect x="-12" y="-49" width="7" height="10" rx="3.5" fill="#173b47" stroke="none" />
          <rect x="5" y="-49" width="7" height="10" rx="3.5" fill="#173b47" stroke="none" />
          <circle cx="-9" cy="-47" r="1.5" fill="white" stroke="none" />
          <circle cx="8" cy="-47" r="1.5" fill="white" stroke="none" />
          <path d="M-3-38h6" strokeWidth="1.8" />
        </g>
      )}
      <circle cx="-16" cy="-39" r="2.5" fill="#f9ab8c" opacity=".7" stroke="none" />
      <circle cx="16" cy="-39" r="2.5" fill="#f9ab8c" opacity=".7" stroke="none" />
      <path d="M-25-49h-4v10h4m50-10h4v10h-4" fill={p.dark} />
      {carrying ? (
        <g transform="translate(22 -34) scale(.67)">
          <Crystal color={typeof carrying === "string" ? carrying : color} />
        </g>
      ) : null}
    </g>
  );
}

function Crystal({ color }: { color: GroveColor }) {
  const p = palette[color];
  return (
    <g stroke="#173b47" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M0-26 13-16 10-2 0 5-10-2-13-16z" fill={p.shell} />
      <path d="m0-26 4 11L0 5-5-15z" fill={p.light} />
      <path d="m4-15 9-1-3 14L0 5z" fill={p.dark} opacity=".6" stroke="none" />
      <path d="m-13-16 8 1m9 0 9-1" fill="none" />
      <path d="M-18-28v-7m-3 3h6" stroke="#fff5c8" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

export function RobotPortrait({ color = "coral", size = 84, happy = false }: {
  color?: GroveColor;
  size?: number;
  happy?: boolean;
}) {
  const titleId = useId();
  return (
    <svg width={size} height={size} viewBox="-48 -90 96 100" role="img" aria-labelledby={titleId}>
      <title id={titleId}>{`${palette[color].name} courier bot${happy ? ", celebrating" : ""}`}</title>
      <CourierBot color={color} happy={happy} />
    </svg>
  );
}

function Sprig({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} stroke="#326b5e" strokeWidth="2" strokeLinecap="round">
      <path d="M0 5q-3-20 3-32" fill="none" />
      <path d="M0-8c-15 0-21-10-17-18 12 0 19 7 17 18" fill="#83ba80" />
      <path d="M1-17c-1-13 6-21 17-20 4 13-4 21-17 20" fill="#b6d990" />
      <path d="M1 0c10-1 17-7 16-15C5-16 0-9 1 0" fill="#7bbb85" />
    </g>
  );
}

function Flower({ x, y, color = "#f4ae8b" }: { x: number; y: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 12V0m0 8q-7 0-7-6" fill="none" stroke="#52846b" strokeWidth="2" strokeLinecap="round" />
      <path d="M0-3c-8-8-11 2-5 4-5 7 5 9 6 3 8 5 10-5 4-6 5-7-5-10-5-1" fill={color} />
      <circle r="2.5" fill="#fff0ab" />
    </g>
  );
}

function Cloud({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill="#d8eee0">
      <path d="M0 19C-10 19-13 5-4 1c-2-16 20-22 27-10C36-17 48-7 45 4c15 0 17 16 3 18z" opacity=".12" />
      <path d="M0 13C-10 13-13-1-4-5c-2-16 20-22 27-10C36-23 48-13 45-2c15 0 17 16 3 18z" opacity=".12" />
    </g>
  );
}

function Dock({ color, delivered = false }: { color: GroveColor; delivered?: boolean }) {
  const p = palette[color];
  return (
    <g stroke="#365f59" strokeWidth="1.7" strokeLinejoin="round">
      <ellipse cy="6" rx="31" ry="16" fill="#427a6b" opacity=".18" stroke="none" />
      <path d="M-29-4h58v9q-29 25-58 0z" fill={p.dark} />
      <ellipse cy="-4" rx="29" ry="15" fill={p.light} />
      <ellipse cy="-4" rx="20" ry="10" fill={delivered ? "#dbf2aa" : p.shell} strokeDasharray={delivered ? undefined : "3 4"} />
      {delivered ? (
        <g>
          <path d="M1-5v-33" fill="none" stroke="#416d50" strokeWidth="3" />
          <path d="M1-13c-17 2-24-9-22-18C-8-33 1-27 1-13" fill="#82bd7e" />
          <path d="M1-23c-1-17 11-26 22-23 2 17-7 24-22 23" fill="#b3d981" />
          <Flower x={1} y={-36} color={p.light} />
          <path d="M-33-32v-8m-4 4h8m55-20v-6m-3 3h6" stroke="#f9f5b5" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : <path d="m-7-4 5 5 10-10" fill="none" stroke="#173b47" strokeWidth="3" strokeLinecap="round" />}
      <path d="M-27-12v-31l9 2v22" fill={p.shell} />
      <path d="m-24-40 18 4-7 6 7 8-18-4z" fill={p.light} />
    </g>
  );
}

const burstPoints = [
  [-27, -26, -18, -17], [27, -30, 21, -22], [-16, -60, -8, -26],
  [13, -65, 9, -23], [-31, -8, -24, -5], [32, -10, 25, -8],
] as const;

function particleStyle(dx: number, dy: number, index: number): CSSProperties {
  return {
    "--og-dx": `${dx}px`,
    "--og-dy": `${dy}px`,
    "--og-delay": `${index * 35}ms`,
    "--og-turn": `${index % 2 ? 34 : -28}deg`,
  } as CSSProperties;
}

/** A few deterministic sprites; the game stylesheet supplies one-shot motion. */
function ActionFeedback({ cue, color }: { cue: Exclude<GroveCue, "win">; color: GroveColor }) {
  const tone = cue === "error" ? "#ffad98" : cue === "alias" ? "#d8c0f3" : cue === "charge" ? "#b7ecf4" : cue === "deliver" ? "#d5efa7" : palette[color].light;
  return (
    <g className={`og-feedback og-feedback-${cue}`} aria-hidden="true" pointerEvents="none">
      {cue === "move" ? (
        <g fill="none" stroke="#eff1bd" strokeWidth="2" strokeLinecap="round">
          <path className="og-feedback-trail" d="M-29 4h-13m17 5h-9m60-5h12" />
          <ellipse className="og-feedback-ring" cy="3" rx="29" ry="11" opacity=".6" />
        </g>
      ) : (
        <>
          {cue !== "error" && cue !== "alias" ? <ellipse className="og-feedback-ring" cy="2" rx="34" ry="15" fill="none" stroke={tone} strokeWidth="2.5" /> : null}
          {burstPoints.map(([x, y, dx, dy], index) => (
            <g key={index} transform={`translate(${x} ${y})`}>
              <g className="og-feedback-particle" style={particleStyle(dx, dy, index)} fill={index % 2 ? tone : "#fff6cb"}>
                {cue === "deliver" || cue === "create" ? (
                  <path d="M0 0c-8-1-10-7-8-12C0-12 3-6 0 0Zm2-3c-1-8 3-12 9-11 1 7-3 11-9 11Z" />
                ) : cue === "charge" ? (
                  <path d="m2-8-7 9h5l-2 7 8-10H1z" />
                ) : (
                  <path className="og-feedback-star" d="m0-7 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
                )}
              </g>
            </g>
          ))}
          {cue === "collect" ? <path className="og-feedback-trail" d="M30-10q20-27-5-45-12-7-19 2" fill="none" stroke="#fff2b3" strokeWidth="2" strokeDasharray="3 5" strokeLinecap="round" /> : null}
          {cue === "alias" ? (
            <g className="og-feedback-mark" fill="none" stroke={tone} strokeWidth="2.5">
              <path d="M-11-61q-11-15-20-3t10 16m32-13q11-15 20-3t-10 16" />
              <path d="m-20-57 8-4-1-8m33 12-8-4 1-8" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ) : null}
          {cue === "error" ? (
            <g className="og-feedback-mark" fill="none" stroke={tone} strokeWidth="2.7" strokeLinecap="round">
              <path d="m-35-44-6-6 2-7m74 13 6-6-2-7M0-69v-7" />
              <circle cy="-64" r="1.5" fill={tone} stroke="none" />
            </g>
          ) : null}
        </>
      )}
    </g>
  );
}

function CelebrationBurst() {
  const colors = ["#ffde86", "#d4b7ee", "#9de3b8", "#ffb39a"];
  return (
    <g className="og-win-burst" aria-hidden="true" pointerEvents="none">
      {Array.from({ length: 20 }, (_, index) => (
        <g key={index} transform={`translate(${105 + (index * 73) % 570} ${110 + (index * 47) % 263})`}>
          <g className="og-feedback-particle" style={particleStyle((index % 5 - 2) * 22, -65 - index % 4 * 14, index % 6)} fill={colors[index % colors.length]}>
            {index % 3 === 0 ? (
              <g><circle r="8" opacity=".15" /><circle r="3" /><path d="M-6-3q-6-8-9-3 0 5 9 3m12 0q6-8 9-3 0 5-9 3" fill="#e0f3c5" opacity=".7" /></g>
            ) : index % 3 === 1 ? (
              <path d="m0-6 2 4 5 2-5 2-2 5-2-5-5-2 5-2z" />
            ) : <path d="M-3-5q10 3 5 11l-6-2q4-5 1-9Z" />}
          </g>
        </g>
      ))}
    </g>
  );
}

/** Lightweight scene assets. The simulation owns every coordinate and state change. */
export function GroveScene({
  rows = 5,
  cols = 7,
  blocked = [],
  robots,
  pickups = [],
  docks = [],
  spawns = [],
  selectedObjectId,
  feedbackObjectId = selectedObjectId,
  active = false,
  complete = false,
  cue = null,
  cueKey = 0,
  compact = false,
  className,
}: GroveSceneProps) {
  const id = useId().replace(/:/g, "");
  const boardX = 91;
  const boardY = 132;
  const stepX = 598 / cols;
  const stepY = 256 / rows;
  const position = ({ x, y }: GrovePoint) => ({ x: boardX + stepX * (x + .5), y: boardY + stepY * (y + .5) });
  const blockedKeys = new Set(blocked.map(({ x, y }) => `${x},${y}`));
  const coordinate = ({ x, y }: GrovePoint) => `${String.fromCharCode(65 + x)}${y + 1}`;
  const sceneDescription = [
    `${cols} columns by ${rows} rows. Columns run left to right; rows run top to bottom. North decreases the row number and east increases the column letter.`,
    robots.length ? `Robots: ${robots.map(robot => `${robot.name}, ${robot.color}, at ${coordinate(robot)}${robot.energy !== undefined ? `, energy ${robot.energy}` : ""}${robot.carrying ? `, carrying a ${typeof robot.carrying === "string" ? robot.carrying : robot.color} seed crystal` : ", empty-handed"}${selectedObjectId === robot.id ? ", selected" : ""}`).join("; ")}.` : "No robots have been created yet.",
    spawns.length ? `Available launch pads: ${spawns.map(spawn => `${spawn.name}, ${spawn.color}, at ${coordinate(spawn)}`).join("; ")}.` : "",
    blocked.length ? `Blocked garden plots: ${blocked.map(coordinate).join(", ")}. Robots cannot enter these plots.` : "There are no blocked garden plots.",
    pickups.length ? `Seed crystals to collect: ${pickups.map(pickup => `${pickup.color} at ${coordinate(pickup)}`).join("; ")}.` : "No seed crystals remain on the ground.",
    docks.length ? `Planters: ${docks.map(dock => `${dock.color} at ${coordinate(dock)}, ${dock.delivered ? "delivered and growing" : "awaiting a matching seed crystal"}`).join("; ")}.` : "",
    complete ? "Mission complete." : "Deliver each seed crystal to its matching colored planter.",
  ].filter(Boolean).join(" ");
  return (
    <svg viewBox={compact ? "48 75 684 376" : "0 0 780 470"} role="img" aria-labelledby={`${id}-title ${id}-description`} className={className} style={{ display: "block", width: "100%", height: "auto", overflow: "visible" }}>
      <title id={`${id}-title`}>{`Object Grove delivery island${complete ? ": mission complete" : ""}`}</title>
      <desc id={`${id}-description`}>{sceneDescription}</desc>
      <defs>
        <linearGradient id={`${id}-sky`} x2="0" y2="1">
          <stop stopColor="#183c4b" />
          <stop offset="1" stopColor="#234c54" />
        </linearGradient>
        <linearGradient id={`${id}-soil`} x2="0" y2="1">
          <stop stopColor="#579782" />
          <stop offset="1" stopColor="#356859" />
        </linearGradient>
        <linearGradient id={`${id}-grass`} x2="0" y2="1">
          <stop stopColor="#a7c9a0" />
          <stop offset="1" stopColor="#83b893" />
        </linearGradient>
        <pattern id={`${id}-grain`} width="36" height="31" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="10" r="1" fill="#d4ead0" opacity=".38" />
          <path d="m21 23 3-3" stroke="#e2efd2" strokeWidth="1.5" opacity=".28" />
        </pattern>
      </defs>
      <rect width="780" height="470" rx="26" fill={`url(#${id}-sky)`} />
      <g fill="#bfdec8" opacity=".4">
        <circle cx="78" cy="60" r="2" /><circle cx="194" cy="37" r="1.5" /><circle cx="599" cy="52" r="2" /><circle cx="714" cy="96" r="1.5" /><circle cx="725" cy="308" r="2" /><circle cx="41" cy="252" r="1.5" />
        <path d="M676 28v10m-5-5h10M52 348v8m-4-4h8" fill="none" stroke="#bfdec8" strokeWidth="1.5" />
      </g>
      <Cloud x={18} y={133} scale={1.2} /><Cloud x={683} y={189} /><Cloud x={624} y={410} scale={1.4} /><Cloud x={113} y={425} scale={.8} />
      <ellipse cx="390" cy="425" rx="268" ry="22" fill="#102d3b" opacity=".35" />
      <path d="M73 335q-7 49 39 70l28 8 21 20 51-12 36 15 60-12 75 17 77-16 53 10 39-19 46 2 21-21 43-20q20-9 20-46z" fill={`url(#${id}-soil)`} />
      <path d="m124 395 12 14m47-1 4 17m70-15 8 17m66-13 1 18m108-18-3 16m75-28-9 21m74-32-9 17m52-37-5 17" stroke="#9bc09a" strokeWidth="4" strokeLinecap="round" opacity=".3" />
      <rect x="72" y="111" width="636" height="291" rx="36" fill="#4c8a72" />
      <rect x="72" y="99" width="636" height="291" rx="36" fill={`url(#${id}-grass)`} stroke="#c6dbac" strokeWidth="3" />
      <rect x="75" y="102" width="630" height="284" rx="33" fill={`url(#${id}-grain)`} />
      <g fill="#507b62" fontFamily="ui-monospace, monospace" fontSize="10" textAnchor="middle" fontWeight="700">
        {Array.from({ length: cols }, (_, x) => <text key={x} x={boardX + stepX * (x + .5)} y="90" fill="#c6dac4">{String.fromCharCode(65 + x)}</text>)}
        {Array.from({ length: rows }, (_, y) => <text key={y} x="81" y={boardY + stepY * (y + .5) + 3}>{y + 1}</text>)}
      </g>
      {Array.from({ length: rows * cols }, (_, index) => {
        const x = index % cols;
        const y = Math.floor(index / cols);
        const p = position({ x, y });
        const isBlocked = blockedKeys.has(`${x},${y}`);
        return (
          <g key={`${x},${y}`} transform={`translate(${p.x} ${p.y})`}>
            <rect x={-stepX / 2 + 3} y={-stepY / 2 + 4} width={stepX - 6} height={stepY - 7} rx="9" fill={isBlocked ? "#6e9b7d" : "#668f73"} />
            <rect x={-stepX / 2 + 3} y={-stepY / 2 + 1} width={stepX - 6} height={stepY - 7} rx="9" fill={isBlocked ? "#7da789" : (x + y) % 2 ? "#d7dfb7" : "#e6e6c3"} />
            {isBlocked ? (
              <g>
                <path d="M-29 8q-8-18 10-22 0-20 18-16 10-14 22 0 19-1 16 17 13 14-2 22z" fill="#659b76" />
                <path d="M-25 6q-6-17 11-19 0-17 13-14 10-10 18 2 15 0 12 13 10 12-2 18" fill="#82b482" />
                <Sprig x={-8} y={8} />
                <Flower x={16} y={-8} color="#e4b8d5" />
                <path d="m-25 12 10-10 11 5 3 10-19 1z" fill="#a0ba9e" stroke="#698e7c" strokeWidth="1.5" />
              </g>
            ) : (
              <g fill="#a6b18d" opacity=".6">
                <circle cx={-stepX / 2 + 11} cy={-stepY / 2 + 9} r="1.2" />
                <circle cx={stepX / 2 - 11} cy={stepY / 2 - 12} r="1.2" />
                {(x * 3 + y) % 4 === 0 ? <path d="M-21 9h8m-5-3v6" fill="none" stroke="#b9c39e" strokeWidth="1.3" /> : null}
              </g>
            )}
          </g>
        );
      })}
      <g aria-hidden="true">
        <Sprig x={106} y={114} /><Sprig x={679} y={118} flip /><Sprig x={695} y={342} flip /><Sprig x={80} y={355} />
        <Flower x={145} y={107} /><Flower x={661} y={369} color="#e3b7d2" /><Flower x={91} y={306} color="#ffe099" />
        <path d="M221 108q8-11 18 0m-14 0q7-16 13-9m324 7q8-9 15 0" fill="none" stroke="#6b9c71" strokeWidth="2" strokeLinecap="round" />
        <path d="m615 102 7-9 10 5-3 9" fill="#b4bdaa" stroke="#73947c" strokeWidth="1.4" />
      </g>
      {spawns.map((spawn, i) => {
        const p = position(spawn);
        const occupied = robots.some(robot => robot.x === spawn.x && robot.y === spawn.y);
        return (
          <g key={`spawn-${i}`} transform={`translate(${p.x} ${p.y})`}>
            <ellipse cy="-3" rx="29" ry="16" fill={palette[spawn.color].light} fillOpacity=".5" stroke={palette[spawn.color].dark} strokeWidth="1.7" strokeDasharray="4 4" />
            <path d="M-6-4H6M0-10V2" stroke={palette[spawn.color].dark} strokeWidth="2.5" strokeLinecap="round" />
            {!occupied ? <text y="22" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="10" fontWeight="750" fill="#365f59">{spawn.name} launch</text> : null}
          </g>
        );
      })}
      {docks.map((dock, i) => {
        const p = position(dock);
        return <g key={`dock-${i}`} transform={`translate(${p.x} ${p.y + 2})`}><Dock color={dock.color} delivered={dock.delivered} /></g>;
      })}
      {pickups.map((pickup, i) => {
        const p = position(pickup);
        return (
          <g key={`crystal-${i}`} transform={`translate(${p.x} ${p.y - 3})`}>
            <ellipse cy="15" rx="17" ry="5" fill="#53785f" opacity=".22" />
            <g className={active ? "og-crystal-active" : undefined}><Crystal color={pickup.color} /></g>
          </g>
        );
      })}
      {[...robots].sort((a, b) => a.y - b.y || a.x - b.x).map((robot) => {
        const p = position(robot);
        const selected = selectedObjectId === robot.id;
        const receivingFeedback = feedbackObjectId === robot.id;
        return (
          <g key={robot.id} className="og-robot" style={{ transform: `translate(${p.x}px, ${p.y + 5}px)`, transition: "transform 420ms cubic-bezier(.2,.7,.3,1)" }}>
            {selected ? <ellipse cy="2" rx="34" ry="16" fill="#e6f7b2" fillOpacity=".35" stroke="#f5ffd7" strokeWidth="2" strokeDasharray="4 4" /> : null}
            <g transform="scale(.74)"><g key={receivingFeedback ? cueKey : robot.id} className={`og-bot-body${receivingFeedback && cue ? ` og-bot-${cue}` : ""}`}><CourierBot color={robot.color} happy={complete} carrying={robot.carrying} /></g></g>
            <g transform="translate(0 21)">
              <rect x="-27" y="-8" width="54" height="17" rx="8.5" fill={selected ? "#f2f4d4" : "#254e4c"} />
              <text y="3.5" textAnchor="middle" fontFamily="system-ui, sans-serif" fontWeight="750" fontSize="10" fill={selected ? "#254e4c" : "#f2f4d4"}>{robot.name}</text>
            </g>
            {receivingFeedback && cue && cue !== "win" ? <ActionFeedback key={`feedback-${cueKey}`} cue={cue} color={robot.color} /> : null}
          </g>
        );
      })}
      <g transform="translate(338 67)" aria-hidden="true">
        <path d="m-62 5 11-20 13 9 8-12 13 15 10-7 12 16 12-12 13 5 9-9 16 18" fill="none" stroke="#7caaa0" strokeWidth="2" opacity=".6" strokeLinecap="round" />
        <path d="M85-15q5-5 10 0m3-6q5-5 10 0" fill="none" stroke="#b5d4bf" strokeWidth="2" opacity=".65" strokeLinecap="round" />
      </g>
      {complete ? (
        <g aria-hidden="true" fill="#ffe5a1">
          <path d="m112 61 3 8 8 3-8 3-3 8-3-8-8-3 8-3zm557-7 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
          <path d="m235 52 3 5 6-1-3 5 2 5-6-1-4 4v-6l-5-3 6-2zm323 14 3 5 6-1-3 5 2 5-6-1-4 4v-6l-5-3 6-2z" fill="#e9b9dc" />
        </g>
      ) : null}
      {cue === "win" ? <CelebrationBurst key={`win-${cueKey}`} /> : null}
    </svg>
  );
}
