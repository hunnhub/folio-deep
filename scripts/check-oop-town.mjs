// Run: node --import ./scripts/ts-loader.mjs scripts/check-oop-town.mjs
import assert from "node:assert/strict";
import {
  TOWN_LEVELS, MAX_TOWN_TURNS, MAX_PARCELS, createTownState, actTown,
} from "../lib/oop-game/town-engine.ts";

const build = (contents, destination, weight) => ({ type: "build-parcel", contents, destination, weight });
const dispatch = (parcelId) => ({ type: "dispatch-parcel", parcelId });
const deposit = (amount) => ({ type: "deposit", amount });
const deliver = (orderId, vehicle) => ({ type: "deliver-order", orderId, vehicle });
const step = (state, action) => actTown(state, action).state;
const fail = (state, action, pattern) => {
  const result = actTown(state, action);
  assert.equal(result.feedback.kind, "error");
  assert.match(result.feedback.message, pattern);
  assert.equal(result.state, state, "rejected operations must preserve the exact state");
  return result;
};

assert.deepEqual(TOWN_LEVELS.map((level) => level.number), [4, 5, 6]);
let post = createTownState("parcel-post");
const initialPost = post;
fail(post, build("books", "moon", 2), /destination/);
for (const weight of [0, -1, 1.5, 6, NaN, Infinity]) fail(post, build("books", "hilltop", weight), /weight/);
fail(post, dispatch("missing"), /already constructed/);
post = step(post, build("books", "hilltop", 2));
const firstSnapshot = post;
post = step(post, build("tea", "harbor", 1));
assert.deepEqual(post.parcels[0], firstSnapshot.parcels[0], "later constructor arguments cannot rewrite a built object");
assert.equal(firstSnapshot.parcels.length, 1, "previous snapshots remain untouched");
assert.notEqual(post.parcels[0].id, post.parcels[1].id, "each constructor makes a different object");
assert.throws(() => { post.parcels[0].weight = 3; }, TypeError);
post = step(post, dispatch("parcel-1"));
assert.equal(firstSnapshot.parcels[0].status, "ready", "dispatch cannot mutate a prior object snapshot");
assert.equal(post.won, false, "one fulfilled order cannot win the mission");
fail(post, dispatch("parcel-1"), /already been delivered/);
post = step(post, dispatch("parcel-2"));
assert.equal(post.won, true);
assert.equal(post.deliveredOrders.length, 2);
assert.equal(post.completedObjectives.length, 2);
assert.deepEqual(createTownState("parcel-post"), initialPost, "replay resets constructor state");
const wrong = step(initialPost, build("books", "harbor", 3));
fail(wrong, dispatch("parcel-1"), /does not match/);
let full = initialPost;
for (let index = 0; index < MAX_PARCELS; index += 1) full = step(full, build("books", "harbor", 3));
fail(full, build("tea", "harbor", 1), /six parcels/);
full = step(full, { type: "discard-parcel", parcelId: "parcel-1" });
assert.equal(step(full, build("tea", "harbor", 1)).parcels.length, MAX_PARCELS, "discard recovers a full workbench");

