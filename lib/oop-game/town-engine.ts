import type { SoundCue } from "./audio";

/** Small, pure real-world missions. No DOM, clock, random state or code execution. */
export type TownMissionId = "parcel-post" | "pocket-bank" | "harbor-dispatch";
export type ParcelContents = "books" | "tea";
export type ParcelDestination = "hilltop" | "harbor";
export type ParcelOrderId = "nia-books" | "sol-tea";
export type VehicleKind = "truck" | "boat" | "drone";
export type HarborOrderId = "mill-crate" | "island-tea" | "rooftop-medicine";
export type TownFeedback = { kind: "info" | "success" | "error"; message: string };
export type TownLevel = {
  id: TownMissionId;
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
type TownBase = { turns: number; completedObjectives: string[]; won: boolean; trace: string[] };
export type Parcel = {
  id: string;
  contents: ParcelContents;
  destination: ParcelDestination;
  weight: number;
  status: "ready" | "delivered";
};
export type ParcelPostState = TownBase & {
  id: "parcel-post";
  parcels: Parcel[];
  deliveredOrders: ParcelOrderId[];
  nextParcelNumber: number;
};
export type PocketBankState = TownBase & {
  id: "pocket-bank";
  balance: number;
  totalDeposited: number;
  ticketPurchased: boolean;
  friendBalance: number;
  guardDemonstrated: boolean;
};
export type HarborOrder = {
  id: HarborOrderId;
  label: string;
  destination: string;
  terrain: "road" | "water" | "rooftop";
  weight: number;
  delivered: boolean;
  vehicle: VehicleKind | null;
};
export type HarborDispatchState = TownBase & {
  id: "harbor-dispatch";
  orders: HarborOrder[];
  lastDispatch: string | null;
};
export type TownState = ParcelPostState | PocketBankState | HarborDispatchState;
export type TownAction =
  | { type: "build-parcel"; contents: ParcelContents; destination: ParcelDestination; weight: number }
  | { type: "dispatch-parcel"; parcelId: string }
  | { type: "discard-parcel"; parcelId: string }
  | { type: "direct-write"; value: number }
  | { type: "deposit"; amount: number }
  | { type: "buy-ticket" }
  | { type: "deliver-order"; orderId: HarborOrderId; vehicle: VehicleKind };
export type TownResult = { state: TownState; feedback: TownFeedback; cue: SoundCue | null; won: boolean };

export const MAX_TOWN_TURNS = 40;
export const MAX_PARCELS = 6;
export const TICKET_PRICE = 7;

function freeze<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

export const PARCEL_ORDERS: {
  id: ParcelOrderId; recipient: string; contents: ParcelContents; destination: ParcelDestination; weight: number;
}[] = freeze([
  { id: "nia-books", recipient: "Nia", contents: "books", destination: "hilltop", weight: 2 },
  { id: "sol-tea", recipient: "Sol", contents: "tea", destination: "harbor", weight: 1 },
]);

export const HARBOR_VEHICLES: {
  id: VehicleKind; label: string; className: string; behavior: string; terrain: HarborOrder["terrain"]; capacity: number;
}[] = freeze([
  { id: "truck", label: "Truck", className: "Truck", behavior: "Roll along the road with heavy cargo.", terrain: "road", capacity: 12 },
  { id: "boat", label: "Boat", className: "Boat", behavior: "Sail across the water to the island.", terrain: "water", capacity: 8 },
  { id: "drone", label: "Drone", className: "Drone", behavior: "Fly a light express parcel up to the rooftops.", terrain: "rooftop", capacity: 2 },
]);

export const HARBOR_ORDERS: HarborOrder[] = freeze([
  { id: "mill-crate", label: "Heavy mill crate", destination: "Hilltop Mill", terrain: "road", weight: 8, delivered: false, vehicle: null },
  { id: "island-tea", label: "Island tea delivery", destination: "Harbor Island", terrain: "water", weight: 3, delivered: false, vehicle: null },
  { id: "rooftop-medicine", label: "Rooftop express medicine", destination: "Rooftop Clinic", terrain: "rooftop", weight: 1, delivered: false, vehicle: null },
]);

export const TOWN_LEVELS: TownLevel[] = freeze([
  {
    id: "parcel-post", number: 4, title: "The parcel post", concept: "Constructors",
    brief: "The town post needs two parcels. Constructor arguments give each new Parcel its own contents, destination and weight. The constructor rejects an invalid parcel before it can be built.",
    mission: "Send Nia 2 kg of books at Hilltop, and Sol 1 kg of tea at Harbor. Build each parcel, inspect its fields, then dispatch it.",
    hint: "Choose books, hilltop and 2, then construct and dispatch. Next choose tea, harbor and 1. Changing the form prepares the next parcel; it never rewrites a parcel you already built.",
    debrief: "Each new Parcel(contents, destination, weight) initialized a separate object. The constructor checked its arguments. Later form changes did not change an existing parcel's fields, so each dispatched object kept the values it was built with.",
    lessonSlug: "07-constructors",
    objectives: [{ id: "nia-delivered", label: "Deliver Nia's books: Hilltop, 2 kg" }, { id: "sol-delivered", label: "Deliver Sol's tea: Harbor, 1 kg" }],
  },
  {
    id: "pocket-bank", number: 5, title: "A ticket to town", concept: "Encapsulation & invariants",
    brief: "Your wallet starts with 5 coins. Its balance is private: callers use methods, and the wallet checks its own rules. A friend's separate wallet holds 8 coins.",
    mission: "Try a direct balance write, deposit a total of 3 coins through the method, then buy a 7-coin ticket. Finish with 1 coin; your friend's 8 coins must stay untouched.",
    hint: "The direct write is blocked; noticing that guard is part of the mission. Use deposit(3), then buyTicket(). A purchase with too little money is rejected without taking any coins.",
    debrief: "The private balance could only change through deposit and buyTicket. Those methods preserved the invariant balance >= 0. The direct write changed no money, buying the ticket left 1 coin, and your friend's separate wallet still held 8.",
    lessonSlug: "11-encapsulation-and-invariants",
    objectives: [{ id: "private-guard", label: "Observe the blocked direct balance write" }, { id: "deposit-three", label: "Deposit 3 coins through the method" }, { id: "ticket-bought", label: "Buy the ticket; keep 1 coin" }],
  },
  {
    id: "harbor-dispatch", number: 6, title: "One call, three journeys", concept: "Polymorphism",
    brief: "A dispatcher calls DeliveryVehicle.deliver(order). A Truck, Boat and Drone implement that same operation with different routes. The actual object chooses which method runs.",
    mission: "Dispatch the heavy crate by road, the tea across the water, and the express medicine up to the rooftops. Use each vehicle's own delivery behavior.",
    hint: "Truck handles the 8 kg road crate, Boat sails the 3 kg tea order, and Drone flies the 1 kg rooftop order. Watch the same vehicle.deliver(order) call resolve to three different implementations.",
    debrief: "The caller used one DeliveryVehicle operation. The runtime object selected Truck.deliver, Boat.deliver or Drone.deliver, each following a different route. The shared interface did not make the objects interchangeable for every job: each still checked its delivery constraints.",
    lessonSlug: "18-polymorphism",
    objectives: [{ id: "truck-delivery", label: "Truck: deliver the road crate" }, { id: "boat-delivery", label: "Boat: deliver the island tea" }, { id: "drone-delivery", label: "Drone: deliver the rooftop medicine" }],
  },
]);

export function createTownState(id: TownMissionId): TownState {
  const common: TownBase = { turns: 0, completedObjectives: [], won: false, trace: [] };
  switch (id) {
    case "parcel-post": return freeze({ ...common, id, parcels: [], deliveredOrders: [], nextParcelNumber: 1 });
    case "pocket-bank": return freeze({ ...common, id, balance: 5, totalDeposited: 0, ticketPurchased: false, friendBalance: 8, guardDemonstrated: false });
    case "harbor-dispatch": return freeze({ ...common, id, orders: HARBOR_ORDERS.map((order) => ({ ...order })), lastDispatch: null });
    default: throw new Error(`Unknown Object Grove town mission: ${id}`);
  }
}

function unchanged(state: TownState, message: string, kind: TownFeedback["kind"] = "error"): TownResult {
  return freeze({ state, feedback: { kind, message }, cue: kind === "error" ? "error" : null, won: state.won });
}

function finish(state: TownState, message: string, cue: SoundCue, kind: TownFeedback["kind"] = "success"): TownResult {
  let completed: string[];
  if (state.id === "parcel-post") {
    completed = [state.deliveredOrders.includes("nia-books") ? "nia-delivered" : "", state.deliveredOrders.includes("sol-tea") ? "sol-delivered" : ""].filter(Boolean);
  } else if (state.id === "pocket-bank") {
    completed = [state.guardDemonstrated ? "private-guard" : "", state.totalDeposited === 3 ? "deposit-three" : "", state.ticketPurchased && state.balance === 1 && state.friendBalance === 8 ? "ticket-bought" : ""].filter(Boolean);
  } else {
    completed = state.orders.filter((order) => order.delivered && order.vehicle).map((order) => `${order.vehicle}-delivery`);
  }
  state.completedObjectives = completed;
  const expected = TOWN_LEVELS.find((level) => level.id === state.id)!.objectives;
  state.won = expected.every((objective) => completed.includes(objective.id));
  state.turns += 1;
  state.trace = [...state.trace, message].slice(-10);
  return freeze({ state, feedback: { kind, message }, cue: state.won ? "win" : cue, won: state.won });
}

type DeliveryOutcome = { ok: true; behavior: string } | { ok: false; reason: string };
interface DeliveryVehicle { deliver(order: HarborOrder): DeliveryOutcome }
class Truck implements DeliveryVehicle {
  deliver(order: HarborOrder): DeliveryOutcome {
    return order.terrain === "road" && order.weight <= 12
      ? { ok: true, behavior: "Truck.deliver rolls along the road to Hilltop Mill with the heavy crate." }
      : { ok: false, reason: "Truck needs a road route. It cannot sail to the island or fly to a rooftop." };
  }
}
class Boat implements DeliveryVehicle {
  deliver(order: HarborOrder): DeliveryOutcome {
    return order.terrain === "water" && order.weight <= 8
      ? { ok: true, behavior: "Boat.deliver sails across the water to Harbor Island with the tea." }
      : { ok: false, reason: "Boat needs a water route. It cannot drive up the road or land on a rooftop." };
  }
}
class Drone implements DeliveryVehicle {
  deliver(order: HarborOrder): DeliveryOutcome {
    return order.terrain === "rooftop" && order.weight <= 2
      ? { ok: true, behavior: "Drone.deliver flies the express medicine directly up to Rooftop Clinic." }
      : { ok: false, reason: "Drone handles rooftop express parcels up to 2 kg. Choose another vehicle for this route or weight." };
  }
}
const VEHICLES: Record<VehicleKind, DeliveryVehicle> = { truck: new Truck(), boat: new Boat(), drone: new Drone() };

/** Invalid operations return the exact previous state. A guarded direct-write records learning, never money. */
export function actTown(state: TownState, action: TownAction): TownResult {
  if (state.won) return unchanged(state, "This mission is complete. Replay it from the map to start fresh.", "info");
  if (state.turns >= MAX_TOWN_TURNS) return unchanged(state, "This work session has reached 40 actions. Replay the mission for a fresh start.");
  if (!action || typeof action !== "object") return unchanged(state, "Choose an action in this mission.");

  if (state.id === "parcel-post") {
    if (action.type === "build-parcel") {
      if (!["books", "tea"].includes(action.contents)) return unchanged(state, "A Parcel needs books or tea as its contents.");
      if (!["hilltop", "harbor"].includes(action.destination)) return unchanged(state, "Constructor rejected the destination. Choose hilltop or harbor.");
      if (!Number.isInteger(action.weight) || action.weight < 1 || action.weight > 5) return unchanged(state, "Constructor rejected the weight. A parcel must weigh a whole number from 1 to 5 kg.");
      if (state.parcels.length >= MAX_PARCELS) return unchanged(state, "The workbench holds six parcels. Remove an undelivered parcel to make room.");
      const parcel: Parcel = { id: `parcel-${state.nextParcelNumber}`, contents: action.contents, destination: action.destination, weight: action.weight, status: "ready" };
      return finish({ ...state, parcels: [...state.parcels, parcel], nextParcelNumber: state.nextParcelNumber + 1 }, `new Parcel("${parcel.contents}", "${parcel.destination}", ${parcel.weight}) created ${parcel.id}. Its fields now belong to this object.`, "create");
    }
    if (action.type === "discard-parcel" || action.type === "dispatch-parcel") {
      const parcel = state.parcels.find((entry) => entry.id === action.parcelId);
      if (!parcel) return unchanged(state, "Choose a parcel you have already constructed.");
      if (parcel.status === "delivered") return unchanged(state, "That parcel has already been delivered.");
      if (action.type === "discard-parcel") return finish({ ...state, parcels: state.parcels.filter((entry) => entry.id !== parcel.id) }, `${parcel.id} was removed from the workbench. Construct a new parcel with the correct arguments.`, "tap", "info");
      const order = PARCEL_ORDERS.find((entry) => entry.contents === parcel.contents && entry.destination === parcel.destination && entry.weight === parcel.weight);
      if (!order) return unchanged(state, "This parcel does not match either order. Nia needs books at Hilltop, 2 kg; Sol needs tea at Harbor, 1 kg. Build a replacement with those constructor arguments.");
      if (state.deliveredOrders.includes(order.id)) return unchanged(state, `${order.recipient}'s order is already fulfilled. Construct the other customer's parcel.`);
      return finish({ ...state, parcels: state.parcels.map((entry) => entry.id === parcel.id ? { ...entry, status: "delivered" } : entry), deliveredOrders: [...state.deliveredOrders, order.id] }, `${parcel.id} delivered ${parcel.weight} kg of ${parcel.contents} to ${order.recipient} at ${parcel.destination}. The dispatch used the object's stored fields.`, "deliver");
    }
    return unchanged(state, "Use the parcel constructor and dispatch controls at the post office.");
  }

  if (state.id === "pocket-bank") {
    if (action.type === "direct-write") {
      if (!Number.isFinite(action.value)) return unchanged(state, "Choose a finite amount for the attempted direct write.");
      if (state.guardDemonstrated) return unchanged(state, "Direct writes remain blocked. Use the wallet's methods to change its balance.", "info");
      return finish({ ...state, guardDemonstrated: true }, `wallet.balance = ${action.value} was blocked: balance is private. Your balance stays ${state.balance}; your friend's stays ${state.friendBalance}.`, "error", "error");
    }
    if (action.type === "deposit") {
      if (!Number.isInteger(action.amount) || action.amount <= 0) return unchanged(state, "deposit(amount) requires a positive whole number. No coins changed.");
      if (state.totalDeposited + action.amount > 3) return unchanged(state, "You brought 3 coins for this errand. Deposit only the coins you still have; no coins changed.");
      return finish({ ...state, balance: state.balance + action.amount, totalDeposited: state.totalDeposited + action.amount }, `wallet.deposit(${action.amount}) changed your balance from ${state.balance} to ${state.balance + action.amount}. Your friend's wallet still has ${state.friendBalance}.`, "collect");
    }
    if (action.type === "buy-ticket") {
      if (state.ticketPurchased) return unchanged(state, "You already have your ticket. No second purchase was made.");
      if (state.balance < TICKET_PRICE) return unchanged(state, `buyTicket() needs ${TICKET_PRICE} coins, but you have ${state.balance}. The wallet rejected the purchase and kept the balance unchanged.`);
      return finish({ ...state, balance: state.balance - TICKET_PRICE, ticketPurchased: true }, `wallet.buyTicket() paid ${TICKET_PRICE} coins. Your balance is ${state.balance - TICKET_PRICE}; the invariant balance >= 0 still holds.`, "deliver");
    }
    return unchanged(state, "Use a wallet method or try the guarded direct balance write.");
  }

  if (action.type !== "deliver-order") return unchanged(state, "Choose an order and a DeliveryVehicle, then call deliver(order).");
  const order = state.orders.find((entry) => entry.id === action.orderId);
  if (!order) return unchanged(state, "Choose one of the three harbor delivery orders.");
  if (order.delivered) return unchanged(state, "That order is already delivered. Pick an outstanding order.");
  if (!["truck", "boat", "drone"].includes(action.vehicle)) return unchanged(state, "Choose Truck, Boat or Drone as the DeliveryVehicle.");
  const vehicle: DeliveryVehicle = VEHICLES[action.vehicle];
  // This is an actual polymorphic method call: each object supplies its implementation.
  const outcome = vehicle.deliver(order);
  if (!outcome.ok) return unchanged(state, `${outcome.reason} This order remains undelivered.`);
  const className = HARBOR_VEHICLES.find((entry) => entry.id === action.vehicle)!.className;
  const trace = `DeliveryVehicle vehicle = new ${className}(); vehicle.deliver(order) → ${outcome.behavior}`;
  return finish({ ...state, orders: state.orders.map((entry) => entry.id === order.id ? { ...entry, delivered: true, vehicle: action.vehicle } : entry), lastDispatch: trace }, trace, "deliver");
}
