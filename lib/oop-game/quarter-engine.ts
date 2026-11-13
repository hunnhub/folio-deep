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

function freeze<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

export const CAFE_MODULES: { id: ModuleKind; label: string; behavior: string }[] = freeze([
  { id: "grinder", label: "Grinder", behavior: "Grinds the coffee beans." },
  { id: "steamer", label: "Steamer", behavior: "Steams milk for a latte." },
  { id: "tea-basket", label: "Tea basket", behavior: "Steeps tea leaves." },
]);
export const CAFE_ORDERS: { id: CafeOrderId; label: string; modules: ModuleKind[]; water: number }[] = freeze([
  { id: "espresso", label: "Espresso", modules: ["grinder"], water: 1 },
  { id: "tea", label: "Tea", modules: ["tea-basket"], water: 1 },
  { id: "latte", label: "Latte", modules: ["grinder", "steamer"], water: 2 },
]);
export const PLANT_CARE: { id: PlantId; label: string; className: GlasshousePlant["className"]; requiredLight: PlantLight; harvest: string }[] = freeze([
  { id: "sunflower", label: "Sunflower", className: "Sunflower", requiredLight: "sun", harvest: "seeds" },
  { id: "mint", label: "Mint", className: "Mint", requiredLight: "shade", harvest: "leaves" },
]);
export const LIBRARY_COMPARISONS: {
  id: ComparisonId; left: BookReference; right: BookReference; operator: "==" | "equals"; expression: string; label: string;
}[] = freeze([
  { id: "identity-copy", left: "original", right: "reprint", operator: "==", expression: "original == reprint", label: "Two copies: same object?" },
  { id: "value-copy", left: "original", right: "reprint", operator: "equals", expression: "original.equals(reprint)", label: "Two copies: equal ISBN values?" },
  { id: "identity-alias", left: "original", right: "bookmark", operator: "==", expression: "original == bookmark", label: "Two references: one object?" },
]);

export const QUARTER_LEVELS: QuarterLevel[] = freeze([
  {
    id: "cafe-composition", number: 7, title: "A machine with a little help", concept: "Composition & delegation",
    brief: "The café machine has a water tank and two module slots. It makes drinks by asking its fitted components to do their jobs. A machine has a Grinder; it is not a kind of Grinder.",
    mission: "Serve an espresso, a tea and a latte. Fit the right modules, keep enough water in the tank, and let the machine delegate the work.",
    hint: "Fit Grinder and Tea basket. Brew espresso and tea, then replace Tea basket with Steamer. Refill the tank and brew latte. Modules can change while the machine stays the same object.",
    debrief: "The machine used its WaterTank, Grinder, TeaBasket and Steamer as collaborators. brew delegated work instead of inheriting from each component. This machine owns its tank; Java object relationships do not all have the same ownership or lifetime rules.",
    lessonSlug: "35-composition-over-inheritance",
    objectives: [{ id: "espresso-served", label: "Serve an espresso using Grinder" }, { id: "tea-served", label: "Serve tea using Tea basket" }, { id: "latte-served", label: "Serve a latte using Grinder + Steamer" }],
  },
  {
    id: "glasshouse-inheritance", number: 8, title: "Roots in common", concept: "Inheritance",
    brief: "Sunflower and Mint are kinds of Plant. Both inherit the same Plant.water() implementation, while their care needs differ: Sunflower needs sun, Mint needs shade.",
    mission: "Water both plants twice using their inherited method. Give each the right light, then harvest sunflower seeds and mint leaves.",
    hint: "For each plant, call water() twice. Give Sunflower sun and Mint shade, then harvest each one. The receiver is a different object each time, so its water state stays separate.",
    debrief: "Sunflower extends Plant and Mint extends Plant. Neither replaced water(), so both used the inherited Plant.water() method. The shared implementation changed the receiver's own fields. Their different light requirements and harvests still belonged to their concrete plant types.",
    lessonSlug: "13-inheritance",
    objectives: [{ id: "sunflower-watered", label: "Sunflower: use inherited water() twice" }, { id: "mint-watered", label: "Mint: use inherited water() twice" }, { id: "sunflower-harvested", label: "Harvest sunflower seeds in sunlight" }, { id: "mint-harvested", label: "Harvest mint leaves in shade" }],
  },
  {
    id: "library-equality", number: 9, title: "Same story, different book", concept: "Identity & equality",
    brief: "original and reprint point to different Book objects with the same ISBN. bookmark aliases original. In this library, Book explicitly overrides equals to compare ISBN; == checks object identity.",
    mission: "Predict the three comparisons, then lend original. Observe bookmark share the loan state while the separate reprint stays available.",
    hint: "original == reprint is false. original.equals(reprint) is true because this Book.equals compares ISBN. original == bookmark is true because both references reach Book@1. Then lend original.",
    debrief: "Equal values did not make two objects identical: original and reprint had the same ISBN but different identities. bookmark was an alias to original, so lending through original also appeared through bookmark. Reprint stayed available. equals only compared ISBN because this Book class defined that rule; Object.equals uses identity by default.",
    lessonSlug: "04-identity-and-equality",
    objectives: [{ id: "identity-copy", label: "Distinguish two separate book objects with ==" }, { id: "value-copy", label: "Compare ISBN values with Book.equals" }, { id: "identity-alias", label: "Recognize original and bookmark share identity" }, { id: "shared-loan", label: "Lend original; observe bookmark share its state" }],
  },
]);

