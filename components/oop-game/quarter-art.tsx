import { useId } from "react";
import s from "./quarter-mission.module.css";

export type QuarterWorldCue = "install" | "refill" | "brew" | "water" | "care" | "harvest" | "compare" | "lend" | null;

function Neighbor({ x, y, color = "#d68f76", hat = false }: { x: number; y: number; color?: string; hat?: boolean }) {
  return <g transform={`translate(${x} ${y})`} stroke="#314f4b" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M-19 0v-46q18-18 38 0V0" fill={color} /><path d="M-11 0v24m23-24v24" stroke="#445e60" strokeWidth="10" />
    <path d="M-22-41q-10 14-8 31m51-31q12 15 11 31" fill="none" stroke={color} strokeWidth="11" />
    <circle cy="-67" r="23" fill="#ecc39c" /><path d="M-23-70q-1-32 27-26 26 4 19 28-15-1-24-15-5 9-22 13Z" fill="#65584a" />
    <path d="M-9-67v3m18-3v3m-14 9q5 6 10 0" fill="none" />
    <path d="M-12-43v38h25v-38" fill="#e7dfb9" /><path d="M-7-22H8" stroke="#b5b996" />
    {hat ? <><ellipse cy="-88" rx="36" ry="8" fill="#d4b579" /><path d="M-22-91q0-30 23-27 22 0 23 27" fill="#e4ca8e" /><path d="M-22-95h46" stroke="#879f78" strokeWidth="5" /></> : null}
  </g>;
}

export function ModuleArt({ module }: { module: "grinder" | "steamer" | "tea-basket" }) {
  return <svg viewBox="0 0 100 90" width="100" height="90" aria-hidden="true"><g stroke="#35544d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    {module === "grinder" ? <><path d="M28 19h44l-8 23H36Z" fill="#d2b396" /><path d="M29 43h42v31H29Z" fill="#91b3a3" /><path d="M36 74h29v7H36Z" fill="#bdceb0" /><path d="M42 6h16v13H42Z" fill="#e5ce91" /><path d="M42 31q8-8 15 0-8 9-15 0Z" fill="#8a6e51" /><path d="m50 28-1 7" stroke="#d8b28a" strokeWidth="2" /><circle cx="50" cy="58" r="7" fill="#f2dfaa" /></> : module === "steamer" ? <><rect x="28" y="23" width="44" height="42" rx="9" fill="#bdafcd" /><path d="M38 65v15h30m-3-55V12H53m-15 0H27" fill="none" /><path d="M39 45h22" stroke="#ede4d1" strokeWidth="5" /><path d="M19 62q-8-10 0-20m62 12q8-10 0-20" fill="none" stroke="#a4bcb0" /></> : <><path d="M22 39h56l-8 40H31Z" fill="#d9bc7f" /><path d="M32 39V23q18-18 36 0v16" fill="none" /><path d="m40 47 3 25m17-25-3 25M24 52h51m-48 12h46" stroke="#f7e6b9" strokeWidth="2" /><path d="M48 37c-19 0-23-9-20-18 15 0 21 7 20 18Zm0-3c0-19 11-26 24-21-2 15-10 22-24 21Z" fill="#94b782" /></>}
  </g></svg>;
}

