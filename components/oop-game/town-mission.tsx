"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { SoundCue } from "@/lib/oop-game/audio";
import {
  actTown, createTownState, HARBOR_VEHICLES, MAX_PARCELS, PARCEL_ORDERS,
  TICKET_PRICE, TOWN_LEVELS,
  type HarborOrderId, type ParcelContents, type ParcelDestination,
  type TownAction, type TownFeedback, type TownMissionId, type TownState, type VehicleKind,
} from "@/lib/oop-game/town-engine";
import { BankArt, HarborArt, ParcelArt, VehicleArt } from "./town-art";
import s from "./town-mission.module.css";

export type TownMissionProps = {
  missionId: TownMissionId;
  onComplete: (id: TownMissionId) => void;
  onSound: (cue: SoundCue) => void;
  onInteraction: () => void;
  onMap: () => void;
  onNext?: () => void;
  motionOff: boolean;
};

const CONTENT_LABELS = { books: "Books", tea: "Tea" };
const PLACE_LABELS = { hilltop: "Hilltop", harbor: "Harbor" };
const TERRAIN_LABELS = { road: "Road", water: "Water", rooftop: "Rooftop" };
const WORKSHOP_TITLES = {
  "parcel-post": "Made to order.",
  "pocket-bank": "A little pocket money.",
  "harbor-dispatch": "Find each parcel a ride.",
};
const WIN_TITLES = {
  "parcel-post": "Perfectly packed.",
  "pocket-bank": "Next stop: town!",
  "harbor-dispatch": "Every route, delivered.",
};

