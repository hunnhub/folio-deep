/** A bounded, deterministic OOP puzzle simulation. No timers, DOM, eval or dependencies. */
export const MAX_COMMANDS = 32;

export type ReferenceName = "pip" | "moss";
export type Direction = "north" | "east" | "south" | "west";
export type CommandType = "create" | "move" | "collect" | "deliver" | "charge" | "alias";
export type Command =
  | { type: "create"; ref: ReferenceName }
  | { type: "move"; ref: ReferenceName; direction: Direction }
  | { type: "collect" | "deliver" | "charge"; ref: ReferenceName }
  | { type: "alias"; ref: ReferenceName; source: ReferenceName };

export type Position = { x: number; y: number };
export type Robot = Position & {
  id: string;
  name: string;
  color: string;
  energy: number;
  maxEnergy: number;
  carrying: string | null;
};
export type Pickup = Position & { id: string; color: string };
export type Dock = Position & { id: string; color: string; delivered: boolean };
export type Objective = { id: string; label: string };
export type GameEvent = { type: CommandType; ref: ReferenceName; robotId: string; itemId?: string };
export type GameState = {
  robots: Robot[];
  references: Partial<Record<ReferenceName, string>>;
  pickups: Pickup[];
  docks: Dock[];
  events: GameEvent[];
  completedObjectives: string[];
  won: boolean;
};
export type GameLevel = {
  id: string;
  number: number;
  title: string;
  concept: string;
  brief: string;
  mission: string;
  hint: string;
  debrief: string;
  lessonSlug: string;
  cols: number;
  rows: number;
  obstacles: Position[];
  spawns: Record<ReferenceName, Position>;
  pickups: Pickup[];
  docks: Dock[];
  initialReferences: ReferenceName[];
  allowedReferences: ReferenceName[];
  availableCommands: CommandType[];
  objectives: Objective[];
};
export type Feedback = { kind: "info" | "success" | "error"; message: string };
export type GameFrame = {
  /** The initial frame is 0; command n produces frame n + 1. */
  index: number;
  command: Command | null;
  state: GameState;
  feedback: Feedback;
};
export type ProgramResult = {
  frames: GameFrame[];
  state: GameState;
  status: "won" | "incomplete" | "error";
  /** Zero-based index in the submitted program. */
  errorIndex: number | null;
};

const COLORS: Record<ReferenceName, string> = { pip: "#eab951", moss: "#75c8a6" };
const DIRECTIONS: Record<Direction, Position> = {
  north: { x: 0, y: -1 }, east: { x: 1, y: 0 },
  south: { x: 0, y: 1 }, west: { x: -1, y: 0 },
};

function freeze<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