export function createQuarterState(id: QuarterMissionId): QuarterState {
  const common: QuarterBase = { turns: 0, completedObjectives: [], won: false, trace: [] };
  switch (id) {
    case "cafe-composition": return freeze({ ...common, id, tank: { water: 2, capacity: 3 }, modules: [], deliveredOrders: [], lastDelegation: null });
    case "glasshouse-inheritance": return freeze({ ...common, id, plants: PLANT_CARE.map((plant) => ({ id: plant.id, name: plant.label, className: plant.className, water: 0, light: null, harvested: false })), lastCall: null });
    case "library-equality": return freeze({
      ...common, id,
      books: [
        { id: "Book@1", title: "The Little Orchard", isbn: "978-0-00-000001-9", onLoan: false },
        { id: "Book@2", title: "The Little Orchard", isbn: "978-0-00-000001-9", onLoan: false },
        { id: "Book@3", title: "Atlas of the Grove", isbn: "978-0-00-000002-6", onLoan: false },
      ],
      references: { original: "Book@1", reprint: "Book@2", bookmark: "Book@1", atlas: "Book@3" },
      checkedComparisons: [], lastComparison: null,
    });
    default: throw new Error(`Unknown Object Grove quarter mission: ${id}`);
  }
}

function reject(state: QuarterState, message: string, kind: QuarterFeedback["kind"] = "error"): QuarterResult {
  return freeze({ state, feedback: { kind, message }, cue: kind === "error" ? "error" : null, won: state.won });
}

function finish(state: QuarterState, message: string, cue: SoundCue): QuarterResult {
  if (state.id === "cafe-composition") {
    state.completedObjectives = state.deliveredOrders.map((orderId) => `${orderId}-served`);
  } else if (state.id === "glasshouse-inheritance") {
    state.completedObjectives = state.plants.flatMap((plant) => [plant.water === 2 ? `${plant.id}-watered` : "", plant.harvested ? `${plant.id}-harvested` : ""].filter(Boolean));
  } else {
    const original = state.books.find((book) => book.id === state.references.original)!;
    const reprint = state.books.find((book) => book.id === state.references.reprint)!;
    const sharedLoan = original.onLoan && state.references.original === state.references.bookmark && !reprint.onLoan;
    state.completedObjectives = [...state.checkedComparisons, ...(sharedLoan ? ["shared-loan"] : [])];
  }
  const objectives = QUARTER_LEVELS.find((level) => level.id === state.id)!.objectives;
  state.won = objectives.every((objective) => state.completedObjectives.includes(objective.id));
  state.turns += 1;
  state.trace = [...state.trace, message].slice(-10);
  return freeze({ state, feedback: { kind: "success", message }, cue: state.won ? "win" : cue, won: state.won });
}

interface DrinkModule { prepare(): string }
class Grinder implements DrinkModule { prepare(): string { return "Grinder.grind() grinds beans"; } }
class Steamer implements DrinkModule { prepare(): string { return "Steamer.steam() steams milk"; } }
class TeaBasket implements DrinkModule { prepare(): string { return "TeaBasket.steep() steeps leaves"; } }
class WaterTank {
  constructor(public water: number, readonly capacity: number) {}
  take(amount: number): boolean {
    if (amount > this.water) return false;
    this.water -= amount; return true;
  }
}
class CafeMachine {
  readonly tank: WaterTank;
  private readonly modules: Partial<Record<ModuleKind, DrinkModule>>;
  constructor(state: CafeState) {
    this.tank = new WaterTank(state.tank.water, state.tank.capacity);
    const available: Record<ModuleKind, DrinkModule> = { grinder: new Grinder(), steamer: new Steamer(), "tea-basket": new TeaBasket() };
    this.modules = Object.fromEntries(state.modules.map((id) => [id, available[id]]));
  }
  brew(order: (typeof CAFE_ORDERS)[number]): { ok: true; delegation: string } | { ok: false; message: string } {
    const missing = order.modules.filter((id) => !this.modules[id]);
    if (missing.length) return { ok: false, message: `${order.label} needs ${missing.map((id) => CAFE_MODULES.find((module) => module.id === id)!.label).join(" + ")}. Fit the components before brewing; no water was used.` };
    if (this.tank.water < order.water) return { ok: false, message: `${order.label} needs ${order.water} water, but the tank has ${this.tank.water}. Refill first; no water or order state changed.` };
    const work = order.modules.map((id) => this.modules[id]!.prepare());
    this.tank.take(order.water);
    return { ok: true, delegation: `machine.brew(${order.id}) delegates: ${work.join("; ")}; WaterTank.take(${order.water}). ${order.label} served.` };
  }
}

