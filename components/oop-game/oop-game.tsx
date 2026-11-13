"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  LEVELS, MAX_COMMANDS, createInitialState, formatCommand, runProgram,
  type Command, type Direction, type ProgramResult, type ReferenceName,
} from "@/lib/oop-game/engine";
import { GroveScene, RobotPortrait, type GroveColor, type GroveCue } from "./game-art";
import { GameControls } from "./game-controls";
import { useGroveAudio } from "./use-grove-audio";
import { AdventureMap } from "./adventure-map";
import { MISSIONS, isMissionUnlocked } from "@/lib/oop-game/missions";
import s from "./oop-game.module.css";

const TownMission = dynamic(() => import("./town-mission").then((module) => module.TownMission), {
  loading: () => <div className={s.travel} role="status">Opening the workshop…</div>,
});
const QuarterMission = dynamic(() => import("./quarter-mission").then((module) => module.QuarterMission), {
  loading: () => <div className={s.travel} role="status">Arriving in Festival Quarter…</div>,
});

const STORAGE_KEY = "object-grove:progress:v1";
const PROGRESS_EVENT = "object-grove:progress";
let sessionProgress = "";
let progressStorageFailed = false;

function subscribeProgress(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(PROGRESS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PROGRESS_EVENT, callback);
  };
}
function readProgress() {
  if (progressStorageFailed) return sessionProgress;
  try { return window.localStorage.getItem(STORAGE_KEY) ?? sessionProgress; }
  catch { return sessionProgress; }
}
function parseProgress(value: string): string[] {
  if (value.length > 1000) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? MISSIONS.filter((level) => parsed.includes(level.id)).map((level) => level.id) : [];
  } catch { return []; }
}
function recordCompletion(id: string) {
  const completed = parseProgress(readProgress());
  if (completed.includes(id)) return;
  sessionProgress = JSON.stringify([...completed, id]);
  try { window.localStorage.setItem(STORAGE_KEY, sessionProgress); }
  catch { progressStorageFailed = true; }
  window.dispatchEvent(new Event(PROGRESS_EVENT));
}
const serverProgress = () => "";
const colorFor = (color: string): GroveColor => color === "#75c8a6" ? "mint" : "gold";
const tile = (x: number, y: number) => `${String.fromCharCode(65 + x)}${y + 1}`;
const DIRECTIONS: { direction: Direction; arrow: string; label: string }[] = [
  { direction: "north", arrow: "↑", label: "North" },
  { direction: "east", arrow: "→", label: "East" },
  { direction: "south", arrow: "↓", label: "South" },
  { direction: "west", arrow: "←", label: "West" },
];
const FIELD_NOTES = [
  "Pip launches at B4. The sunseed is at D4; its planter is at F4. East moves one tile to the right.",
  "Pip launches at B2; Moss at B4. Seeds wait at C2 and C4, with matching planters at F2 and F4.",
  "Pip starts at B4. The seed is at C4 and the planter at F2. Find a path around the stones; moss will become Pip's second reference.",
];

