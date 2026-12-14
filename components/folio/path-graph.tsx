import type { CvDate } from "@/lib/format";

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