type PlantOperation = { ok: boolean; message: string };
/** Both concrete plants inherit this exact method; it changes only its own receiver. */
export abstract class Plant {
  abstract readonly requiredLight: PlantLight;
  abstract readonly harvestProduct: string;
  protected current: GlasshousePlant;
  constructor(snapshot: GlasshousePlant) { this.current = { ...snapshot }; }
  water(): PlantOperation {
    if (this.current.harvested) return { ok: false, message: `${this.current.name} has already been harvested.` };
    if (this.current.water >= 2) return { ok: false, message: `${this.current.name} already has 2/2 water. Plant.water() refuses to overwater it.` };
    this.current.water += 1;
    return { ok: true, message: `${this.current.id}.water() → inherited Plant.water(): ${this.current.name} now has ${this.current.water}/2 water. Other plant objects keep their own state.` };
  }
  care(light: PlantLight): PlantOperation {
    if (this.current.harvested) return { ok: false, message: `${this.current.name} has already been harvested.` };
    if (light !== this.requiredLight) return { ok: false, message: `${this.current.name} needs ${this.requiredLight === "sun" ? "sunlight" : "shade"}. Its care and water state stayed unchanged.` };
    if (this.current.light === light) return { ok: false, message: `${this.current.name} is already in the right light. Water it or harvest when ready.` };
    this.current.light = light;
    return { ok: true, message: `${this.current.className} care: ${this.current.name} is now in ${light}. The concrete plant supplies its own light requirement.` };
  }
  harvest(): PlantOperation {
    if (this.current.harvested) return { ok: false, message: `${this.current.name} has already been harvested.` };
    if (this.current.water !== 2 || this.current.light !== this.requiredLight) return { ok: false, message: `${this.current.name} needs 2/2 water and ${this.requiredLight === "sun" ? "sunlight" : "shade"} before harvest. Nothing was consumed.` };
    this.current.harvested = true;
    return { ok: true, message: `${this.current.className} harvest: collected ${this.harvestProduct}. Its inherited water state and concrete care requirement were both satisfied.` };
  }
  snapshot(): GlasshousePlant { return { ...this.current }; }
}
export class Sunflower extends Plant { readonly requiredLight = "sun"; readonly harvestProduct = "seeds"; }
export class Mint extends Plant { readonly requiredLight = "shade"; readonly harvestProduct = "leaves"; }

/** This Book deliberately supplies a value-equality rule; ordinary Object.equals does not. */
export class Book {
  constructor(readonly id: string, readonly isbn: string, readonly title: string) {}
  equals(other: Book): boolean { return this.isbn === other.isbn; }
}

