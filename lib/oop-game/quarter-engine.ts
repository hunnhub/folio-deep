import type { SoundCue } from "./audio";

/** Bounded, deterministic OOP stories. Simulation state contains only frozen data. */
export type QuarterMissionId = "cafe-composition" | "glasshouse-inheritance" | "library-equality";
export type ModuleKind = "grinder" | "steamer" | "tea-basket";
export type CafeOrderId = "espresso" | "tea" | "latte";
export type PlantId = "sunflower" | "mint";
export type PlantLight = "sun" | "shade";
export type BookReference = "original" | "reprint" | "bookmark" | "atlas";
export type ComparisonId = "identity-copy" | "value-copy" | "identity-alias";
export type QuarterFeedback = { kind: "info" | "success" | "error"; message: string };
export type QuarterLevel = {
  id: QuarterMissionId;
  number: number;
  title: string;
  concept: string;
  brief: string;
  mission: string;
  hint: string;
  debrief: string;
  lessonSlug: string;
  objectives: { id: string; label: string }[];
};
type QuarterBase = { turns: number; completedObjectives: string[]; won: boolean; trace: string[] };
export type CafeState = QuarterBase & {
  id: "cafe-composition";
  tank: { water: number; capacity: number };
  modules: ModuleKind[];
  deliveredOrders: CafeOrderId[];
  lastDelegation: string | null;
};
export type GlasshousePlant = {
  id: PlantId;
  name: string;
  className: "Sunflower" | "Mint";
  water: number;
  light: PlantLight | null;
  harvested: boolean;
};
export type GlasshouseState = QuarterBase & {
  id: "glasshouse-inheritance";
  plants: GlasshousePlant[];
  lastCall: string | null;
};
export type LibraryBook = { id: string; title: string; isbn: string; onLoan: boolean };
export type LibraryState = QuarterBase & {
  id: "library-equality";
  books: LibraryBook[];
  references: Record<BookReference, string>;
  checkedComparisons: ComparisonId[];
  lastComparison: string | null;
};
export type QuarterState = CafeState | GlasshouseState | LibraryState;
export type QuarterAction =
  | { type: "install-module" | "remove-module"; module: ModuleKind }
  | { type: "refill-tank" }
  | { type: "brew-order"; orderId: CafeOrderId }
  | { type: "water-plant" | "harvest-plant"; plantId: PlantId }
  | { type: "care-plant"; plantId: PlantId; light: PlantLight }
  | { type: "check-comparison"; comparisonId: ComparisonId; prediction: boolean }
  | { type: "lend-book"; ref: BookReference };
export type QuarterResult = { state: QuarterState; feedback: QuarterFeedback; cue: SoundCue | null; won: boolean };

export const MAX_QUARTER_TURNS = 40;
export const MACHINE_SLOTS = 2;
