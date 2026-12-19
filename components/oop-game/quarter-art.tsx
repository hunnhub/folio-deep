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

type PlantView = { id: "sunflower" | "mint"; water: number; light: "sun" | "shade" | null; harvested: boolean };

function GrowingPlant({ plant, x, selected, active, cue }: { plant: PlantView; x: number; selected: boolean; active: boolean; cue: QuarterWorldCue }) {
  const height = 30 + plant.water * 27;
  return <g transform={`translate(${x} 275)`} stroke="#365c49" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    {selected ? <ellipse cy="30" rx="77" ry="16" fill="#ecdd99" opacity=".8" stroke="#c4b56d" strokeDasharray="4 5" strokeWidth="2" /> : null}
    <g className={active && cue === "harvest" ? s.harvestBounce : undefined}>
      <path d="M-35-3h70l-9 49h-52Z" fill={plant.id === "sunflower" ? "#dca17a" : "#b1a5c6"} /><path d="M-39-11h78V0h-78Z" fill={plant.id === "sunflower" ? "#e7ba8d" : "#c9bdd7"} />
      <path d={`M0-11V${-height}`} stroke="#638654" strokeWidth="6" />
      <path d="M-1-30c-24 0-34-13-27-28 21 2 32 12 27 28Z" fill="#91b57e" /><path d="M1-40c0-23 13-31 31-25 0 21-14 28-31 25Z" fill="#bad08f" />
      {plant.water > 0 ? <><path d="M-1-57c-23 0-32-12-25-26 19 1 29 11 25 26Z" fill="#a3bf83" /><path d="M1-68c0-22 13-29 29-23-1 18-14 27-29 23Z" fill="#8eb37c" /></> : null}
      {plant.id === "sunflower" && plant.water === 2 ? <g transform={`translate(0 ${-height - 8})`} className={active && cue === "water" ? s.flowerBloom : undefined}>{Array.from({ length: 8 }, (_, index) => <ellipse key={index} cy="-24" rx="10" ry="18" transform={`rotate(${index * 45})`} fill="#ebc469" stroke="#c09c53" strokeWidth="2" />)}<circle r="19" fill="#8f7752" /><circle r="11" fill="#b7a36c" stroke="none" /><path d="m-5-3 3 3m7-4v4m-6 6h4" stroke="#827047" strokeWidth="2" /></g> : null}
      {plant.id === "mint" && plant.water === 2 ? <g fill="#a2c58a"><path d="M0-82c-26 0-33-16-25-29 19 3 28 13 25 29Z" /><path d="M0-95c0-24 16-32 33-23-3 21-17 29-33 23Z" /><path d="M-2-107c-18-9-16-24-6-32 15 8 17 20 6 32Z" /></g> : null}
    </g>
    {plant.light ? <g transform="translate(61 -112)">{plant.light === "sun" ? <><circle r="12" fill="#f3d68c" stroke="#c0a45f" strokeWidth="2" /><path d="M0-21v-5m0 47v5m-21-26h-5m47 0h5m-11-15 4-4m-30 34-4 4" stroke="#d0b36c" strokeWidth="2" /></> : <><path d="M-18 6q0-30 23-24-13 17 7 25-17 11-30-1Z" fill="#9fb9b7" stroke="#799a92" strokeWidth="2" /></>}</g> : null}
    {active && cue === "water" ? <g className={s.plantWater} stroke="#80b5bd" strokeWidth="4"><path d="M-16-155v10m15-17v11m17-3v10m-27 10v8m23-7v10" /></g> : null}
    {plant.harvested ? <g transform="translate(62 20)" className={active && cue === "harvest" ? s.basketArrive : undefined}><path d="M-21-9h42l-5 31h-32Z" fill="#cfb178" /><path d="M-16-9v-7q15-22 32 0v7" fill="none" />{plant.id === "sunflower" ? <g fill="#8a7854" stroke="none"><ellipse cx="-8" cy="-7" rx="4" ry="7" transform="rotate(-20)" /><ellipse cx="6" cy="-9" rx="4" ry="7" transform="rotate(20)" /></g> : <path d="M0-5c-21-2-20-18-14-23 15 3 20 10 14 23Zm0-4c0-22 13-27 23-20-3 17-11 23-23 20Z" fill="#91b57e" />}</g> : null}
  </g>;
}

