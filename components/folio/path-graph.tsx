import type { CvDate } from "@/lib/format";
import type { Profile } from "@/lib/profile";

const FROM = 2021;
const TO = 2029;
const W = 1200;
const LEFT = 18;
const RIGHT = 18;
const LANE = 62;
const TOP = 46;

type Point = { year: number; month: number };

function parse(date: CvDate, edge: "start" | "end"): Point {
  const [year, month] = date.split("-").map(Number);
  return { year, month: month || (edge === "start" ? 1 : 12) };
}

function x({ year, month }: Point): number {
  const months = (year - FROM) * 12 + (month - 1);
  return LEFT + (months / ((TO - FROM) * 12)) * (W - LEFT - RIGHT);
}

export function PathGraph({
  profile,
  labels,
}: {
  profile: Profile;
  labels: { now: string };
}) {
  const height = TOP + 34;
  const years = Array.from({ length: TO - FROM + 1 }, (_, i) => FROM + i);

  return (
    <div className="f-path">
      <svg
        viewBox={`0 0 ${W} ${height}`}
        role="img"
        style={{ fontFamily: "var(--font-body)" }}
      >
        {/* Year grid */}
        {years.map((year) => {
          const gx = x({ year, month: 1 });
          return (
            <g key={year}>
              <line
                x1={gx}
                x2={gx}
                y1={TOP - 26}
                y2={height - 26}
                className="stroke-line"
                strokeWidth="1"
              />
              {year < TO && (
                <text x={gx + 6} y={height - 8} fontSize="13.5" className="fill-faint">
                  {year}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