export function CafeArt({ modules, water, delivered, cue }: { modules: readonly ("grinder" | "steamer" | "tea-basket")[]; water: number; delivered: readonly string[]; cue: QuarterWorldCue }) {
  const title = useId();
  return <svg viewBox="0 0 720 410" role="img" aria-labelledby={title}>
    <title id={title}>{`Riverside Café. A coffee machine has ${modules.length} installed parts and ${water} water units. ${delivered.length} drinks served.`}</title>
    <rect width="720" height="410" fill="#e8dfc7" /><path d="M0 0h720v61H0Z" fill="#79998a" /><path d="M0 16h720m-720 24h720" stroke="#91ad94" strokeWidth="2" />
    <rect x="33" y="84" width="151" height="173" rx="65" fill="#739d98" stroke="#42665e" strokeWidth="3" /><path d="M39 190q39-53 72-7t66-9v77H39Z" fill="#a7c494" /><path d="M108 90v162m-67-77h136" stroke="#dcd5ac" strokeWidth="7" />
    <circle cx="60" cy="119" r="15" fill="#f1d38a" /><path d="M0 290h720v120H0Z" fill="#c9bb94" /><path d="M0 344h720m-720 38h720" stroke="#aa9c78" strokeWidth="2" />
    <g stroke="#35544e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M284 0v71m-25 1h51l-10-27h-32Z" fill="#e8bd73" /><path d="M579 0v71m-25 1h51l-10-27h-32Z" fill="#e8bd73" />
      <path d="M85 267h548v24H85Z" fill="#b7c6a0" /><path d="M105 292h506v74H105Z" fill="#7f9d89" /><path d="M126 312h461m-461 34h461" stroke="#b2c7a1" strokeWidth="2" />
      <rect x="204" y="129" width="283" height="142" rx="18" fill="#9db9aa" /><path d="M214 149h263v88H214Z" fill="#dfe3c7" /><path d="M218 238h252v18H218Z" fill="#4c7166" />
      <path d="M220 141h251" stroke="#c9d7b7" strokeWidth="5" />
      <rect x="433" y="160" width="34" height="66" rx="8" fill="#e9ead4" /><rect x="438" y={218 - water * 17} width="24" height={water * 17} rx="4" fill="#7bb8b3" stroke="none" className={s.waterGauge} />
      <path d="M440 184h20m-20 17h20" stroke="#b4c9b7" strokeWidth="2" />
      <circle cx="448" cy="247" r="5" fill={water > 0 ? "#e4d383" : "#cc8b77"} strokeWidth="2" />
      <path d="M245 257v15m27-15v15m55-15v15m26-15v15" stroke="#e8dfbf" strokeWidth="6" />
      <path d="M195 282h304" stroke="#698d75" strokeWidth="7" />
      <path d="M132 265v-43m-9 18q-13-22-5-36 20 7 17 32m0-11q5-26 24-25 5 23-21 39" fill="#7fa580" />
      <path d="M113 254h45l-8 25h-29Z" fill="#d79478" />
    </g>
    {[0, 1].map((index) => <g key={index}><rect x={229 + index * 96} y="157" width="83" height="75" rx="8" fill="#b8c9ac" stroke="#83a187" strokeWidth="2" strokeDasharray={modules[index] ? undefined : "4 5"} />{modules[index] ? <g className={cue === "install" ? s.moduleArrive : undefined}><svg x={226 + index * 96} y="150" width="88" height="80" viewBox="0 0 100 90"><ModuleArt module={modules[index]} /></svg></g> : <text x={270 + index * 96} y="200" textAnchor="middle" fill="#5c7e66" fontSize="13" fontFamily="sans-serif">empty slot</text>}</g>)}
    <Neighbor x={562} y={295} color="#bd9ca6" />
    <g stroke="#35544e" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      {delivered.map((drink, index) => <g key={drink} className={cue === "brew" && index === delivered.length - 1 ? s.cupArrive : undefined}><g transform={`translate(${224 + index * 87} 267)`}><ellipse cy="26" rx="31" ry="5" fill="#a09872" opacity=".3" stroke="none" /><path d="M-22-13h44v26q0 26-44 0v-26Z" fill={drink === "tea" ? "#b4c89b" : drink === "latte" ? "#d4adc0" : "#f0d193"} /><path d="M22-7h8c16 0 14 22-8 20" fill="none" /><ellipse cy="-13" rx="22" ry="5" fill={drink === "tea" ? "#a2ac6a" : "#987153"} /><path d="M-12-14q10-9 22 0" stroke="#f0dfb9" fill="none" strokeWidth="2" /></g></g>)}
      {cue === "brew" ? <g className={s.steam}><path d="M223 247q-8-13 0-25t0-22m88 47q-8-13 0-25t0-22m87 47q8-13 0-25t0-22" stroke="#fff4d4" strokeWidth="4" fill="none" /></g> : null}
      {cue === "refill" ? <g className={s.waterDrops} fill="#75aaa9" stroke="none"><circle cx="444" cy="124" r="5" /><circle cx="454" cy="101" r="4" /><circle cx="461" cy="133" r="3" /></g> : null}
      <rect x="40" y="331" width="88" height="43" rx="6" fill="#f3dfaf" /><path d="M51 347h63m-63 12h40" stroke="#a9a278" strokeWidth="3" />
    </g>
    <path d="M650 151h38m-19-19v38" stroke="#c2b697" strokeWidth="2" /><circle cx="645" cy="219" r="4" fill="#adbaa1" />
  </svg>;
}