function Arrow({ direction = "right" }: { direction?: "left" | "right" }) {
  return <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d={direction === "left" ? "M16 10H4m5-5-5 5 5 5" : "M4 10h12m-5-5 5 5-5 5"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function ParcelIcon({ tea = false }: { tea?: boolean }) {
  return <svg viewBox="0 0 44 44" width="40" height="40" fill="none" aria-hidden="true"><g stroke="#36544c" strokeWidth="2" strokeLinejoin="round">
    {tea ? <><path d="M9 16h24v9c0 14-24 14-24 0v-9Z" fill="#dfb2a0" /><path d="M33 18h3c9 0 7 13-4 10" /><path d="M16 5q-4 5 0 8m9-8q-4 5 0 8" stroke="#8a9e89" strokeLinecap="round" /><path d="M8 38h29" strokeLinecap="round" /></> : <><path d="M8 9h25v28H8Z" fill="#a8beb7" /><path d="M12 5h25v28H12Z" fill="#e9c37f" /><path d="M18 5v28" /><path d="M23 13h9m-9 6h7" strokeLinecap="round" /></>}
  </g></svg>;
}

function StarSeal() {
  return <svg viewBox="0 0 76 76" width="76" height="76" fill="none" aria-hidden="true"><path d="m38 3 8 7 11-1 3 11 10 6-3 11 4 10-10 7-3 11-11-1-9 8-9-8-11 1-3-11-10-7 4-10-3-11 10-6 3-11 11 1 8-7Z" fill="#e8c970" stroke="#8d9055" strokeWidth="2" /><circle cx="38" cy="37" r="22" fill="#f5e1a1" stroke="#a6a267" strokeWidth="1.5" /><path d="m27 37 8 8 15-17" stroke="#49725d" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function ObjectReadout({ state }: { state: TownState }) {
  if (state.id === "parcel-post") {
    const latest = state.parcels.at(-1);
    return <><span className={s.memoryTitle}>OBJECT MEMORY</span><code>{latest ? `${latest.id} → Parcel { ${latest.contents}, ${latest.destination}, ${latest.weight} kg }` : "Parcel class → 0 objects (a blueprint is waiting)"}</code></>;
  }
  if (state.id === "pocket-bank") return <><span className={s.memoryTitle}>TWO SEPARATE OBJECTS</span><code>wallet → Wallet@1: {state.balance} {state.balance === 1 ? "coin" : "coins"} <span>·</span> friend → Wallet@2: {state.friendBalance} {state.friendBalance === 1 ? "coin" : "coins"}</code></>;
  return <><span className={s.memoryTitle}>THE DISPATCHER&apos;S VIEW</span><code>{state.lastDispatch ?? "DeliveryVehicle vehicle;  // one shared operation"}</code></>;
}

export function TownMission({ missionId, onComplete, onSound, onInteraction, onMap, onNext, motionOff }: TownMissionProps) {
  const [state, setState] = useState(() => createTownState(missionId));
  const [contents, setContents] = useState<ParcelContents>("books");
  const [destination, setDestination] = useState<ParcelDestination>("hilltop");
  const [weight, setWeight] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<HarborOrderId>("mill-crate");
  const [vehicle, setVehicle] = useState<VehicleKind>("truck");
  const [feedback, setFeedback] = useState<TownFeedback>({ kind: "info", message: "Everything is ready. Try an action and watch the objects respond." });
  const [revision, setRevision] = useState(0);
  const [worldAction, setWorldAction] = useState<"construct" | "send" | "coin" | "ticket" | VehicleKind | null>(null);
  const titleId = useId();
  const completionRef = useRef<HTMLHeadingElement>(null);
  const level = TOWN_LEVELS.find((entry) => entry.id === missionId)!;

  useEffect(() => {
    if (state.won) completionRef.current?.focus({ preventScroll: true });
  }, [state.won]);

  function select(action: () => void) {
    onInteraction();
    onSound("tap");
    action();
  }

  function act(action: TownAction) {
    onInteraction();
    const outcome = actTown(state, action);
    setState(outcome.state);
    setFeedback(outcome.feedback);
    setRevision((value) => value + 1);
    setWorldAction(outcome.feedback.kind !== "success" ? null : action.type === "build-parcel" ? "construct" : action.type === "dispatch-parcel" ? "send" : action.type === "deposit" ? "coin" : action.type === "buy-ticket" ? "ticket" : action.type === "deliver-order" ? action.vehicle : null);
    if (outcome.cue) onSound(outcome.cue);
    if (outcome.won && !state.won) onComplete(missionId);
    if (outcome.state.id === "harbor-dispatch" && action.type === "deliver-order") {
      const nextOrder = outcome.state.orders.find((order) => !order.delivered);
      if (outcome.state.orders.find((order) => order.id === action.orderId)?.delivered && nextOrder) setSelectedOrder(nextOrder.id);
    }
  }

  function reset() {
    select(() => {
      setState(createTownState(missionId));
      setContents("books");
      setDestination("hilltop");
      setWeight(1);
      setFeedback({ kind: "info", message: "A fresh start. Your completed mission on the map stays saved." });
      setSelectedOrder("mill-crate");
      setVehicle("truck");
      setWorldAction(null);
      setRevision((value) => value + 1);
    });
  }

  const deliveredCount = state.id === "parcel-post" ? state.deliveredOrders.length : state.id === "pocket-bank" ? Number(state.ticketPurchased) : state.orders.filter((order) => order.delivered).length;
  const currentOrder = state.id === "harbor-dispatch" ? state.orders.find((order) => order.id === selectedOrder)! : null;

  return <section className={`${s.town} ${motionOff ? s.still : ""}`} aria-labelledby={titleId}>
    <div className={s.adventure}>
      <div className={s.sceneTop}>
        <button type="button" className={s.mapButton} onClick={() => select(onMap)}><Arrow direction="left" />Town map</button>
        <span className={s.missionNumber}>MISSION {String(level.number).padStart(2, "0")} <span>/</span> {level.concept}</span>
        <button type="button" className={s.reset} onClick={reset}>Start over</button>
      </div>
      <div className={s.scene} data-feedback={feedback.kind} key={revision}>
        <span className={s.sceneTag}>{missionId === "parcel-post" ? "THE VILLAGE POST" : missionId === "pocket-bank" ? "POCKET BANK & RAILWAY" : "HARBOR DELIVERY CLUB"}</span>
        {state.id === "parcel-post" ? <ParcelArt built={state.parcels.filter((parcel) => parcel.status === "ready").length} delivered={deliveredCount} constructing={worldAction === "construct"} sending={worldAction === "send"} /> : state.id === "pocket-bank" ? <BankArt balance={state.balance} purchased={state.ticketPurchased} coinChange={worldAction === "coin"} ticketNew={worldAction === "ticket"} /> : <HarborArt delivered={deliveredCount} activeVehicle={worldAction === "truck" || worldAction === "boat" || worldAction === "drone" ? worldAction : undefined} deliveredVehicles={state.orders.flatMap((order) => order.vehicle ? [order.vehicle] : [])} />}
        <span className={s.sceneProgress}>{state.completedObjectives.length}/{level.objectives.length} goals complete</span>
      </div>
      <div className={s.story}>
        <p className={s.eyebrow}>A REAL-WORLD OBJECT STORY</p>
        <h2 id={titleId}>{level.title}</h2>
        <p>{level.mission}</p>
      </div>
      <ul className={s.goals} aria-label="Mission goals">
        {level.objectives.map((objective) => {
          const done = state.completedObjectives.includes(objective.id);
          return <li key={objective.id} data-complete={done}><span className={s.goalCheck} aria-hidden="true">{done ? <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="m3 8 3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg> : null}</span><span>{done ? <span className={s.srOnly}>Completed: </span> : null}{objective.label}</span></li>;
        })}
      </ul>
      <div className={s.memory}><ObjectReadout state={state} /></div>
    </div>

    <div className={s.workshop}>
      {state.won ? <div className={s.win}>
        <StarSeal />
        <p className={s.eyebrow}>MISSION RESTORED</p>
        <h3 ref={completionRef} tabIndex={-1}>{WIN_TITLES[missionId]}</h3>
        <p>{level.debrief}</p>
        <button type="button" className={s.primary} onClick={() => select(onNext ?? onMap)}>{onNext ? "Next adventure" : "Back to the map"}<Arrow /></button>
        <div className={s.winLinks}><button type="button" onClick={() => select(onMap)}>Explore the map</button><button type="button" onClick={reset}>Play this one again</button></div>
      </div> : <>
        <div className={s.workshopHead}><p className={s.eyebrow}>{level.concept.toUpperCase()} / HANDS ON</p><h3>{WORKSHOP_TITLES[missionId]}</h3><p>{state.id === "parcel-post" ? "Pick the values, build an object, then send that very parcel." : state.id === "pocket-bank" ? "Protect the balance. Use the wallet’s own methods to get your ticket." : "Choose an order and a vehicle. One method call; three different journeys."}</p></div>

        {state.id === "parcel-post" ? <div className={s.controls}>
          <div className={s.orderCards} aria-label="Customer orders">
            {PARCEL_ORDERS.map((order) => <div key={order.id} className={s.customer} data-complete={state.deliveredOrders.includes(order.id)}><ParcelIcon tea={order.contents === "tea"} /><div><strong>{order.recipient}&apos;s order {state.deliveredOrders.includes(order.id) ? <span>Delivered</span> : null}</strong><p>{CONTENT_LABELS[order.contents]} · {PLACE_LABELS[order.destination]} · {order.weight} kg</p></div></div>)}
          </div>
          <fieldset className={s.field}><legend>1. What goes inside?</legend><div className={s.choices}>{(["books", "tea"] as const).map((value) => <button type="button" key={value} aria-pressed={contents === value} onClick={() => select(() => setContents(value))}>{CONTENT_LABELS[value]}</button>)}</div></fieldset>
          <fieldset className={s.field}><legend>2. Where is it going?</legend><div className={s.choices}>{(["hilltop", "harbor"] as const).map((value) => <button type="button" key={value} aria-pressed={destination === value} onClick={() => select(() => setDestination(value))}>{PLACE_LABELS[value]}</button>)}</div></fieldset>
          <fieldset className={s.field}><legend>3. Set its weight</legend><div className={s.choices}>{[0, 1, 2, 3].map((value) => <button type="button" key={value} aria-pressed={weight === value} onClick={() => select(() => setWeight(value))}>{value} kg</button>)}</div></fieldset>
          <div className={s.codePreview}><span>CONSTRUCTOR CALL</span><code>new Parcel(&quot;{contents}&quot;, &quot;{destination}&quot;, {weight})</code></div>
          <button type="button" className={s.primary} disabled={state.parcels.length >= MAX_PARCELS} onClick={() => act({ type: "build-parcel", contents, destination, weight })}>Construct parcel<Arrow /></button>
          <div className={s.shelfHead}><strong>On your packing shelf</strong><span>{state.parcels.length}/{MAX_PARCELS} objects</span></div>
          {state.parcels.length ? <ul className={s.parcelShelf}>{state.parcels.map((parcel) => <li key={parcel.id} data-complete={parcel.status === "delivered"}>
            <ParcelIcon tea={parcel.contents === "tea"} />
            <div className={s.parcelFields}><code>{parcel.id}</code><p>{CONTENT_LABELS[parcel.contents]} · {PLACE_LABELS[parcel.destination]} · {parcel.weight} kg</p><span>{parcel.status === "delivered" ? "Delivered safely" : "Values set when this parcel was built"}</span></div>
            {parcel.status === "ready" ? <div className={s.parcelActions}><button type="button" className={s.smallAction} onClick={() => act({ type: "dispatch-parcel", parcelId: parcel.id })}>Send <Arrow /></button><button type="button" className={s.remove} aria-label={`Remove ${parcel.id} from the shelf`} onClick={() => act({ type: "discard-parcel", parcelId: parcel.id })}>Remove</button></div> : null}
          </li>)}</ul> : <p className={s.empty}>No parcels yet. The class is the recipe; your first constructor call makes a real object.</p>}
        </div> : null}

        {state.id === "pocket-bank" ? <div className={s.controls}>
          <div className={s.wallets}>
            <div className={s.myWallet}><span>YOUR WALLET <code>Wallet@1</code></span><strong>{state.balance}<small>{state.balance === 1 ? "coin" : "coins"}</small></strong><p>Private balance · methods only</p></div>
            <div className={s.friendWallet}><span>FRIEND&apos;S WALLET</span><strong>{state.friendBalance}<small>{state.friendBalance === 1 ? "coin" : "coins"}</small></strong><p>Wallet@2 · a separate object</p></div>
          </div>
          <div className={s.guard}><div><span className={s.stepNumber}>1</span><strong>Meet the guard</strong>{state.guardDemonstrated ? <span className={s.doneLabel}>Observed</span> : null}</div><p>Can a caller skip the wallet&apos;s rules? Try writing the private field directly.</p><button type="button" className={s.testButton} onClick={() => act({ type: "direct-write", value: 99 })}><code>wallet.balance = 99;</code><span>Try it</span></button></div>
          <div className={s.guard}><div><span className={s.stepNumber}>2</span><strong>Deposit your 3 spare coins</strong><span className={s.doneLabel}>{state.totalDeposited}/3 deposited</span></div><p>The deposit method accepts positive coins. Your friend&apos;s wallet keeps its own state.</p><div className={s.deposits}>{[1, 2, 3].map((amount) => <button type="button" key={amount} disabled={state.totalDeposited + amount > 3} onClick={() => act({ type: "deposit", amount })}><span className={s.coinMark} aria-hidden="true">{amount}</span><code>deposit({amount})</code></button>)}</div><button type="button" className={s.tryInvalid} onClick={() => act({ type: "deposit", amount: -1 })}>What happens if I deposit −1?</button></div>
          <div className={s.ticket}><div><span className={s.stepNumber}>3</span><strong>A ticket to town</strong><span>{TICKET_PRICE} coins</span></div><p>A purchase must never make the balance negative. Try the ticket machine whenever you&apos;re ready.</p><div className={s.codePreview}><span>PUBLIC METHOD</span><code>wallet.buyTicket()</code></div><button type="button" className={s.primary} disabled={state.ticketPurchased} onClick={() => act({ type: "buy-ticket" })}>{state.ticketPurchased ? "Ticket ready" : "Buy the train ticket"}<Arrow /></button></div>
        </div> : null}

        {state.id === "harbor-dispatch" ? <div className={s.controls}>
          <fieldset className={s.field}><legend>1. Choose the next order</legend><div className={s.harborOrders}>{state.orders.map((order) => <button type="button" key={order.id} aria-pressed={selectedOrder === order.id} disabled={order.delivered} onClick={() => select(() => setSelectedOrder(order.id))}><span className={s.orderDot} data-terrain={order.terrain} /><span><strong>{order.label}</strong><small>{order.destination} · {order.weight} kg · {TERRAIN_LABELS[order.terrain]}</small></span>{order.delivered ? <span className={s.deliveredLabel}>Delivered</span> : null}</button>)}</div></fieldset>
          <fieldset className={s.field}><legend>2. Assign a vehicle object</legend><div className={s.vehicles}>{HARBOR_VEHICLES.map((entry) => <button type="button" key={entry.id} aria-pressed={vehicle === entry.id} onClick={() => select(() => setVehicle(entry.id))}><VehicleArt vehicle={entry.id} /><strong>{entry.label}</strong><small>{TERRAIN_LABELS[entry.terrain]} · ≤{entry.capacity} kg</small></button>)}</div></fieldset>
          <p className={s.vehicleNote}>{HARBOR_VEHICLES.find((entry) => entry.id === vehicle)?.behavior}</p>
          <div className={s.codePreview}><span>ONE SHARED OPERATION</span><code>DeliveryVehicle vehicle = new {HARBOR_VEHICLES.find((entry) => entry.id === vehicle)?.className}();<br />vehicle.deliver(order);</code></div>
          <button type="button" className={s.primary} disabled={!currentOrder || currentOrder.delivered} onClick={() => act({ type: "deliver-order", orderId: selectedOrder, vehicle })}>Dispatch {vehicle}<Arrow /></button>
          <div className={s.routeNote}><strong>Same call. Different behavior.</strong><p>Truck rolls, Boat sails, Drone flies. The object behind <code>vehicle</code> selects the implementation at runtime.</p></div>
        </div> : null}

        <div className={s.feedback} role="status" aria-live="polite" aria-atomic="true" data-kind={feedback.kind}><span aria-hidden="true" className={s.feedbackMark}>{feedback.kind === "error" ? "!" : feedback.kind === "success" ? "+" : "i"}</span><p>{feedback.message}</p></div>
      </>}

      <details className={s.hint}><summary>How this works + a gentle hint</summary><div><p>{level.brief}</p><p><strong>A nudge:</strong> {level.hint}</p></div></details>
      <details className={s.trace}><summary>Peek at the object trace <span>{state.trace.length} events</span></summary><div><code>{state.id === "parcel-post" ? 'class Parcel { String contents, destination; int weight; }' : state.id === "pocket-bank" ? 'class Wallet { private int balance; /* public methods */ }' : 'interface DeliveryVehicle { void deliver(Order order); }'}</code>{state.trace.length ? <ol>{state.trace.map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}</ol> : <p>No calls yet. Every action leaves a small trail here.</p>}</div></details>
    </div>
  </section>;
}
