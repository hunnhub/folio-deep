import type { CvDate } from "@/lib/format";
import type { Profile } from "@/lib/profile";

/**
 * Work and study on one time axis, one lane each, drawn from the CV dates so
 * it can never disagree with the entries below it. It shows what a list
 * cannot: the contract that ran alongside the full-time job, the promotion,
 * the degree finished while working, and where "now" sits.
 */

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

type Lane = {
  label: string;
  kind: "work" | "study";
  start: Point;
  end: Point;
  /** Running: drawn solid to now, then dashed to the expected end. */
  running: boolean;
  marks: { at: Point; label: string }[];
};

function shortName(name: string): string {
  return name.split("|")[0].replace("™", "").trim();
}

export function PathGraph({
  profile,
  labels,
}: {
  profile: Profile;
  labels: { now: string };
}) {
  const today = new Date();
  const now: Point = { year: today.getUTCFullYear(), month: today.getUTCMonth() + 1 };

  const lanes: Lane[] = [
    ...profile.education.map((entry) => ({
      label: `${entry.degree}, ${entry.localName ?? entry.school}`,
      kind: "study" as const,
      start: parse(entry.start, "start"),
      end:
        entry.end === null
          ? parse(entry.expectedEnd ?? `${now.year + 1}`, "end")
          : parse(entry.end, "end"),
      running: entry.end === null,
      marks: [],
    })),
    ...profile.experience.map((job) => {
      const roles = [...job.roles].sort((a, b) => a.start.localeCompare(b.start));
      return {
        label: `${shortName(job.company)}, ${job.employmentType}`,
        kind: "work" as const,
        start: parse(job.start, "start"),
        end: job.end === null ? now : parse(job.end, "end"),
        running: job.end === null,
        marks: roles.slice(1).map((role) => ({
          at: parse(role.start, "start"),
          label: role.role,
        })),
      };
    }),
  ].sort(
    (a, b) =>
      b.start.year * 12 + b.start.month - (a.start.year * 12 + a.start.month)
  );

  const height = TOP + lanes.length * LANE + 34;
  const nowX = x(now);
  const years = Array.from({ length: TO - FROM + 1 }, (_, i) => FROM + i);

  return (
    <div className="f-path">
      <svg
        viewBox={`0 0 ${W} ${height}`}
        role="img"
        aria-label={lanes
          .map((lane) => `${lane.label}: ${lane.start.year} to ${lane.running ? labels.now : lane.end.year}`)
          .join("; ")}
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

        {/* Now */}
        <line
          x1={nowX}
          x2={nowX}
          y1={TOP - 34}
          y2={height - 26}
          className="stroke-accent"
          strokeWidth="1.5"
        />
        <rect x={nowX - 22} y={TOP - 44} width="44" height="19" rx="4" className="fill-signal" />
        <text
          x={nowX}
          y={TOP - 31}
          fontSize="12.5"
          textAnchor="middle"
          fontWeight="600"
          className="fill-on-signal"
        >
          {labels.now}
        </text>

        {lanes.map((lane, i) => {
          const y = TOP + i * LANE + 22;
          const x1 = x(lane.start);
          const x2 = x(lane.end);
          const solidEnd = lane.running ? Math.min(nowX, x2) : x2;
          const study = lane.kind === "study";
          return (
            <g key={lane.label}>
              {/* Labels sit over the start of their lane, or end at the
                  right edge when a late lane would run off the drawing. */}
              <text
                x={x1 + lane.label.length * 7 > W - RIGHT ? W - RIGHT : x1}
                y={y - 13}
                fontSize="14"
                fontWeight="550"
                textAnchor={x1 + lane.label.length * 7 > W - RIGHT ? "end" : "start"}
                // A rim of paper, so the "now" line passes behind the words.
                className="fill-ink stroke-paper [paint-order:stroke]"
                strokeWidth="6"
                strokeLinejoin="round"
              >
                {lane.label}
              </text>
              <line
                x1={x1}
                x2={solidEnd}
                y1={y}
                y2={y}
                strokeWidth="6"
                className={study ? "stroke-muted" : "stroke-ink"}
              />
              {lane.running && x2 > solidEnd && (
                <line
                  x1={solidEnd}
                  x2={x2}
                  y1={y}
                  y2={y}
                  strokeWidth="2"
                  strokeDasharray="2 6"
                  className="stroke-accent"
                />
              )}
              <circle cx={x1} cy={y} r="6" className={study ? "fill-muted" : "fill-ink"} />
              <circle
                cx={solidEnd}
                cy={y}
                r="6"
                className={lane.running ? "fill-accent" : study ? "fill-muted" : "fill-ink"}
              />
              {lane.marks.map((mark) => (
                <g key={mark.label}>
                  <circle
                    cx={x(mark.at)}
                    cy={y}
                    r="8"
                    className="fill-accent stroke-paper"
                    strokeWidth="3"
                  />
                  <text
                    x={x(mark.at)}
                    y={y + 25}
                    fontSize="12.5"
                    textAnchor="middle"
                    className="fill-accent"
                  >
                    {mark.label}
                  </text>
                </g>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