export function actQuarter(state: QuarterState, action: QuarterAction): QuarterResult {
  if (state.won) return reject(state, "This mission is complete. Replay it for a fresh start.", "info");
  if (state.turns >= MAX_QUARTER_TURNS) return reject(state, "This session has reached 40 actions. Start over for a fresh workbench.");
  if (!action || typeof action !== "object") return reject(state, "Choose one of this mission's actions.");
  if (state.id === "cafe-composition") {
    if (action.type === "install-module" || action.type === "remove-module") {
      const component = CAFE_MODULES.find((entry) => entry.id === action.module);
      if (!component) return reject(state, "Choose Grinder, Steamer or Tea basket.");
      if (action.type === "install-module") {
        if (state.modules.includes(component.id)) return reject(state, `${component.label} is already fitted.`);
        if (state.modules.length >= MACHINE_SLOTS) return reject(state, "The machine has two module slots. Remove a fitted component before installing another.");
        return finish({ ...state, modules: [...state.modules, component.id] }, `Fitted ${component.label}. The machine has this component; it does not inherit from it.`, "create");
      }
      if (!state.modules.includes(component.id)) return reject(state, `${component.label} is not fitted.`);
      return finish({ ...state, modules: state.modules.filter((id) => id !== component.id) }, `Removed ${component.label} from the module slot. The machine and its tank kept their state.`, "tap");
    }
    if (action.type === "refill-tank") {
      if (state.tank.water === state.tank.capacity) return reject(state, "The tank is already full at 3/3. It cannot overflow.");
      return finish({ ...state, tank: { ...state.tank, water: state.tank.capacity } }, "Refilled the machine's WaterTank to 3/3. The fitted modules did not change.", "charge");
    }
    if (action.type === "brew-order") {
      const order = CAFE_ORDERS.find((entry) => entry.id === action.orderId);
      if (!order) return reject(state, "Choose the espresso, tea or latte order.");
      if (state.deliveredOrders.includes(order.id)) return reject(state, `${order.label} is already served. Pick an outstanding order.`);
      const machine = new CafeMachine(state);
      const outcome = machine.brew(order);
      if (!outcome.ok) return reject(state, outcome.message);
      return finish({ ...state, tank: { ...state.tank, water: machine.tank.water }, deliveredOrders: [...state.deliveredOrders, order.id], lastDelegation: outcome.delegation }, outcome.delegation, "deliver");
    }
    return reject(state, "Use the café's component slots, water tank or brew controls.");
  }
  if (state.id === "glasshouse-inheritance") {
    if (action.type !== "water-plant" && action.type !== "care-plant" && action.type !== "harvest-plant") return reject(state, "Choose a plant, then use water(), care or harvest.");
    const snapshot = state.plants.find((entry) => entry.id === action.plantId);
    if (!snapshot) return reject(state, "Choose Sunflower or Mint.");
    if (action.type === "care-plant" && action.light !== "sun" && action.light !== "shade") return reject(state, "Choose sun or shade for plant care.");
    const plant: Plant = snapshot.id === "sunflower" ? new Sunflower(snapshot) : new Mint(snapshot);
    const outcome = action.type === "water-plant" ? plant.water() : action.type === "care-plant" ? plant.care(action.light) : plant.harvest();
    if (!outcome.ok) return reject(state, outcome.message);
    return finish({ ...state, plants: state.plants.map((entry) => entry.id === snapshot.id ? plant.snapshot() : entry), lastCall: outcome.message }, outcome.message, action.type === "harvest-plant" ? "collect" : action.type === "water-plant" ? "charge" : "tap");
  }
  if (action.type === "check-comparison") {
    const comparison = LIBRARY_COMPARISONS.find((entry) => entry.id === action.comparisonId);
    if (!comparison || typeof action.prediction !== "boolean") return reject(state, "Choose a comparison and predict true or false.");
    if (state.checkedComparisons.includes(comparison.id)) return reject(state, "That comparison is already checked. Try the next one.", "info");
    const objects = new Map(state.books.map((book) => [book.id, new Book(book.id, book.isbn, book.title)]));
    const left = objects.get(state.references[comparison.left])!;
    const right = objects.get(state.references[comparison.right])!;
    const actual = comparison.operator === "==" ? left === right : left.equals(right);
    const reason = comparison.operator === "==" ? `${left.id} ${actual ? "is the same object as" : "is a different object from"} ${right.id}` : "this Book.equals compares ISBN values, and these two ISBNs match";
    if (action.prediction !== actual) return reject(state, `${comparison.expression} is ${actual}: ${reason}. Change your prediction and check again.`);
    const trace = `${comparison.expression} → ${actual}: ${reason}.`;
    return finish({ ...state, checkedComparisons: [...state.checkedComparisons, comparison.id], lastComparison: trace }, trace, "alias");
  }
  if (action.type === "lend-book") {
    if (!["original", "reprint", "bookmark", "atlas"].includes(action.ref)) return reject(state, "Choose a library reference.");
    if (state.checkedComparisons.length !== LIBRARY_COMPARISONS.length) return reject(state, "Check all three comparisons before lending, so you can predict which references will observe the loan.");
    if (action.ref !== "original" && action.ref !== "bookmark") return reject(state, "For this observation, lend original or its alias bookmark. Leave the separate reprint and atlas available.");
    const id = state.references[action.ref];
    const book = state.books.find((entry) => entry.id === id)!;
    if (book.onLoan) return reject(state, "That book object is already on loan.");
    const trace = `${action.ref}.lend() changed ${id}.onLoan to true. original and bookmark both observe the loan; reprint still reaches the separate, available Book@2.`;
    return finish({ ...state, books: state.books.map((entry) => entry.id === id ? { ...entry, onLoan: true } : entry) }, trace, "deliver");
  }
  return reject(state, "Use the library comparison checks, then lend original.");
}
