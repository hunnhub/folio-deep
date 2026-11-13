"use client";

import { useId, useState } from "react";
import type { SoundCue } from "@/lib/oop-game/audio";
import {
  createQuarterState,
  QUARTER_LEVELS,
  type BookReference, type PlantId,
  type QuarterFeedback, type QuarterMissionId, type QuarterState,
} from "@/lib/oop-game/quarter-engine";
import { CafeArt, GlasshouseArt, LibraryArt, type QuarterWorldCue } from "./quarter-art";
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

const HEADINGS = {
  "cafe-composition": "Build your perfect little machine.",
  "glasshouse-inheritance": "Different plants. Shared roots.",
  "library-equality": "Follow the references.",
};

function Arrow({ left = false }: { left?: boolean }) {
  return <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d={left ? "M16 10H4m5-5-5 5 5 5" : "M4 10h12m-5-5 5 5-5 5"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Check() {
  return <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true"><path d="m3 8 3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}


function Readout({ state, selectedRef }: { state: QuarterState; selectedRef: BookReference }) {
  if (state.id === "cafe-composition") return <><span>ONE MACHINE, SEPARATE COLLABORATORS</span><code>machine → CafeMachine@1 · tank → WaterTank@1 · water {state.tank.water}/{state.tank.capacity}</code><p>{state.lastDelegation ?? "Fit a component. The machine will ask it to do a job."}</p></>;
  if (state.id === "glasshouse-inheritance") return <><span>SHARED METHOD · SEPARATE OBJECT STATE</span><code>{state.plants.map((plant) => `${plant.className}@${plant.id === "sunflower" ? "1" : "2"}: water ${plant.water}/2`).join("  ·  ")}</code><p>{state.lastCall ?? "Both inherit Plant.water(). Each call changes only its receiver."}</p></>;
  const book = state.books.find((entry) => entry.id === state.references[selectedRef])!;
  return <><span>REFERENCE INSPECTOR</span><code>{selectedRef} → {book.id} · onLoan: {String(book.onLoan)}</code><p>{book.title} · ISBN {book.isbn}</p></>;
}

export function QuarterMission({ missionId, onComplete, onSound, onInteraction, onMap, motionOff }: QuarterMissionProps) {
  const [state, setState] = useState(() => createQuarterState(missionId));
  const selectedPlantId: PlantId = "sunflower";
  const selectedRef: BookReference = "original";
  const [feedback, setFeedback] = useState<QuarterFeedback>({ kind: "info", message: "A new corner of town, a new object story. Try the controls and watch what changes." });
  const [cue, setCue] = useState<QuarterWorldCue>(null);
  const [activePlant, setActivePlant] = useState<PlantId | null>(null);
  const [revision, setRevision] = useState(0);
  const headingId = useId();
  const level = QUARTER_LEVELS.find((entry) => entry.id === missionId)!;

  function select(callback: () => void) {
    onInteraction();
    onSound("tap");
    callback();
  }


  function reset() {
    select(() => {
      setState(createQuarterState(missionId));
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
        </div>
        <span className={s.sceneCount}>{state.completedObjectives.length}/{level.objectives.length} goals complete</span>
      </div>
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
        <div className={s.benchHeading}><p className={s.eyebrow}>{level.concept.toUpperCase()} / HANDS ON</p><h3>{HEADINGS[missionId]}</h3></div>
        <div className={s.controls}>
        </div>
        <div className={s.feedback} role="status" aria-live="polite" aria-atomic="true" data-kind={feedback.kind}><span aria-hidden="true">{feedback.kind === "error" ? "!" : feedback.kind === "success" ? "+" : "i"}</span><p>{feedback.message}</p></div>

    </div>
  </section>;
}