let bank = createTownState("pocket-bank");
const initialBank = bank;
fail(bank, { type: "buy-ticket" }, /rejected the purchase/);
for (const amount of [0, -1, 0.5, NaN, Infinity]) fail(bank, deposit(amount), /positive whole/);
fail(bank, deposit(4), /brought 3 coins/);
const guarded = actTown(bank, { type: "direct-write", value: 99 });
assert.equal(guarded.feedback.kind, "error");
assert.equal(guarded.state.balance, 5, "private write never changes money");
assert.equal(guarded.state.friendBalance, 8);
assert.equal(guarded.state.guardDemonstrated, true, "the guard demonstration records learning");
assert.equal(initialBank.guardDemonstrated, false);
bank = step(guarded.state, deposit(3));
assert.equal(bank.balance, 8);
assert.equal(bank.friendBalance, 8);
assert.equal(bank.won, false);
bank = step(bank, { type: "buy-ticket" });
assert.equal(bank.won, true);
assert.equal(bank.balance, 1);
assert.equal(bank.friendBalance, 8);
assert.equal(bank.ticketPurchased, true);
assert.deepEqual(createTownState("pocket-bank"), initialBank);
const withoutGuard = step(step(initialBank, deposit(3)), { type: "buy-ticket" });
assert.equal(withoutGuard.won, false, "buying alone cannot skip the encapsulation objective");
assert.equal(step(withoutGuard, { type: "direct-write", value: 99 }).won, true, "the learning guard remains recoverable after purchase");
let splitDeposit = step(initialBank, deposit(2));
splitDeposit = step(splitDeposit, { type: "buy-ticket" });
assert.equal(splitDeposit.balance, 0);
fail(splitDeposit, { type: "buy-ticket" }, /already have/);
splitDeposit = step(splitDeposit, deposit(1));
splitDeposit = step(splitDeposit, { type: "direct-write", value: 42 });
assert.equal(splitDeposit.won, true, "valid split deposits preserve the business rule and remain solvable");

let harbor = createTownState("harbor-dispatch");
const initialHarbor = harbor;
fail(harbor, deliver("mill-crate", "drone"), /up to 2 kg/);
fail(harbor, deliver("island-tea", "truck"), /cannot sail/);
fail(harbor, deliver("rooftop-medicine", "boat"), /cannot drive/);
fail(harbor, deliver("missing", "truck"), /three harbor/);
fail(harbor, deliver("mill-crate", "__proto__"), /Choose Truck/);
for (const [orderId, vehicle, implementation] of [["mill-crate", "truck", "Truck.deliver"], ["island-tea", "boat", "Boat.deliver"], ["rooftop-medicine", "drone", "Drone.deliver"]]) {
  const previous = harbor;
  harbor = step(harbor, deliver(orderId, vehicle));
  assert.match(harbor.lastDispatch, /vehicle\.deliver\(order\)/);
  assert.ok(harbor.lastDispatch.includes(implementation), "runtime object chooses its own implementation");
  assert.equal(previous.orders.find((order) => order.id === orderId).delivered, false);
  assert.equal(harbor.orders.find((order) => order.id === orderId).vehicle, vehicle);
  if (vehicle !== "drone") assert.equal(harbor.won, false, "every distinct implementation is required");
}
assert.equal(harbor.won, true);
assert.equal(new Set(harbor.orders.map((order) => order.vehicle)).size, 3);
assert.deepEqual(createTownState("harbor-dispatch"), initialHarbor);
const oneDelivery = step(initialHarbor, deliver("mill-crate", "truck"));
fail(oneDelivery, deliver("mill-crate", "truck"), /already delivered/);
assert.equal(actTown(harbor, deliver("mill-crate", "truck")).state, harbor, "completed missions cannot be mutated");

// Repeated legitimate construction/removal remains bounded, with a recoverable replay boundary.
let bounded = initialPost;
for (let index = 0; index < MAX_TOWN_TURNS / 2; index += 1) {
  bounded = step(bounded, build("books", "harbor", 3));
  bounded = step(bounded, { type: "discard-parcel", parcelId: bounded.parcels[0].id });
}
assert.equal(bounded.turns, MAX_TOWN_TURNS);
assert.ok(bounded.trace.length <= 10);
fail(bounded, build("books", "hilltop", 2), /40 actions/);
for (const state of [post, bank, harbor]) {
  assert.ok(Object.isFrozen(state));
  assert.ok(Object.isFrozen(state.trace));
}
fail(initialBank, build("books", "hilltop", 2), /wallet/);
assert.throws(() => createTownState("missing"), /Unknown/);
console.log("Object Grove town: constructor snapshots/orders, private balance guards and invariants, three polymorphic deliveries, recovery, replay, immutability and bounds passed.");