export const LEVELS: GameLevel[] = freeze([
  {
    id: "first-object", number: 1, title: "A little life", concept: "Classes & objects",
    brief: "The grove needs a courier. A Robot class is the blueprint; new Robot() brings one little robot into the world.",
    mission: "Create Pip, collect the sunseed, and deliver it to the empty planter.",
    hint: "Start with new Robot(). Move east twice, collect, then move east twice and deliver. A method acts on the object reached by pip.",
    debrief: "Robot is the class. new Robot() created one object, and pip is the reference that lets you call its methods. Moving and collecting changed that object's fields.",
    lessonSlug: "02-classes-and-objects", cols: 7, rows: 5,
    obstacles: [{ x: 2, y: 1 }, { x: 3, y: 1 }, { x: 4, y: 1 }, { x: 3, y: 2 }],
    spawns: { pip: { x: 1, y: 3 }, moss: { x: 1, y: 1 } },
    pickups: [{ id: "sunseed", x: 3, y: 3, color: "#eab951" }],
    docks: [{ id: "sun-planter", x: 5, y: 3, color: "#eab951", delivered: false }],
    initialReferences: [], allowedReferences: ["pip"],
    availableCommands: ["create", "move", "collect", "deliver", "charge"],
    objectives: [{ id: "create", label: "Create a Robot object" }, { id: "collect", label: "Collect the sunseed" }, { id: "deliver", label: "Bring the planter to life" }],
  },
  {
    id: "independent-state", number: 2, title: "Room for two", concept: "Independent object state",
    brief: "One blueprint can build two couriers. Each new Robot() gets its own position, energy and cargo. Pip's work won't move Moss.",
    mission: "Create Pip and Moss. Help each courier collect a seed and restore a planter.",
    hint: "Create both robots. Pip follows the top lane and Moss follows the bottom lane: east, collect, east, east, east, deliver. Watch their separate energy meters.",
    debrief: "The same Robot class produced two different objects. Each held its own position, energy and cargo. Calling pip.move(...) never changed Moss's fields.",
    lessonSlug: "02-classes-and-objects", cols: 7, rows: 5,
    obstacles: [{ x: 0, y: 2 }, { x: 3, y: 2 }, { x: 6, y: 2 }],
    spawns: { pip: { x: 1, y: 1 }, moss: { x: 1, y: 3 } },
    pickups: [{ id: "sunseed", x: 2, y: 1, color: "#eab951" }, { id: "moonseed", x: 2, y: 3, color: "#75c8a6" }],
    docks: [{ id: "sun-planter", x: 5, y: 1, color: "#eab951", delivered: false }, { id: "moon-planter", x: 5, y: 3, color: "#75c8a6", delivered: false }],
    initialReferences: [], allowedReferences: ["pip", "moss"],
    availableCommands: ["create", "move", "collect", "deliver", "charge"],
    objectives: [{ id: "two-objects", label: "Build two separate Robot objects" }, { id: "pip-delivery", label: "Make a delivery with Pip" }, { id: "moss-delivery", label: "Make a delivery with Moss" }],
  },
  {
    id: "shared-reference", number: 3, title: "Two names, one friend", concept: "References & aliasing",
    brief: "Pip is already here. Give that same robot a second reference called moss. Assignment copies the reference; it doesn't build another robot.",
    mission: "Collect the seed through pip. Assign moss = pip, then use moss to deliver it. Keep exactly one Robot object.",
    hint: "Through pip: east, collect, north, north, east, east, east. Add moss = pip, then moss.deliver(). Both reference arrows should point at robot-1.",
    debrief: "moss = pip copied a reference to the existing object. No second robot was created. Both names reached the same position, energy and cargo, so moss delivered the seed that pip collected.",
    lessonSlug: "03-references", cols: 7, rows: 5,
    obstacles: [{ x: 3, y: 2 }, { x: 4, y: 2 }, { x: 5, y: 2 }],
    spawns: { pip: { x: 1, y: 3 }, moss: { x: 1, y: 1 } },
    pickups: [{ id: "sunseed", x: 2, y: 3, color: "#eab951" }],
    docks: [{ id: "sun-planter", x: 5, y: 1, color: "#eab951", delivered: false }],
    initialReferences: ["pip"], allowedReferences: ["pip", "moss"],
    availableCommands: ["move", "collect", "deliver", "charge", "alias"],
    objectives: [{ id: "pip-collect", label: "Collect the seed through pip" }, { id: "alias", label: "Point moss at Pip's existing object" }, { id: "shared-delivery", label: "Deliver through moss with one object" }],
  },
]);

export function getLevel(levelId: string): GameLevel {
  const level = LEVELS.find((entry) => entry.id === levelId);
  if (!level) throw new Error(`Unknown Object Grove level: ${levelId}`);
  return level;
}

function makeRobot(ref: ReferenceName, level: GameLevel, index: number): Robot {
  return { id: `robot-${index}`, name: ref === "pip" ? "Pip" : "Moss", color: COLORS[ref], ...level.spawns[ref], energy: 7, maxEnergy: 7, carrying: null };
}

/** Every run starts here; no state from a previous run is retained. */
export function createInitialState(levelId: string): GameState {
  const level = getLevel(levelId);
  const state: GameState = {
    robots: [], references: {}, pickups: level.pickups.map((item) => ({ ...item })),
    docks: level.docks.map((dock) => ({ ...dock })), events: [], completedObjectives: [], won: false,
  };
  for (const ref of level.initialReferences) {
    const robot = makeRobot(ref, level, state.robots.length + 1);
    state.robots.push(robot);
    state.references[ref] = robot.id;
  }
  return freeze(state);
}

function cloneState(state: GameState): GameState {
  return {
    ...state, robots: state.robots.map((robot) => ({ ...robot })), references: { ...state.references },
    pickups: state.pickups.map((item) => ({ ...item })), docks: state.docks.map((dock) => ({ ...dock })),
    events: state.events.map((event) => ({ ...event })), completedObjectives: [...state.completedObjectives],
  };
}

function samePosition(a: Position, b: Position): boolean { return a.x === b.x && a.y === b.y; }

