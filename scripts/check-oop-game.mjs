// Run: node --import ./scripts/ts-loader.mjs scripts/check-oop-game.mjs
import assert from "node:assert/strict";
import { LEVELS, MAX_COMMANDS, createInitialState, formatCommand, getLevel, runProgram } from "../lib/oop-game/engine.ts";

const create = (ref) => ({ type: "create", ref });
const move = (ref, direction) => ({ type: "move", ref, direction });
const action = (type, ref) => ({ type, ref });
const alias = (ref, source) => ({ type: "alias", ref, source });
const east = (ref, count = 1) => Array.from({ length: count }, () => move(ref, "east"));
const lane = (ref) => [...east(ref), action("collect", ref), ...east(ref, 3), action("deliver", ref)];
const solutions = [
  [create("pip"), ...east("pip", 2), action("collect", "pip"), ...east("pip", 2), action("deliver", "pip")],
  [create("pip"), create("moss"), ...lane("pip"), ...lane("moss")],
  [...east("pip"), action("collect", "pip"), move("pip", "north"), move("pip", "north"), ...east("pip", 3), alias("moss", "pip"), action("deliver", "moss")],
];

for (const [index, level] of LEVELS.entries()) {
  const program = solutions[index];
  assert.ok(program.length <= 16, `${level.id}: early levels should stay short`);
  const result = runProgram(level.id, program);
  assert.equal(result.status, "won", `${level.id}: ${result.frames.at(-1).feedback.message}`);
  assert.equal(result.frames.length, program.length + 1);
  assert.equal(result.state.completedObjectives.length, level.objectives.length);
  assert.ok(result.state.docks.every((dock) => dock.delivered));
  assert.equal(result.errorIndex, null);
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.frames));
  assert.ok(Object.isFrozen(result.state.robots[0]));
  assert.deepEqual(runProgram(level.id, program), result, "replays must be deterministic");
  assert.equal(runProgram(level.id, program.slice(0, -1)).state.won, false, "partial progress cannot complete a level");
}

const initial = createInitialState("first-object");
assert.equal(initial.robots.length, 0);
const first = runProgram("first-object", [create("pip"), move("pip", "east")]);
assert.equal(first.frames[1].state.robots[0].x, 1, "later moves cannot mutate old snapshots");
assert.equal(first.frames[2].state.robots[0].x, 2);
assert.throws(() => { first.frames[1].state.robots[0].x = 99; }, TypeError);
assert.equal(createInitialState("first-object").robots.length, 0, "reset starts fresh");
assert.deepEqual(createInitialState("first-object"), initial);
assert.equal(getLevel("shared-reference").initialReferences[0], "pip");
assert.throws(() => getLevel("missing"), /Unknown/);

const independent = runProgram("independent-state", [create("pip"), create("moss"), ...east("pip"), action("collect", "pip")]);
const [pip, moss] = independent.state.robots;
assert.notEqual(pip.id, moss.id);
assert.equal(pip.x, 2);
assert.equal(pip.energy, 6);
assert.equal(pip.carrying, "sunseed");
assert.equal(moss.x, 1);
assert.equal(moss.energy, 7);
assert.equal(moss.carrying, null);
assert.equal(independent.state.won, false);

const shared = runProgram("shared-reference", [alias("moss", "pip"), move("moss", "east"), action("collect", "pip")]);
assert.equal(shared.state.references.moss, shared.state.references.pip);
assert.equal(shared.state.robots.length, 1, "assignment cannot create an object");
assert.equal(shared.state.robots[0].x, 2);
assert.equal(shared.state.robots[0].carrying, "sunseed");
assert.equal(shared.frames[1].state.robots[0].x, 1);
const wrongReference = [...solutions[2]];
wrongReference[wrongReference.length - 1] = action("deliver", "pip");
assert.equal(runProgram("shared-reference", wrongReference).status, "incomplete", "alias level must deliver through the shared reference");
assert.equal(runProgram("shared-reference", [create("moss")]).status, "error", "level three must keep one object");

function expectError(level, program, pattern) {
  const result = runProgram(level, program);
  assert.equal(result.status, "error");
  assert.match(result.frames.at(-1).feedback.message, pattern);
  assert.equal(result.frames.at(-1).state, result.frames.at(-2).state, "failed instruction must leave state unchanged");
  return result;
}
expectError("first-object", [move("pip", "east")], /does not point/);
expectError("first-object", [create("pip"), create("pip")], /already points/);
expectError("first-object", [create("moss")], /available/);
expectError("first-object", [create("pip"), action("collect", "pip")], /No seed/);
expectError("first-object", [create("pip"), action("deliver", "pip")], /no seed/);
expectError("first-object", [create("pip"), ...east("pip", 2), action("collect", "pip"), action("collect", "pip")], /already carries/);
expectError("first-object", [create("pip"), ...east("pip", 2), action("collect", "pip"), action("deliver", "pip")], /empty planter/);
expectError("first-object", [create("pip"), move("pip", "north"), move("pip", "east"), move("pip", "east")], /rock/);
expectError("first-object", [create("pip"), move("pip", "west"), move("pip", "west")], /leaves/);
expectError("first-object", [create("pip"), move("pip", "east"), action("charge", "pip")], /launch pad or planter/);
expectError("first-object", [create("pip"), action("charge", "pip")], /already full/);
expectError("shared-reference", [action("collect", "moss")], /does not point/);
expectError("shared-reference", [alias("pip", "moss")], /does not point/);
expectError("shared-reference", [alias("pip", "pip")], /different reference/);
expectError("shared-reference", [alias("moss", "pip"), alias("moss", "pip")], /already points/);
expectError("first-object", [create("pip"), { type: "move", ref: "pip", direction: "up" }], /north, east/);
expectError("first-object", [create("pip"), { type: "move", ref: "pip", direction: "__proto__" }], /north, east/);
expectError("first-object", [create("pip"), ...Array.from({ length: 8 }, (_, i) => move("pip", i % 2 ? "west" : "east"))], /out of energy/);
expectError("independent-state", [create("pip"), create("moss"), move("pip", "south"), move("pip", "south")], /Another robot/);
expectError("independent-state", [create("pip"), ...east("pip"), action("collect", "pip"), move("pip", "south"), move("pip", "south"), ...east("pip", 3), action("deliver", "pip")], /seed's color/);

const charged = runProgram("first-object", [create("pip"), move("pip", "east"), move("pip", "west"), action("charge", "pip")]);
assert.equal(charged.status, "incomplete");
assert.equal(charged.state.robots[0].energy, 7);
const capped = runProgram("first-object", Array.from({ length: MAX_COMMANDS + 1 }, () => create("pip")));
assert.equal(capped.status, "error");
assert.equal(capped.state.robots.length, 0, "overlong programs must not start");
assert.match(capped.frames.at(-1).feedback.message, /32 instructions/);
const halted = expectError("first-object", [create("pip"), action("collect", "pip"), move("pip", "east")], /No seed/);
assert.equal(halted.errorIndex, 1);
assert.equal(halted.frames.length, 3, "execution halts at first error");
assert.equal(formatCommand(create("pip")), "Robot pip = new Robot();");
assert.equal(formatCommand(alias("moss", "pip")), "Robot moss = pip;");
assert.equal(formatCommand(move("pip", "east")), "pip.move(EAST);");
console.log("Object Grove: 3 complete solutions, independent state, alias identity, immutable traces, invalid actions, reset and command cap passed.");