export function GlasshouseArt({ plants, selected, activePlant, cue }: { plants: readonly PlantView[]; selected: string; activePlant: string | null; cue: QuarterWorldCue }) {
  const title = useId();
  return <svg viewBox="0 0 720 410" role="img" aria-labelledby={title}>
    <title id={title}>{`The inheritance glasshouse. ${plants.map((plant) => `${plant.id}: ${plant.water} of 2 water, ${plant.light ?? "no light care yet"}${plant.harvested ? ", harvested" : ""}`).join(". ")}. Choose either plant using the labeled plant buttons.`}</title>
    <rect width="720" height="410" fill="#d1e6d9" /><circle cx="609" cy="58" r="31" fill="#efd48d" /><path d="M0 179q109-91 219 0t229-17 272 8v240H0Z" fill="#a8c297" />
    <path d="M65 130 360 26l295 104v232H65Z" fill="#d8e8cd" fillOpacity=".63" stroke="#6e9582" strokeWidth="5" /><path d="M360 29v329M67 132h585M84 220h551m-501-91L360 28l218 102M174 96v263M545 96v263" fill="none" stroke="#92b09b" strokeWidth="4" />
    <path d="M66 362h590v48H66Z" fill="#c6c0a0" /><path d="M81 385h559" stroke="#a8a786" strokeWidth="3" strokeDasharray="11 9" />
    <path d="M152 325h408v17H152Z" fill="#e0c697" stroke="#758c65" strokeWidth="3" /><path d="M168 342v30m375-30v30" stroke="#7e976d" strokeWidth="7" />
    {plants.map((plant, index) => <GrowingPlant key={plant.id} plant={plant} x={index === 0 ? 251 : 465} selected={selected === plant.id} active={activePlant === plant.id} cue={cue} />)}
    <Neighbor x={103} y={321} color="#8eada0" hat />
    <g stroke="#476c59" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"><path d="M591 287h57v39h-57Z" fill="#a5b5bc" /><path d="M648 293q26-13 29 10-6 15-29 12m-55-12-23-14-9 10 30 20" fill="#a5b5bc" /><path d="M611 288v-11q12-17 22 0v11" fill="none" /><path d="M613 307h16" stroke="#dce4cf" /><path d="M592 179v-37m0 15c-20 0-25-12-20-25 17 1 23 11 20 25Zm0-10c0-20 12-28 27-23-2 19-14 27-27 23Z" fill="#9cba85" /><path d="M575 176h35l-5 29h-25Z" fill="#d5a581" /></g>
    <path d="M24 345h29m-14-14v28m649-163h22m-11-11v22" stroke="#f3efcf" strokeWidth="3" strokeLinecap="round" />
  </svg>;
}

type BookView = { id: string; isbn: string; title: string; onLoan: boolean };