function updateObjectives(level: GameLevel, state: GameState): void {
  const completed = new Set<string>();
  if (level.id === "first-object") {
    if (state.robots.length === 1) completed.add("create");
    if (state.events.some((event) => event.type === "collect")) completed.add("collect");
    if (state.docks.every((dock) => dock.delivered)) completed.add("deliver");
  } else if (level.id === "independent-state") {
    if (state.robots.length === 2 && state.references.pip !== state.references.moss) completed.add("two-objects");
    if (state.events.some((event) => event.type === "deliver" && event.ref === "pip")) completed.add("pip-delivery");
    if (state.events.some((event) => event.type === "deliver" && event.ref === "moss")) completed.add("moss-delivery");
  } else {
    const pipCollection = state.events.find((event) => event.type === "collect" && event.ref === "pip");
    const shared = Boolean(state.references.pip && state.references.moss === state.references.pip && state.robots.length === 1);
    if (pipCollection) completed.add("pip-collect");
    if (shared) completed.add("alias");
    if (shared && pipCollection && state.events.some((event) => event.type === "deliver" && event.ref === "moss" && event.robotId === pipCollection.robotId && event.itemId === pipCollection.itemId)) completed.add("shared-delivery");
  }
  state.completedObjectives = level.objectives.filter((objective) => completed.has(objective.id)).map((objective) => objective.id);
  state.won = level.objectives.every((objective) => completed.has(objective.id)) && state.docks.every((dock) => dock.delivered);
}

function isReference(value: unknown): value is ReferenceName { return value === "pip" || value === "moss"; }

/** Validate each instruction before changing state. A failed instruction never partially executes. */
function execute(level: GameLevel, state: GameState, command: Command): Feedback {
  if (!command || typeof command !== "object" || !level.availableCommands.includes(command.type)) return { kind: "error", message: "That instruction is not available in this level." };
  if (!isReference(command.ref) || !level.allowedReferences.includes(command.ref)) return { kind: "error", message: "Choose a reference available in this level." };
  const ref = command.ref;
  if (command.type === "create") {
    if (state.references[ref]) return { kind: "error", message: `${ref} already points to a robot. Use its methods instead of creating it again.` };
    if (state.robots.length >= 2) return { kind: "error", message: "This garden has room for two robot objects." };
    if (state.robots.some((robot) => samePosition(robot, level.spawns[ref]))) return { kind: "error", message: `The ${ref} launch pad is occupied. Move that robot first.` };
    const robot = makeRobot(ref, level, state.robots.length + 1);
    state.robots.push(robot); state.references[ref] = robot.id;
    state.events.push({ type: "create", ref, robotId: robot.id });
    return { kind: "success", message: `new Robot() created ${robot.name}. ${ref} now points to ${robot.id}.` };
  }
  if (command.type === "alias") {
    if (!isReference(command.source) || !level.allowedReferences.includes(command.source)) return { kind: "error", message: "Choose an existing reference to copy." };
    const source = state.references[command.source];
    if (!source) return { kind: "error", message: `${command.source} does not point to a robot yet.` };
    if (ref === command.source) return { kind: "error", message: "Choose a different reference name to make an alias." };
    if (state.references[ref] === source) return { kind: "error", message: `${ref} already points to the same robot as ${command.source}.` };
    state.references[ref] = source;
    state.events.push({ type: "alias", ref, robotId: source });
    return { kind: "success", message: `${ref} and ${command.source} now point to ${source}. Still ${state.robots.length} robot object${state.robots.length === 1 ? "" : "s"}.` };
  }
  const robot = state.robots.find((entry) => entry.id === state.references[ref]);
  if (!robot) return { kind: "error", message: `${ref} does not point to a robot yet. Create one with new Robot()${level.availableCommands.includes("alias") ? " or copy an existing reference" : ""}.` };
  if (command.type === "move") {
    if (!Object.prototype.hasOwnProperty.call(DIRECTIONS, command.direction)) return { kind: "error", message: "Choose north, east, south or west." };
    const delta = DIRECTIONS[command.direction];
    if (robot.energy <= 0) return { kind: "error", message: `${robot.name} is out of energy. Charge at a launch pad or planter before moving.` };
    const next = { x: robot.x + delta.x, y: robot.y + delta.y };
    if (next.x < 0 || next.x >= level.cols || next.y < 0 || next.y >= level.rows) return { kind: "error", message: "That move leaves the floating garden. Try another direction." };
    if (level.obstacles.some((obstacle) => samePosition(obstacle, next))) return { kind: "error", message: "A garden rock blocks that tile. Find a path around it." };
    if (state.robots.some((other) => other.id !== robot.id && samePosition(other, next))) return { kind: "error", message: "Another robot is on that tile. Each object needs its own space." };
    robot.x = next.x; robot.y = next.y; robot.energy -= 1;
    state.events.push({ type: "move", ref, robotId: robot.id });
    return { kind: "info", message: `${ref} moved ${command.direction}. ${robot.name} has ${robot.energy}/${robot.maxEnergy} energy.` };
  }
  if (command.type === "collect") {
    if (robot.carrying) return { kind: "error", message: `${robot.name} already carries a seed. Deliver it before collecting another.` };
    const item = state.pickups.find((pickup) => samePosition(pickup, robot));
    if (!item) return { kind: "error", message: "No seed on this tile. Move onto a glowing seed, then collect." };
    robot.carrying = item.id; state.pickups = state.pickups.filter((pickup) => pickup.id !== item.id);
    state.events.push({ type: "collect", ref, robotId: robot.id, itemId: item.id });
    return { kind: "success", message: `${ref} collected the ${item.id}. The cargo belongs to ${robot.id}.` };
  }
  if (command.type === "deliver") {
    if (!robot.carrying) return { kind: "error", message: `${robot.name} has no seed to deliver. Collect one first.` };
    const dock = state.docks.find((entry) => samePosition(entry, robot));
    if (!dock) return { kind: "error", message: "Move onto an empty planter before delivering." };
    if (dock.delivered) return { kind: "error", message: "This planter is already blooming. Find an empty one." };
    const item = level.pickups.find((entry) => entry.id === robot.carrying);
    if (item?.color !== dock.color) return { kind: "error", message: "Match the seed's color to its planter." };
    state.events.push({ type: "deliver", ref, robotId: robot.id, itemId: robot.carrying });
    robot.carrying = null; dock.delivered = true;
    return { kind: "success", message: `${ref} delivered the seed. A new corner of the grove is blooming!` };
  }
  const atCharger = (level.availableCommands.includes("create") ? level.allowedReferences : level.initialReferences)
    .some((name) => samePosition(level.spawns[name], robot)) || state.docks.some((dock) => samePosition(dock, robot));
  if (!atCharger) return { kind: "error", message: "Charge on a launch pad or planter. Other tiles don't have power." };
  if (robot.energy === robot.maxEnergy) return { kind: "error", message: `${robot.name}'s energy is already full.` };
  robot.energy = robot.maxEnergy;
  state.events.push({ type: "charge", ref, robotId: robot.id });
  return { kind: "success", message: `${robot.name} is recharged to ${robot.maxEnergy}.` };
}

