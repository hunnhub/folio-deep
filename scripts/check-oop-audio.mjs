// Run: node --import ./scripts/ts-loader.mjs scripts/check-oop-audio.mjs
import assert from "node:assert/strict";
import { GroveAudio } from "../lib/oop-game/audio.ts";

// These doubles model lifecycle and connections, not sound composition or exact notes.
class Param {
  value = 0;
  setValueAtTime(value) { this.value = value; return this; }
  exponentialRampToValueAtTime(value) { this.value = value; return this; }
}
class Node {
  connected = false;
  disconnects = 0;
  connect() { this.connected = true; }
  disconnect() { this.connected = false; this.disconnects += 1; }
}
class Oscillator extends Node {
  frequency = new Param();
  onended = null;
  started = false;
  stopAt = Infinity;
  constructor(context) { super(); this.context = context; }
  start() { this.started = true; }
  stop(at = this.context.currentTime) {
    this.stopAt = at;
    if (at <= this.context.currentTime) this.onended?.();
  }
}
class Context {
  static instances = [];
  static deferResume = false;
  state = "suspended";
  currentTime = 0;
  destination = new Node();
  nodes = [];
  oscillators = [];
  resumes = 0;
  suspends = 0;
  closes = 0;
  resolveResume = null;
  constructor() { Context.instances.push(this); }
  createGain() { const node = new Node(); node.gain = new Param(); this.nodes.push(node); return node; }
  createDynamicsCompressor() {
    const node = new Node();
    for (const name of ["threshold", "knee", "ratio", "attack", "release"]) node[name] = new Param();
    this.nodes.push(node); return node;
  }
  createOscillator() { const node = new Oscillator(this); this.nodes.push(node); this.oscillators.push(node); return node; }
  resume() {
    this.resumes += 1;
    if (Context.deferResume) return new Promise((resolve) => {
      this.resolveResume = () => { if (this.state !== "closed") this.state = "running"; resolve(); };
    });
    this.state = "running"; return Promise.resolve();
  }
  suspend() { this.suspends += 1; this.state = "suspended"; return Promise.resolve(); }
  close() { this.closes += 1; this.state = "closed"; return Promise.resolve(); }
  advance(seconds) {
    this.currentTime += seconds;
    for (const oscillator of this.oscillators) if (oscillator.stopAt <= this.currentTime) oscillator.onended?.();
  }
  get liveVoices() { return this.oscillators.filter((node) => node.started && node.connected).length; }
}

const original = Object.fromEntries(["window", "document", "setTimeout", "clearTimeout"].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
const timers = new Map();
let timerId = 0;
const created = [];
try {
  // The same module is safe on the server, before any browser globals exist.
  delete globalThis.window;
  delete globalThis.document;
  const serverAudio = new GroveAudio();
  assert.equal(await serverAudio.unlock(), false);
  serverAudio.play("win"); serverAudio.setAmbience(true); serverAudio.suspend(); serverAudio.dispose();
  assert.equal(Context.instances.length, 0);

  const document = new EventTarget();
  document.hidden = false;
  globalThis.document = document;
  globalThis.window = { AudioContext: Context };
  globalThis.setTimeout = (callback) => { const id = ++timerId; timers.set(id, callback); return id; };
  globalThis.clearTimeout = (id) => { timers.delete(id); };
  const audio = new GroveAudio(); created.push(audio);
  audio.play("tap"); audio.setAmbience(true);
  assert.equal(Context.instances.length, 0, "constructing, configuring or playing cannot create audio before a gesture");
  assert.equal(timers.size, 0);
  assert.equal(await audio.unlock(), true);
  const context = Context.instances.at(-1);
  assert.equal(context.state, "running");
  assert.equal(context.resumes, 1);
  assert.ok(timers.size > 0, "opt-in ambience starts only after unlock");
  audio.play("create");
  assert.ok(context.liveVoices > 0, "an unlocked sound schedules connected oscillator voices");
  const cues = ["tap", "create", "move", "collect", "deliver", "charge", "alias", "error", "start", "pause", "win"];
  for (let index = 0; index < 150; index += 1) {
    context.advance(0.035);
    audio.play(cues[index % cues.length]);
    assert.ok(context.liveVoices <= 12, "rapid cues must never retain more than twelve oscillator voices");
  }
  audio.setEnabled(false);
  assert.equal(context.liveVoices, 0, "mute stops every active/scheduled voice");
  assert.equal(timers.size, 0, "mute cancels music scheduling");
  assert.equal(context.state, "suspended");
  const mutedCount = context.oscillators.length;
  audio.play("win");
  assert.equal(context.oscillators.length, mutedCount, "mute covers sound effects too");
  assert.equal(await audio.unlock(), false, "muted audio cannot reopen on a gesture");

  audio.setEnabled(true);
  assert.equal(await audio.unlock(), true);
  audio.play("collect");
  assert.ok(context.liveVoices > 0);
  assert.ok(timers.size > 0, "music preference survives mute");
  document.hidden = true; document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(context.state, "suspended");
  assert.equal(context.liveVoices, 0, "hiding the tab stops active voices");
  assert.equal(timers.size, 0, "hiding the tab clears music timers");
  assert.equal(await audio.unlock(), false, "a hidden tab stays silent");
  document.hidden = false;
  assert.equal(await audio.unlock(), true, "a fresh visible gesture resumes after suspension");
  audio.play("move");
  assert.ok(context.liveVoices > 0);
  audio.dispose(); audio.dispose();
  assert.equal(context.closes, 1, "dispose is idempotent");
  assert.equal(context.state, "closed");
  assert.equal(context.liveVoices, 0);
  assert.ok(context.nodes.every((node) => !node.connected), "dispose disconnects the complete audio graph");
  assert.equal(timers.size, 0);
  const disposedContexts = Context.instances.length;
  assert.equal(await audio.unlock(), false);
  audio.play("win"); audio.setAmbience(true);
  assert.equal(Context.instances.length, disposedContexts, "a disposed player can never reopen");

  // React cleanup may happen while the browser is still settling its resume promise.
  Context.deferResume = true;
  const pendingAudio = new GroveAudio(); created.push(pendingAudio);
  const pending = pendingAudio.unlock();
  const pendingContext = Context.instances.at(-1);
  pendingAudio.dispose();
  pendingContext.resolveResume();
  assert.equal(await pending, false, "a stale unlock cannot become ready after disposal");
  pendingAudio.play("start");
  assert.equal(pendingContext.oscillators.length, 0, "a late unlock cannot schedule sounds after cleanup");
  assert.equal(pendingContext.state, "closed");
  assert.equal(timers.size, 0);
  console.log("Object Grove audio: SSR, gesture unlock, bounded voices, full mute, hidden-tab suspension/resume, music timer cleanup and pending-unlock disposal passed.");
} finally {
  for (const audio of created) audio.dispose();
  for (const [name, descriptor] of Object.entries(original)) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else delete globalThis[name];
  }
}
