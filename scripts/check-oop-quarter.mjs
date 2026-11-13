// Run: node --import ./scripts/ts-loader.mjs scripts/check-oop-quarter.mjs
import assert from "node:assert/strict";
import {
  QUARTER_LEVELS,
  createQuarterState, actQuarter,
} from "../lib/oop-game/quarter-engine.ts";

const act = (state, action) => actQuarter(state, action).state;
const install = (module) => ({ type: "install-module", module });
const remove = (module) => ({ type: "remove-module", module });
const brew = (orderId) => ({ type: "brew-order", orderId });
function rejected(state, action, pattern) {
  const result = actQuarter(state, action);
  assert.equal(result.feedback.kind, "error");
  assert.equal(result.state, state, "invalid actions must preserve exact state identity");
  assert.match(result.feedback.message, pattern);
  return result;
}
function solve(id, actions) {
  let state = createQuarterState(id);
  for (const action of actions) {
    const result = actQuarter(state, action);
    assert.equal(result.feedback.kind, "success", result.feedback.message);
    state = result.state;
  }
  assert.equal(state.won, true, `${id}: all objectives must complete`);
  assert.ok(Object.isFrozen(state));
  assert.ok(Object.isFrozen(state.trace));
  return state;
}

assert.deepEqual(QUARTER_LEVELS.map((level) => level.number), [7, 8, 9]);
const cafeSolution = [install("grinder"), install("tea-basket"), brew("espresso"), brew("tea"), remove("tea-basket"), install("steamer"), { type: "refill-tank" }, brew("latte")];
const served = solve("cafe-composition", cafeSolution);
assert.deepEqual(served.deliveredOrders, ["espresso", "tea", "latte"]);
assert.equal(served.tank.water, 1);
assert.match(served.lastDelegation, /Grinder\.grind\(\).*Steamer\.steam\(\).*WaterTank\.take\(2\)/);
assert.deepEqual(solve("cafe-composition", cafeSolution), served, "replay must be deterministic");
let cafe = createQuarterState("cafe-composition");
const initialCafe = cafe;
rejected(cafe, brew("espresso"), /Grinder/);
rejected(cafe, install("__proto__"), /Choose Grinder/);
rejected(cafe, remove("steamer"), /not fitted/);
cafe = act(cafe, install("grinder"));
rejected(cafe, install("grinder"), /already fitted/);
cafe = act(cafe, install("steamer"));
rejected(cafe, install("tea-basket"), /two module slots/);
