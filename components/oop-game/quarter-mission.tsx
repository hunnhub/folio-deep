"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { SoundCue } from "@/lib/oop-game/audio";
import {
  actQuarter, createQuarterState, CAFE_MODULES, CAFE_ORDERS,
  LIBRARY_COMPARISONS, MACHINE_SLOTS, PLANT_CARE, QUARTER_LEVELS,
  type BookReference, type ComparisonId, type PlantId, type QuarterAction,
  type QuarterFeedback, type QuarterMissionId, type QuarterState,
} from "@/lib/oop-game/quarter-engine";
import { CafeArt, GlasshouseArt, LibraryArt, ModuleArt, type QuarterWorldCue } from "./quarter-art";
import s from "./quarter-mission.module.css";

export type QuarterMissionProps = {
  missionId: QuarterMissionId;
  onComplete: (id: QuarterMissionId) => void;
  onSound: (cue: SoundCue) => void;
  onInteraction: () => void;
  onMap: () => void;
  onNext?: () => void;
  motionOff: boolean;
};

const REFERENCE_NAMES: BookReference[] = ["original", "reprint", "bookmark", "atlas"];
const HEADINGS = {
  "cafe-composition": "Build your perfect little machine.",
  "glasshouse-inheritance": "Different plants. Shared roots.",
  "library-equality": "Follow the references.",
};
const COMPLETION_HEADINGS = {
  "cafe-composition": "A round of drinks, on you.",
  "glasshouse-inheritance": "Look what grew together.",
  "library-equality": "Same story. Clearer thinking.",
};

