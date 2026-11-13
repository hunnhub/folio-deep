// Run: node --import ./scripts/ts-loader.mjs scripts/check-oop-quarter.mjs
import assert from "node:assert/strict";
import {
  QUARTER_LEVELS, MAX_QUARTER_TURNS, Plant, Sunflower, Mint, Book,
  createQuarterState, actQuarter,
} from "../lib/oop-game/quarter-engine.ts";

const act = (state, action) => actQuarter(state, action).state;
const install = (module) => ({ type: "install-module", module });
const remove = (module) => ({ type: "remove-module", module });
const brew = (orderId) => ({ type: "brew-order", orderId });
const water = (plantId) => ({ type: "water-plant", plantId });
const care = (plantId, light) => ({ type: "care-plant", plantId, light });
const harvest = (plantId) => ({ type: "harvest-plant", plantId });
const compare = (comparisonId, prediction) => ({ type: "check-comparison", comparisonId, prediction });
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
const beforeBrew = cafe;
cafe = act(cafe, brew("latte"));
assert.equal(cafe.tank.water, 0);
assert.equal(beforeBrew.tank.water, 2, "brewing cannot mutate a prior tank snapshot");
assert.equal(cafe.won, false);
rejected(cafe, brew("espresso"), /Refill first/);
rejected(cafe, brew("latte"), /already served/);
cafe = act(cafe, { type: "refill-tank" });
assert.equal(cafe.tank.water, 3);
assert.deepEqual(cafe.modules, ["grinder", "steamer"], "refill cannot change fitted components");
rejected(cafe, { type: "refill-tank" }, /already full/);
const beforeSwap = cafe;
cafe = act(act(cafe, remove("steamer")), install("tea-basket"));
assert.equal(cafe.tank.water, beforeSwap.tank.water, "module swaps do not replace or reset the tank");
assert.deepEqual(initialCafe, createQuarterState("cafe-composition"));

const plantSolution = [water("sunflower"), water("sunflower"), care("sunflower", "sun"), harvest("sunflower"), water("mint"), water("mint"), care("mint", "shade"), harvest("mint")];
const garden = solve("glasshouse-inheritance", plantSolution);
assert.ok(garden.plants.every((plant) => plant.harvested && plant.water === 2));
assert.equal(Sunflower.prototype.water, Plant.prototype.water, "Sunflower must inherit the shared method implementation");
assert.equal(Mint.prototype.water, Plant.prototype.water, "Mint must inherit the same implementation");
let glasshouse = createQuarterState("glasshouse-inheritance");
const initialGlasshouse = glasshouse;
rejected(glasshouse, care("sunflower", "shade"), /needs sunlight/);
rejected(glasshouse, care("mint", "sun"), /needs shade/);
rejected(glasshouse, harvest("mint"), /2\/2 water/);
rejected(glasshouse, water("fern"), /Choose Sunflower/);
glasshouse = act(glasshouse, water("sunflower"));
assert.equal(glasshouse.plants[0].water, 1);
assert.equal(glasshouse.plants[1].water, 0, "shared implementation must preserve separate receiver state");
assert.equal(initialGlasshouse.plants[0].water, 0);
glasshouse = act(glasshouse, water("sunflower"));
rejected(glasshouse, water("sunflower"), /overwater/);
rejected(glasshouse, harvest("sunflower"), /sunlight/);
glasshouse = act(act(glasshouse, care("sunflower", "sun")), harvest("sunflower"));
assert.equal(glasshouse.won, false, "one harvested plant cannot complete both objects' goals");
rejected(glasshouse, water("sunflower"), /already been harvested/);
assert.deepEqual(initialGlasshouse, createQuarterState("glasshouse-inheritance"));

const librarySolution = [compare("identity-copy", false), compare("value-copy", true), compare("identity-alias", true), { type: "lend-book", ref: "original" }];
const loans = solve("library-equality", librarySolution);
const original = loans.books.find((book) => book.id === loans.references.original);
const bookmark = loans.books.find((book) => book.id === loans.references.bookmark);
const reprint = loans.books.find((book) => book.id === loans.references.reprint);
assert.equal(original, bookmark, "aliases must reach exactly the same loan record");
assert.equal(original.onLoan, true);
assert.equal(reprint.onLoan, false, "equal ISBN does not share mutable loan state");
assert.equal(original.isbn, reprint.isbn);
assert.notEqual(original.id, reprint.id);
assert.equal(new Book("A", "isbn-one", "Title").equals(new Book("B", "isbn-one", "Other printing")), true);
assert.equal(new Book("A", "isbn-one", "Title").equals(new Book("C", "isbn-two", "Title")), false, "Book.equals uses ISBN rather than title or id");
let library = createQuarterState("library-equality");
const initialLibrary = library;
rejected(library, compare("identity-copy", true), /is false/);
rejected(library, compare("value-copy", false), /is true/);
rejected(library, compare("identity-alias", false), /is true/);
rejected(library, compare("missing", true), /Choose a comparison/);
rejected(library, { type: "lend-book", ref: "original" }, /all three comparisons/);
for (const action of librarySolution.slice(0, -1)) library = act(library, action);
assert.equal(library.won, false, "correct predictions cannot skip observing shared loan state");
rejected(library, { type: "lend-book", ref: "reprint" }, /separate reprint/);
const aliasedLoan = act(library, { type: "lend-book", ref: "bookmark" });
assert.equal(aliasedLoan.won, true, "lending through the alias changes the same object");
assert.deepEqual(initialLibrary, createQuarterState("library-equality"));
assert.throws(() => { loans.references.bookmark = "Book@2"; }, TypeError);
assert.throws(() => { loans.books[0].onLoan = false; }, TypeError);

let capped = createQuarterState("cafe-composition");
for (let index = 0; index < MAX_QUARTER_TURNS / 2; index += 1) capped = act(act(capped, install("grinder")), remove("grinder"));
assert.equal(capped.turns, MAX_QUARTER_TURNS);
assert.equal(capped.trace.length, 10);
rejected(capped, install("grinder"), /40 actions/);
assert.equal(actQuarter(served, install("grinder")).state, served, "finished missions stay frozen");
rejected(initialCafe, water("mint"), /café/);
assert.throws(() => createQuarterState("missing"), /Unknown/);
console.log("Object Grove quarter: composition/delegation, tank and module bounds, inherited water with independent state, identity/custom equality/alias loans, immutable recovery and replay passed.");