/** The first error stops execution. Frames are deeply frozen snapshots, safe to animate or scrub. */
export function runProgram(levelId: string, commands: readonly Command[]): ProgramResult {
  const level = getLevel(levelId);
  let state = createInitialState(levelId);
  const frames: GameFrame[] = [{ index: 0, command: null, state, feedback: { kind: "info", message: level.mission } }];
  if (commands.length > MAX_COMMANDS) {
    frames.push({ index: 1, command: null, state, feedback: { kind: "error", message: `Keep your program to ${MAX_COMMANDS} instructions. Remove some steps and try again.` } });
    return freeze({ frames, state, status: "error", errorIndex: MAX_COMMANDS });
  }
  for (let index = 0; index < commands.length; index += 1) {
    const next = cloneState(state);
    const feedback = execute(level, next, commands[index]);
    if (feedback.kind !== "error") { updateObjectives(level, next); state = freeze(next); }
    frames.push({ index: index + 1, command: { ...commands[index] }, state, feedback });
    if (feedback.kind === "error") return freeze({ frames, state, status: "error", errorIndex: index });
  }
  return freeze({ frames, state, status: state.won ? "won" : "incomplete", errorIndex: null });
}

/** Java-style notation for the visual program; these instructions never execute arbitrary code. */
export function formatCommand(command: Command): string {
  switch (command.type) {
    case "create": return `Robot ${command.ref} = new Robot();`;
    case "move": return `${command.ref}.move(${command.direction.toUpperCase()});`;
    case "alias": return `Robot ${command.ref} = ${command.source};`;
    default: return `${command.ref}.${command.type}();`;
  }
}