function Arrow({ left = false }: { left?: boolean }) {
  return <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d={left ? "M16 10H4m5-5-5 5 5 5" : "M4 10h12m-5-5 5 5-5 5"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Check() {
  return <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true"><path d="m3 8 3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Seal() {
  return <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true"><path d="m36 3 8 6 10-1 4 10 9 6-3 11 3 10-10 6-4 10-10-1-7 8-8-8-10 1-4-10-10-6 3-10-3-11 9-6 4-10 10 1 9-6Z" fill="#e6c97d" stroke="#9e975f" strokeWidth="2" /><circle cx="36" cy="35" r="21" fill="#f4e4ae" stroke="#b1a66e" /><path d="m25 35 8 8 15-17" stroke="#597856" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Readout({ state, selectedRef }: { state: QuarterState; selectedRef: BookReference }) {
  if (state.id === "cafe-composition") return <><span>ONE MACHINE, SEPARATE COLLABORATORS</span><code>machine → CafeMachine@1 · tank → WaterTank@1 · water {state.tank.water}/{state.tank.capacity}</code><p>{state.lastDelegation ?? "Fit a component. The machine will ask it to do a job."}</p></>;
  if (state.id === "glasshouse-inheritance") return <><span>SHARED METHOD · SEPARATE OBJECT STATE</span><code>{state.plants.map((plant) => `${plant.className}@${plant.id === "sunflower" ? "1" : "2"}: water ${plant.water}/2`).join("  ·  ")}</code><p>{state.lastCall ?? "Both inherit Plant.water(). Each call changes only its receiver."}</p></>;
  const book = state.books.find((entry) => entry.id === state.references[selectedRef])!;
  return <><span>REFERENCE INSPECTOR</span><code>{selectedRef} → {book.id} · onLoan: {String(book.onLoan)}</code><p>{book.title} · ISBN {book.isbn}</p></>;
}

export function QuarterMission({ missionId, onComplete, onSound, onInteraction, onMap, onNext, motionOff }: QuarterMissionProps) {
  const [state, setState] = useState(() => createQuarterState(missionId));
  const [selectedPlantId, setSelectedPlantId] = useState<PlantId>("sunflower");
  const [selectedRef, setSelectedRef] = useState<BookReference>("original");
  const [comparisonId, setComparisonId] = useState<ComparisonId>("identity-copy");
  const [prediction, setPrediction] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState<QuarterFeedback>({ kind: "info", message: "A new corner of town, a new object story. Try the controls and watch what changes." });
  const [cue, setCue] = useState<QuarterWorldCue>(null);
  const [activePlant, setActivePlant] = useState<PlantId | null>(null);
  const [revision, setRevision] = useState(0);
  const completionRef = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  const level = QUARTER_LEVELS.find((entry) => entry.id === missionId)!;
  const selectedPlant = state.id === "glasshouse-inheritance" ? state.plants.find((plant) => plant.id === selectedPlantId)! : null;
  const selectedBook = state.id === "library-equality" ? state.books.find((book) => book.id === state.references[selectedRef])! : null;
  const comparison = LIBRARY_COMPARISONS.find((entry) => entry.id === comparisonId)!;

  useEffect(() => {
    if (state.won) completionRef.current?.focus({ preventScroll: true });
  }, [state.won]);

  function select(callback: () => void) {
    onInteraction();
    onSound("tap");
    callback();
  }

  function act(action: QuarterAction) {
    onInteraction();
    const result = actQuarter(state, action);
    setState(result.state);
    setFeedback(result.feedback);
    setRevision((value) => value + 1);
    setActivePlant("plantId" in action ? action.plantId : null);
    setCue(result.feedback.kind !== "success" ? null : action.type === "install-module" ? "install" : action.type === "refill-tank" ? "refill" : action.type === "brew-order" ? "brew" : action.type === "water-plant" ? "water" : action.type === "care-plant" ? "care" : action.type === "harvest-plant" ? "harvest" : action.type === "check-comparison" ? "compare" : action.type === "lend-book" ? "lend" : null);
    if (result.cue) onSound(result.cue);
    if (result.won && !state.won) onComplete(missionId);
    if (action.type === "check-comparison" && result.state.id === "library-equality" && result.feedback.kind === "success") {
      const next = LIBRARY_COMPARISONS.find((entry) => !result.state.completedObjectives.includes(entry.id));
      if (next) setComparisonId(next.id);
      setPrediction(null);
    }
    if (action.type === "lend-book" && result.feedback.kind === "success") setSelectedRef("bookmark");
  }

  function reset() {
    select(() => {
      setState(createQuarterState(missionId));
      setSelectedPlantId("sunflower");
      setSelectedRef("original");
      setComparisonId("identity-copy");
      setPrediction(null);
      setActivePlant(null);
      setCue(null);
      setFeedback({ kind: "info", message: "A fresh start. Any mission you already completed stays marked on the town map." });
      setRevision((value) => value + 1);
    });
  }

  return <section className={`${s.quarter} ${motionOff ? s.still : ""}`} aria-labelledby={headingId}>
    <div className={s.storySide}>
      <div className={s.sceneToolbar}>
        <button type="button" className={s.map} onClick={() => select(onMap)}><Arrow left />Town map</button>
        <span className={s.missionLabel}>MISSION {String(level.number).padStart(2, "0")} <span>/</span> {level.concept}</span>
        <button type="button" className={s.reset} onClick={reset}>Start over</button>
      </div>
      <div className={s.scene}>
        <span className={s.sceneName}>{state.id === "cafe-composition" ? "RIVERSIDE CAFÉ" : state.id === "glasshouse-inheritance" ? "THE SHARED ROOTS GLASSHOUSE" : "LANTERN LIBRARY"}</span>
        <div className={s.artFrame}>
        <div className={s.art} key={revision} data-kind={feedback.kind}>
          {state.id === "cafe-composition" ? <CafeArt modules={state.modules} water={state.tank.water} delivered={state.deliveredOrders} cue={cue} /> : state.id === "glasshouse-inheritance" ? <GlasshouseArt plants={state.plants} selected={selectedPlantId} activePlant={activePlant} cue={cue} /> : <LibraryArt books={state.books} selectedObject={state.references[selectedRef]} cue={cue} />}
        </div>
        {state.id === "glasshouse-inheritance" ? <div className={s.plantHotspots} aria-label="Select a plant in the glasshouse">{state.plants.map((plant) => <button type="button" key={plant.id} aria-label={`Select ${plant.name} in the scene`} aria-pressed={selectedPlantId === plant.id} onClick={() => select(() => setSelectedPlantId(plant.id))}><span>{plant.name}</span><small>{plant.harvested ? "Harvested" : `${plant.water}/2 water`}</small></button>)}</div> : null}
        </div>
        <span className={s.sceneCount}>{state.completedObjectives.length}/{level.objectives.length} goals complete</span>
      </div>
      {state.id === "library-equality" ? <div className={s.referenceRail} aria-label="Inspect book references">{REFERENCE_NAMES.map((ref) => <button type="button" key={ref} aria-pressed={selectedRef === ref} data-shared={state.references[ref] === state.references[selectedRef]} onClick={() => select(() => setSelectedRef(ref))}><code>{ref}</code><span>→ {state.references[ref]}</span><small>{state.books.find((book) => book.id === state.references[ref])?.onLoan ? "On loan" : "Available"}</small></button>)}</div> : null}
      <div className={s.story}>
        <p className={s.eyebrow}>LITTLE PLACES. REAL OBJECT IDEAS.</p>
        <h2 id={headingId}>{level.title}</h2>
        <p>{level.mission}</p>
      </div>
      <ul className={s.goals} aria-label="Mission goals">{level.objectives.map((objective) => {
        const complete = state.completedObjectives.includes(objective.id);
        return <li key={objective.id} data-complete={complete}><span className={s.goalCheck} aria-hidden="true">{complete ? <Check /> : null}</span><span>{complete ? <span className={s.srOnly}>Completed: </span> : null}{objective.label}</span></li>;
      })}</ul>
      <div className={s.readout}><Readout state={state} selectedRef={selectedRef} /></div>
    </div>

    <div className={s.workbench}>
      {state.won ? <div className={s.win}>
        <Seal /><p className={s.eyebrow}>ANOTHER CORNER OF TOWN, RESTORED</p>
        <h3 ref={completionRef} tabIndex={-1}>{COMPLETION_HEADINGS[missionId]}</h3>
        <p>{level.debrief}</p>
        <button type="button" className={s.primary} onClick={() => select(onNext ?? onMap)}>{onNext ? "Next adventure" : "Back to the map"}<Arrow /></button>
        <Link href={`/learn/oop-java/${level.lessonSlug}`} className={s.lesson}>Explore this idea in the guide ↗</Link>
        <div className={s.winLinks}><button type="button" onClick={() => select(onMap)}>Explore the map</button><button type="button" onClick={reset}>Play again</button></div>
      </div> : <>
        <div className={s.benchHeading}><p className={s.eyebrow}>{level.concept.toUpperCase()} / HANDS ON</p><h3>{HEADINGS[missionId]}</h3></div>
        <div className={s.controls}>
          {state.id === "cafe-composition" ? <>
            <div className={s.sectionTitle}><strong>1. Give the machine its parts</strong><span>{state.modules.length}/{MACHINE_SLOTS} slots fitted</span></div>
            <p className={s.explanation}>The machine <strong>has a</strong> tank and fitted modules. It asks those objects to do the work.</p>
            <div className={s.moduleTray}>{CAFE_MODULES.map((module) => <button type="button" key={module.id} disabled={state.modules.includes(module.id)} onClick={() => act({ type: "install-module", module: module.id })}><ModuleArt module={module.id} /><strong>{module.label}</strong><small>{state.modules.includes(module.id) ? "Fitted" : "+ Fit module"}</small></button>)}</div>
            <div className={s.machineSlots} aria-label="Fitted machine components">{Array.from({ length: MACHINE_SLOTS }, (_, index) => {
              const fittedPart = CAFE_MODULES.find((entry) => entry.id === state.modules[index]);
              return <div key={index} data-filled={Boolean(fittedPart)}><span>SLOT {index + 1}</span>{fittedPart ? <><strong>{fittedPart.label}</strong><button type="button" onClick={() => act({ type: "remove-module", module: fittedPart.id })} aria-label={`Remove ${fittedPart.label} from slot ${index + 1}`}>Remove</button></> : <p>An object can go here</p>}</div>;
            })}</div>
            <div className={s.tank}><div><strong>WaterTank@1</strong><span>{state.tank.water}/{state.tank.capacity} water</span></div><div className={s.tankControls}><div className={s.waterUnits} aria-hidden="true">{[1, 2, 3].map((unit) => <i key={unit} data-full={state.tank.water >= unit} />)}</div><button type="button" disabled={state.tank.water === state.tank.capacity} onClick={() => act({ type: "refill-tank" })}>Refill tank</button></div></div>
            <div className={s.sectionTitle}><strong>2. Serve the café orders</strong><span>{state.deliveredOrders.length}/3 served</span></div>
            <div className={s.drinks}>{CAFE_ORDERS.map((order) => {
              const served = state.deliveredOrders.includes(order.id);
              return <div key={order.id} data-served={served}><div><strong>{order.label}</strong><small>{order.modules.map((id) => CAFE_MODULES.find((module) => module.id === id)!.label).join(" + ")} · {order.water} water</small></div><button type="button" disabled={served} aria-label={served ? `${order.label} served` : `Brew ${order.label}`} onClick={() => act({ type: "brew-order", orderId: order.id })}>{served ? <><Check />Served</> : <>Brew<Arrow /></>}</button></div>;
            })}</div>
            <div className={s.codeCard}><span>COMPOSITION, THEN DELEGATION</span><code>machine.brew(order)<br /><span>→ module.prepare() + tank.take(water)</span></code></div>
          </> : null}

          {state.id === "glasshouse-inheritance" && selectedPlant ? <>
            <div className={s.inheritanceTree}><code>Plant.water()</code><div><span>↙ inherited</span><span>inherited ↘</span></div><div><code>Sunflower</code><code>Mint</code></div></div>
            <p className={s.explanation}>Both <strong>are a Plant</strong>. The parent provides <code>water()</code>; each child object keeps its own water count.</p>
            <div className={s.sectionTitle}><strong>1. Choose your plant</strong><span>You can tap its label in the scene</span></div>
            <div className={s.plantChoices}>{state.plants.map((plant) => <button type="button" key={plant.id} aria-pressed={selectedPlantId === plant.id} onClick={() => select(() => setSelectedPlantId(plant.id))}><span className={s.plantMark} data-plant={plant.id} aria-hidden="true" /><strong>{plant.name}</strong><small>{plant.water}/2 water · {plant.light ?? "needs light care"}</small></button>)}</div>
            <div className={s.plantInspector}><div><strong>{selectedPlant.className}@{selectedPlant.id === "sunflower" ? "1" : "2"}</strong><span>{selectedPlant.harvested ? "Harvested" : "Growing"}</span></div><p>extends Plant · water: {selectedPlant.water}/2 · light: {selectedPlant.light ?? "not set"}</p><div className={s.waterDots} aria-label={`${selectedPlant.water} of 2 water`}>{[1, 2].map((drop) => <span key={drop} data-full={selectedPlant.water >= drop} />)}</div></div>
            <div className={s.sectionTitle}><strong>2. Use the inherited method</strong></div>
            <button type="button" className={s.primary} disabled={selectedPlant.harvested || selectedPlant.water >= 2} onClick={() => act({ type: "water-plant", plantId: selectedPlantId })}><code>{selectedPlantId}.water()</code><span>+1 water</span></button>
            <div className={s.sectionTitle}><strong>3. Give it the right light</strong></div>
            <div className={s.lightChoices}>{(["sun", "shade"] as const).map((light) => <button type="button" key={light} aria-pressed={selectedPlant.light === light} disabled={selectedPlant.harvested} onClick={() => act({ type: "care-plant", plantId: selectedPlantId, light })}><svg viewBox="0 0 32 32" width="23" height="23" fill="none" aria-hidden="true">{light === "sun" ? <><circle cx="16" cy="16" r="7" fill="#e9ce80" stroke="#a78f4d" strokeWidth="1.5" /><path d="M16 3v3m0 20v3M3 16h3m20 0h3M7 7l2 2m14 14 2 2M7 25l2-2M23 9l2-2" stroke="#b69e5c" strokeWidth="1.5" strokeLinecap="round" /></> : <path d="M22 4C7 2 1 24 16 28c5 1 10-1 12-6C16 24 12 9 22 4Z" fill="#aac0bc" stroke="#718f88" strokeWidth="1.5" />}</svg><span>{light === "sun" ? "Sunlight" : "Cool shade"}</span></button>)}</div>
            <p className={s.explanation}>Sunflower loves sun. Mint prefers shade. Their concrete types supply different care needs.</p>
            <button type="button" className={s.secondary} disabled={selectedPlant.harvested} onClick={() => act({ type: "harvest-plant", plantId: selectedPlantId })}>{selectedPlant.harvested ? "Harvest complete" : `Harvest ${PLANT_CARE.find((plant) => plant.id === selectedPlantId)!.harvest}`}<Arrow /></button>
          </> : null}

          {state.id === "library-equality" && selectedBook ? <>
            <div className={s.bookInspector}><div><span>CLICK ANY REFERENCE TO INSPECT</span><strong>{selectedRef} → {selectedBook.id}</strong></div><p>{selectedBook.title}</p><dl><div><dt>ISBN</dt><dd>{selectedBook.isbn}</dd></div><div><dt>onLoan</dt><dd>{String(selectedBook.onLoan)}</dd></div></dl></div>
            <div className={s.equalityRule}><strong>This library defines its own value rule.</strong><p><code>Book.equals</code> compares ISBNs: equal ISBNs mean the same catalog edition. Java&apos;s default <code>Object.equals</code> uses identity unless overridden.</p></div>
            <div className={s.sectionTitle}><strong>1. Test your reference intuition</strong><span>{state.checkedComparisons.length}/3 checked</span></div>
            <div className={s.caseTabs} aria-label="Comparison cases">{LIBRARY_COMPARISONS.map((entry, index) => <button type="button" key={entry.id} aria-pressed={comparisonId === entry.id} onClick={() => select(() => { setComparisonId(entry.id); setPrediction(null); })}><span>{state.checkedComparisons.includes(entry.id) ? <Check /> : `0${index + 1}`}</span>{index === 0 ? "Two copies" : index === 1 ? "Equal values" : "One alias"}</button>)}</div>
            <div className={s.comparison}><p>{comparison.label}</p><code>{comparison.expression}</code><div className={s.referencePair}><span>{comparison.left}<strong>{state.references[comparison.left]}</strong></span><span className={s.compareOperator}>{comparison.operator === "equals" ? "ISBN?" : "same object?"}</span><span>{comparison.right}<strong>{state.references[comparison.right]}</strong></span></div></div>
            <fieldset className={s.prediction}><legend>What will this expression return?</legend><div>{[true, false].map((value) => <button type="button" key={String(value)} aria-pressed={prediction === value} onClick={() => select(() => setPrediction(value))}>{String(value)}</button>)}</div></fieldset>
            <button type="button" className={s.primary} disabled={prediction === null || state.checkedComparisons.includes(comparisonId)} onClick={() => { if (prediction !== null) act({ type: "check-comparison", comparisonId, prediction }); }}>{state.checkedComparisons.includes(comparisonId) ? "Comparison checked" : "Run comparison"}<Arrow /></button>
            <div className={s.loan}><div className={s.sectionTitle}><strong>2. Lend one physical copy</strong></div><p>After the comparisons, lend <code>original</code>. Watch <code>bookmark</code> share the change while <code>reprint</code> keeps its own state.</p><button type="button" className={s.secondary} disabled={state.checkedComparisons.length !== LIBRARY_COMPARISONS.length} onClick={() => act({ type: "lend-book", ref: "original" })}><code>original.lend()</code><Arrow /></button></div>
          </> : null}
        </div>
        <div className={s.feedback} role="status" aria-live="polite" aria-atomic="true" data-kind={feedback.kind}><span aria-hidden="true">{feedback.kind === "error" ? "!" : feedback.kind === "success" ? "+" : "i"}</span><p>{feedback.message}</p></div>
      </>}

      <details className={s.hint}><summary>How it works + a gentle hint</summary><div><p>{level.brief}</p><p><strong>A nudge:</strong> {level.hint}</p></div></details>
      <details className={s.trace}><summary>Peek at the object trace <span>{state.trace.length} events</span></summary><div>{state.trace.length ? <ol>{state.trace.map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}</ol> : <p>Every successful action leaves a small trail here.</p>}</div></details>
    </div>
  </section>;
}