export function OopGame() {
  const saved = useSyncExternalStore(subscribeProgress, readProgress, serverProgress);
  const completed = useMemo(() => parseProgress(saved), [saved]);
  const [levelIndex, setLevelIndex] = useState(0);
  const [view, setView] = useState<"map" | "mission">("map");
  const [missionIndex, setMissionIndex] = useState(0);
  const [mapFocusIndex, setMapFocusIndex] = useState<number | undefined>();
  const [commands, setCommands] = useState<Command[]>([]);
  const [selectedRef, setSelectedRef] = useState<ReferenceName>("pip");
  const [result, setResult] = useState<ProgramResult | null>(null);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [motionOff, setMotionOff] = useState(false);
  const [limitMessage, setLimitMessage] = useState("");
  const [runNumber, setRunNumber] = useState(0);
  const { soundOn, musicOn, enableAudio, playSound, toggleSound, toggleMusic } = useGroveAudio();
  const gameRef = useRef<HTMLDivElement>(null);
  const programRef = useRef<HTMLOListElement>(null);
  const boardRef = useRef<HTMLElement>(null);
  const workbenchRef = useRef<HTMLElement>(null);
  const completionRef = useRef<HTMLHeadingElement>(null);
  const level = LEVELS[levelIndex];
  const mission = MISSIONS[missionIndex];
  const initial = useMemo(() => createInitialState(level.id), [level.id]);
  const frame = result?.frames[cursor];
  const state = frame?.state ?? initial;
  const finished = result !== null && cursor === result.frames.length - 1;
  const won = finished && result.status === "won";
  const selectedObjectId = state.references[selectedRef];
  const atLimit = commands.length >= MAX_COMMANDS;
  const cue: GroveCue | null = cursor === 0 ? null : won ? "win" : frame?.feedback.kind === "error" ? "error" : frame?.command?.type ?? null;
  const cueKey = `${level.id}-${runNumber}-${cursor}`;
  const feedbackObjectId = frame?.command ? state.references[frame.command.ref] : selectedObjectId;

  useEffect(() => {
    if (cue && view === "mission" && mission.kind === "robot") playSound(cue);
  }, [cue, cueKey, playSound, view, mission.kind]);

  useEffect(() => {
    if (gameRef.current) gameRef.current.scrollTop = 0;
    if (window.matchMedia("(max-width: 899px), (max-height: 539px)").matches) gameRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [view, missionIndex]);

  useEffect(() => {
    const pauseWhenHidden = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => document.removeEventListener("visibilitychange", pauseWhenHidden);
  }, []);

  useEffect(() => {
    if (!playing || !result) return;
    const timer = window.setTimeout(() => {
      const next = Math.min(cursor + 1, result.frames.length - 1);
      setCursor(next);
      if (next === result.frames.length - 1) {
        setPlaying(false);
        if (result.status === "won") recordCompletion(level.id);
      }
    }, motionOff ? 350 : 600);
    return () => window.clearTimeout(timer);
  }, [playing, cursor, result, level.id, motionOff]);

  useEffect(() => {
    if (won) completionRef.current?.focus({ preventScroll: true });
  }, [won]);

  useEffect(() => {
    if (!result || cursor === 0 || !programRef.current) return;
    const line = programRef.current.children[cursor - 1] as HTMLElement | undefined;
    if (line) programRef.current.scrollTop = line.offsetTop - programRef.current.clientHeight / 2 + line.clientHeight / 2;
  }, [cursor, result]);

  function editProgram(next: Command[]) {
    if (playing) return;
    setCommands(next);
    setResult(null);
    setCursor(0);
    setLimitMessage("");
  }
  function add(command: Command) {
    if (atLimit) {
      setLimitMessage("Your program has 32 instructions. Remove a line or clear it to make room.");
      return;
    }
    enableAudio("tap");
    editProgram([...commands, command]);
  }
  function moveInstruction(index: number, direction: -1 | 1) {
    const next = [...commands];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    editProgram(next);
  }
  function run() {
    if (playing) { setPlaying(false); playSound("pause"); return; }
    if (!commands.length) return;
    enableAudio("start");
    if (window.matchMedia("(max-width: 899px), (max-height: 539px)").matches) boardRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    if (result && cursor > 0 && !finished) { setPlaying(true); return; }
    setResult(runProgram(level.id, commands));
    setRunNumber((value) => value + 1);
    setCursor(0);
    setPlaying(true);
  }
  function step() {
    setPlaying(false);
    if (!commands.length) return;
    enableAudio();
    if (window.matchMedia("(max-width: 899px), (max-height: 539px)").matches) boardRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    const simulation = result && !finished ? result : runProgram(level.id, commands);
    const next = result && !finished ? cursor + 1 : 1;
    setResult(simulation);
    if (!result || finished) setRunNumber((value) => value + 1);
    setCursor(Math.min(next, simulation.frames.length - 1));
    if (next >= simulation.frames.length - 1 && simulation.status === "won") recordCompletion(level.id);
  }
  function chooseMission(index: number) {
    if (!isMissionUnlocked(index, completed)) return;
    enableAudio("tap");
    setPlaying(false);
    setMissionIndex(index);
    setMapFocusIndex(index);
    setView("mission");
    const next = MISSIONS[index];
    setLevelIndex(next.kind === "robot" ? next.levelIndex : 0);
    setCommands([]);
    setResult(null);
    setCursor(0);
    setSelectedRef("pip");
    setLimitMessage("");
    if (window.matchMedia("(max-width: 899px), (max-height: 539px)").matches) boardRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }
  function openMap() {
    enableAudio("tap");
    setPlaying(false);
    setView("map");
  }
  const feedback = limitMessage || (finished && result.status === "incomplete"
    ? "Program finished. There are still goals to complete. Edit your instructions and run again from the start."
    : frame?.feedback.message ?? "Tap a command to add a line. Run your program or step through one instruction at a time.");
  const newRefQueued = commands.some((command) => command.type === "create" && command.ref === selectedRef);

  return (
    <div ref={gameRef} className={`${s.game} ${motionOff ? s.still : ""}`}>
      <div className={s.wrap}>
        <header className={s.masthead}>
          <div className={s.brand}>
            {view === "map"
              ? <Link href="/learn/oop-java" className={s.exit} aria-label="Exit game and return to the OOP guide" title="Return to the OOP guide"><span aria-hidden="true">←</span><span>Exit</span></Link>
              : <button className={s.exit} onClick={openMap} aria-label="Return to adventure map" title="Adventure map"><span aria-hidden="true">←</span><span>Map</span></button>}
            <span className={s.brandBot} aria-hidden="true"><RobotPortrait color="gold" size={37} /></span>
            <div><h1 className={s.title}>Object <span>Grove.</span></h1><p className={s.brandNote}>{view === "map" ? "Your OOP adventure, from garden to town." : `Mission ${mission.number} · ${mission.concept}`}</p></div>
          </div>
          <GameControls gameRef={gameRef} soundOn={soundOn} musicOn={musicOn} motionOff={motionOff} onSound={toggleSound} onMusic={toggleMusic} onMotion={() => setMotionOff(!motionOff)} />
        </header>

        {view === "map" ? <AdventureMap missions={MISSIONS} completed={completed} initialMissionIndex={mapFocusIndex} onSelect={chooseMission} onSound={() => enableAudio("tap")} motionOff={motionOff} />
          : mission.kind === "town" ? <TownMission key={mission.id} missionId={mission.townId} onComplete={recordCompletion} onSound={playSound} onInteraction={() => enableAudio()} onMap={openMap} onNext={missionIndex < MISSIONS.length - 1 ? () => chooseMission(missionIndex + 1) : undefined} motionOff={motionOff} />
          : mission.kind === "quarter" ? <QuarterMission key={mission.id} missionId={mission.quarterId} onComplete={recordCompletion} onSound={playSound} onInteraction={() => enableAudio()} onMap={openMap} onNext={missionIndex < MISSIONS.length - 1 ? () => chooseMission(missionIndex + 1) : undefined} motionOff={motionOff} />
          : <div className={s.workspace}>
          <div className={s.adventure}>
            <section className={s.world} ref={boardRef} aria-label="Garden game board">
              <div className={s.worldHeader}>
                <div><p className={s.eyebrow}>Mission {String(level.number).padStart(2, "0")} / The floating gardens</p><h2>{level.title}</h2></div>
                <span className={s.live}><span className={s.liveDot} />{won ? "Garden restored" : playing ? "Running" : "Ready to explore"}</span>
              </div>
              <div className={s.sceneFrame}>
              <GroveScene compact className={s.scene} rows={level.rows} cols={level.cols} blocked={level.obstacles}
                robots={state.robots.map((robot) => ({ ...robot, color: colorFor(robot.color), carrying: Boolean(robot.carrying) }))}
                pickups={state.pickups.map((item) => ({ ...item, color: colorFor(item.color) }))}
                docks={state.docks.map((dock) => ({ ...dock, color: colorFor(dock.color) }))}
                spawns={(level.availableCommands.includes("create") ? level.allowedReferences : level.initialReferences)
                  .map((ref) => ({ ...level.spawns[ref], name: ref === "pip" ? "Pip" : "Moss", color: ref === "pip" ? "gold" : "mint" }))}
                selectedObjectId={selectedObjectId} feedbackObjectId={feedbackObjectId} active={playing} complete={won} cue={cue} cueKey={cueKey} />
              </div>
              <div className={s.legend} aria-label="Board key">
                <span><i className={s.crystal} /> Seed</span><span><i className={s.dock} /> Planter</span><span><i className={s.stone} /> Stone · go around</span>
              </div>
              <div className={s.mobilePlayback}>
                {result ? <p data-kind={frame?.feedback.kind}>{feedback}</p> : null}
                <div className={s.mobileActions}>
                  {result ? <>
                    <button className={s.step} onClick={run}>{playing ? "Pause" : finished ? "Replay" : "Resume"}</button>
                    <button className={s.step} disabled={playing} onClick={step}>Step →</button>
                  </> : null}
                  <button className={s.step} onClick={() => { setPlaying(false); workbenchRef.current?.scrollIntoView({ block: "start", behavior: "instant" }); }}>{result ? "Edit program ↓" : "Build your program ↓"}</button>
                </div>
              </div>
              <div className={s.mission}>
                <div className={s.portrait}><RobotPortrait color="gold" size={44} happy={won} /></div>
                <p><strong>Pip&apos;s field notes</strong>{level.mission}<span className={s.coordinates}> {FIELD_NOTES[levelIndex]}</span></p>
              </div>
              <ul className={s.objectives} aria-label="Mission objectives">
                {level.objectives.map((objective) => {
                  const done = state.completedObjectives.includes(objective.id);
                  return <li key={objective.id} className={s.objective}><span aria-hidden="true" className={`${s.check} ${done ? s.checked : ""}`}>{done ? "✓" : ""}</span><span>{done ? "Completed: " : ""}{objective.label}</span></li>;
                })}
              </ul>
            </section>

            {won ? (
              <section className={s.completion} aria-label="Mission complete">
                <div className={s.completionTop}><span className={s.badge} aria-hidden="true">✦</span><div>
                  <h2 ref={completionRef} tabIndex={-1}>{levelIndex === LEVELS.length - 1 ? "The town is waiting for you." : "A little code. A little life."}</h2>
                  <p>{level.debrief}</p>
                </div></div>
                <div className={s.completionActions}>
                  <button className={s.run} onClick={openMap}>Back to adventure map <span aria-hidden="true">→</span></button>
                  <button className={s.lessonLink} onClick={() => chooseMission(missionIndex + 1)}>Next mission ↗</button>
                  <Link className={s.lessonLink} href={`/learn/oop-java/${level.lessonSlug}`}>Explore this idea in the guide ↗</Link>
                  {levelIndex === LEVELS.length - 1 ? <p>The grove is restored. New objects and real-world challenges await in the town.</p> : null}
                </div>
              </section>
            ) : null}

            <details className={s.inspector} key={`${level.id}-inspector`}>
              <summary><span>Peek inside the objects</span><span>1 class · {state.robots.length} object{state.robots.length === 1 ? "" : "s"} <span aria-hidden="true">⌃</span></span></summary>
            <section className={s.memory} aria-label="Class and live object inspector">
              <div className={s.classPanel}>
                <h3 className={s.memoryLabel}>The class <span>1 blueprint</span></h3>
                <pre><strong>class</strong>{" Robot {\n  int x, y, energy = 7;\n  String cargo;\n  // move(), collect(), deliver()\n}"}</pre>
              </div>
              <div className={s.objectsPanel}>
                <h3 className={s.memoryLabel}>Live objects <span>{state.robots.length} in memory</span></h3>
                <div className={s.objects}>
                  {state.robots.length === 0 ? <p className={s.noObjects}>A blueprint isn&apos;t a robot yet.<br />Run <code>new Robot()</code> to create your first object.</p> : state.robots.map((robot) => (
                    <div className={s.object} key={robot.id}>
                      <RobotPortrait color={colorFor(robot.color)} size={35} happy={won} />
                      <div className={s.objectText}>
                        <strong>{(Object.keys(state.references) as ReferenceName[]).filter((ref) => state.references[ref] === robot.id).join(" + ")} → {robot.id}</strong>
                        <p>tile {tile(robot.x, robot.y)} · cargo: {robot.carrying ? "seed" : "null"}</p>
                        <p>energy: {robot.energy}/{robot.maxEnergy}</p>
                        <div className={s.energy} aria-hidden="true"><span style={{ width: `${robot.energy / robot.maxEnergy * 100}%` }} /></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
            </details>
          </div>

          <section className={s.workbench} ref={workbenchRef} aria-label="Program builder">
            <div className={s.benchHead}><h2>Your program</h2><small>{commands.length}/{MAX_COMMANDS} lines</small></div>
            <div className={s.controls}>
              <div className={s.paletteSide}>
                <p className={s.controlLabel}>1. Choose a reference</p>
                <div className={s.refs}>
                  {level.allowedReferences.map((ref) => (
                    <button className={s.reference} key={ref} aria-pressed={ref === selectedRef} onClick={() => setSelectedRef(ref)}>
                      <span aria-hidden="true"><RobotPortrait color={colorFor(state.robots.find((robot) => robot.id === state.references[ref])?.color ?? (ref === "pip" ? "#eab951" : "#75c8a6"))} size={30} /></span>
                      <span><strong>{ref}</strong><small>{state.references[ref] ?? "not assigned yet"}</small></span>
                    </button>
                  ))}
                </div>
                <p className={s.controlLabel}>2. Add instructions</p>
                <div className={s.palette}>
                  {level.availableCommands.includes("create") ? <button className={`${s.commandButton} ${s.create}`} disabled={playing || newRefQueued} onClick={() => add({ type: "create", ref: selectedRef })}>
                    <span className={s.commandSymbol} aria-hidden="true">+</span><code>Robot {selectedRef} = new Robot();</code>
                  </button> : null}
                  {level.availableCommands.includes("alias") ? <button className={`${s.commandButton} ${s.alias}`} disabled={playing} onClick={() => add({ type: "alias", ref: "moss", source: "pip" })}>
                    <span className={s.commandSymbol} aria-hidden="true">↳</span><code>Robot moss = pip;</code>
                  </button> : null}
                  <div className={s.directions}>{DIRECTIONS.map(({ direction, arrow, label }) => (
                    <button key={direction} className={s.commandButton} disabled={playing} onClick={() => add({ type: "move", ref: selectedRef, direction })}
                      aria-label={`${selectedRef}: move ${label.toLowerCase()}`}>
                      <span className={s.commandSymbol} aria-hidden="true">{arrow}</span><span>{label}</span>
                    </button>
                  ))}</div>
                  <div className={s.methods}>
                  <button className={s.commandButton} disabled={playing} onClick={() => add({ type: "collect", ref: selectedRef })}>
                    <span className={s.commandSymbol} aria-hidden="true">◇</span><code>{selectedRef}.collect()</code>
                  </button>
                  <button className={s.commandButton} disabled={playing} onClick={() => add({ type: "deliver", ref: selectedRef })}>
                    <span className={s.commandSymbol} aria-hidden="true">⚑</span><code>{selectedRef}.deliver()</code>
                  </button>
                  {level.availableCommands.includes("charge") ? <button className={s.commandButton} disabled={playing} onClick={() => add({ type: "charge", ref: selectedRef })}>
                    <span className={s.commandSymbol} aria-hidden="true">↯</span><code>{selectedRef}.charge()</code>
                  </button> : null}
                  </div>
                </div>
              </div>
              <div className={s.programSide}>
                <div className={s.queueHead}><p className={s.controlLabel}>3. Watch it run</p><button className={s.textButton} disabled={playing || !commands.length} onClick={() => editProgram([])}>Clear</button></div>
                <ol className={s.program} ref={programRef} aria-label="Program instructions">
                  {!commands.length ? <li className={s.empty}>{level.availableCommands.includes("create") ? <>Every adventure starts with an object.<br />Add <code>new Robot()</code>, then give it something to do.</> : <>One robot, two names.<br />Build a route, then use <code>moss = pip</code> to share its reference.</>}</li> : commands.map((command, index) => (
                    <li key={index} className={`${s.line} ${cursor === index + 1 ? s.lineActive : ""} ${finished && result.errorIndex === index ? s.lineError : ""}`} aria-current={cursor === index + 1 ? "true" : undefined}>
                      <span className={s.lineNo} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><code>{formatCommand(command)}</code>
                      <button className={`${s.remove} ${s.reorder}`} aria-label={`Move instruction ${index + 1} up`} disabled={playing || index === 0} onClick={() => moveInstruction(index, -1)}>↑</button>
                      <button className={`${s.remove} ${s.reorder}`} aria-label={`Move instruction ${index + 1} down`} disabled={playing || index === commands.length - 1} onClick={() => moveInstruction(index, 1)}>↓</button>
                      <button className={s.remove} aria-label={`Remove instruction ${index + 1}: ${formatCommand(command)}`} disabled={playing} onClick={() => editProgram(commands.filter((_, i) => i !== index))}>×</button>
                    </li>
                  ))}
                </ol>
                <div className={s.runRow}>
                  <button className={s.run} onClick={run} disabled={!commands.length}>
                    <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>{playing ? "Pause" : result && !finished && cursor > 0 ? "Resume" : finished ? "Run again" : "Run program"}
                  </button>
                  <button className={s.step} disabled={!commands.length || playing} onClick={step} aria-label="Run one instruction">Step →</button>
                </div>
                <p className={s.feedback} role="status" aria-live="polite" aria-atomic="true" data-kind={frame?.feedback.kind ?? "info"}>{feedback}</p>
              </div>
            </div>
            <details className={s.hints} key={`${level.id}-hint`}><summary>Need a hand? How to play + hint</summary><div className={s.helpContent}><p>{level.brief} Pick a reference, then tap instructions in order. Run starts from the original board every time. A move costs 1 energy. Charge refills energy on a launch pad or planter. Reorder lines with ↑ ↓ or remove with ×.</p><p>{FIELD_NOTES[levelIndex]}</p><p><strong>A nudge: </strong>{level.hint}</p></div></details>
          </section>
        </div>}
        <div className={s.footer}><p><span className={s.liveDot} />Adventure saved · {completed.length}/{MISSIONS.length} missions complete</p><p>{soundOn ? "Sounds on · music optional" : "Quiet garden · sounds muted"}</p></div>
      </div>
    </div>
  );
}
