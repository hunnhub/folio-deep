import { LEVELS } from "./engine";
import { TOWN_LEVELS, type TownMissionId } from "./town-engine";

export type AdventureMission = {
  id: string;
  number: number;
  title: string;
  concept: string;
  description: string;
  area: "grove" | "town";
  icon: "seed" | "robots" | "link" | "parcel" | "bank" | "fleet";
} & ({ kind: "robot"; levelIndex: number } | { kind: "town"; townId: TownMissionId });

const robotIcons = ["seed", "robots", "link"] as const;
const townIcons = { "parcel-post": "parcel", "pocket-bank": "bank", "harbor-dispatch": "fleet" } as const;

export const MISSIONS: readonly AdventureMission[] = [
  ...LEVELS.map((level, index): AdventureMission => ({
    id: level.id, number: level.number, title: level.title, concept: level.concept,
    description: level.brief, area: "grove", icon: robotIcons[index], kind: "robot", levelIndex: index,
  })),
  ...TOWN_LEVELS.map((level, index): AdventureMission => ({
    id: level.id, number: LEVELS.length + index + 1, title: level.title, concept: level.concept,
    description: level.brief, area: "town", icon: townIcons[level.id], kind: "town", townId: level.id,
  })),
];

export function isMissionUnlocked(index: number, completed: readonly string[]): boolean {
  const mission = MISSIONS[index];
  if (!mission) return false;
  return completed.includes(mission.id) || index === MISSIONS.findIndex((entry) => !completed.includes(entry.id));
}