export function LibraryArt({ books, selectedObject, cue }: { books: readonly BookView[]; selectedObject: string; cue: QuarterWorldCue }) {
  const title = useId();
  return <svg viewBox="0 0 720 410" role="img" aria-labelledby={title}>
    <title id={title}>{`Lantern Library. Three separate Book objects. ${books.map((book) => `${book.id}: ${book.title}, ISBN ${book.isbn}, ${book.onLoan ? "on loan" : "on the shelf"}`).join(". ")}. Selected object ${selectedObject}.`}</title>
    <rect width="720" height="410" fill="#c8d4c7" /><path d="M0 0h720v78H0Z" fill="#719388" /><path d="M25 104h670v191H25Z" fill="#487268" stroke="#315d54" strokeWidth="3" />
    <path d="M33 169h654m-654 70h654" stroke="#b0ba98" strokeWidth="9" />
    {[0, 1].map((row) => <g key={row} transform={`translate(50 ${row * 70 + 116})`} stroke="#36574f" strokeWidth="2">{Array.from({ length: 20 }, (_, index) => <rect key={index} x={index * 30} y={index % 3 === 0 ? 4 : 0} width={20 + index % 3} height={46 - (index % 3 === 0 ? 4 : 0)} rx="3" fill={["#b3c59a", "#c1a5b8", "#dec386", "#8fb1ad"][index % 4]} />)}</g>)}
    <path d="M0 319h720v91H0Z" fill="#d7c79f" /><path d="M0 360h720m-720 30h720" stroke="#b8a77f" strokeWidth="2" />
    <g stroke="#34554d" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"><path d="M81 308h475v20H81Z" fill="#dbc28b" /><path d="M100 328h436v47H100Z" fill="#9aae8a" /><path d="M120 347h394" stroke="#c2c9a2" /><circle cx="381" cy="46" r="26" fill="#e5c37b" /><path d="M381 20V0m-10 43h20m-10-9v18" stroke="#9e945d" /></g>
    {books.map((book, index) => <g key={book.id} className={book.onLoan && cue === "lend" ? s.bookLend : undefined}><g transform={`translate(${111 + index * 139} 202)`} stroke="#35554d" strokeWidth="3" strokeLinejoin="round">
      {selectedObject === book.id ? <rect x="-10" y="-10" width="128" height="129" rx="12" fill="#f1d78f" opacity=".65" stroke="#e8d494" strokeWidth="3" /> : null}
      <path d="M5 8h104v97H5Z" fill="#eee4c3" /><path d="M0 0h98v100H0Z" fill={index === 2 ? "#a4b2c4" : "#d7a27f"} /><path d="M13 0v100" stroke={index === 2 ? "#7d91ac" : "#b48666"} strokeWidth="5" /><path d="M27 15h57v56H27Z" fill={index === 2 ? "#c3d3d0" : "#ecdfb1"} stroke="none" />
      {index === 2 ? <><circle cx="56" cy="42" r="18" fill="#92b4ad" stroke="#5d8980" strokeWidth="2" /><path d="M38 42h36m-18-18q-14 18 0 36m0-36q14 18 0 36" fill="none" stroke="#dce3c9" strokeWidth="2" /></> : <><path d="M54 58V35" stroke="#7b9b63" strokeWidth="4" /><path d="M54 45c-20 0-22-11-17-19 15 0 21 8 17 19Zm0-9c0-20 12-27 24-22-2 17-10 24-24 22Z" fill="#99b47a" stroke="#7b9b63" strokeWidth="2" /><circle cx="47" cy="30" r="5" fill="#d99476" stroke="none" /></>}
      <text x="57" y="88" fill="#5c624e" stroke="none" fontSize="10" textAnchor="middle" fontFamily="monospace">{book.id}</text>
      {book.onLoan ? <g><path d="M-3 4h105v22H-3Z" fill="#b6d1a0" stroke="#779b69" strokeWidth="2" /><text x="50" y="19" fill="#41613c" stroke="none" fontSize="10" textAnchor="middle" fontFamily="sans-serif">ON LOAN</text></g> : null}
    </g></g>)}
    <Neighbor x={626} y={317} color="#a59ab6" />
    <g transform="translate(625 251)" stroke="#35554d" strokeWidth="2"><circle cx="-9" cy="-3" r="8" fill="none" /><circle cx="9" cy="-3" r="8" fill="none" /><path d="M-1-4h2m-18 0-6-3m40 3 6-3" /></g>
    {cue === "compare" ? <g className={s.compareGlint} stroke="#fff1bf" strokeWidth="3" strokeLinecap="round"><path d="M222 278h32m-16-16v32m124-18h20m-10-10v20" /></g> : null}
    <g stroke="#476a59" strokeWidth="2.5"><rect x="41" y="337" width="46" height="36" rx="5" fill="#e5d3a3" /><path d="M53 349h21m-21 10h13" stroke="#9f9c75" /></g>
  </svg>;
}
