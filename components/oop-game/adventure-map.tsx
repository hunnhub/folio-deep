"use client";

import { useState, type CSSProperties } from "react";
import { RobotPortrait } from "./game-art";
import s from "./adventure-map.module.css";

export type MapMission = {
  id: string;
  number: number;
  title: string;
  concept: string;
  description: string;
  area: "grove" | "town" | "quarter";
  icon: "seed" | "robots" | "link" | "parcel" | "bank" | "fleet" | "coffee" | "flower" | "book";
};

type AdventureMapProps = {
  missions: readonly MapMission[];
  completed: readonly string[];
  onSelect: (index: number) => void;
  onSound?: () => void;
  motionOff?: boolean;
  initialMissionIndex?: number;
};

const locations = [
  { x: 165, y: 440, mx: 138, my: 637, name: "Seed Garden", reward: "Bring the first garden to life" },
  { x: 310, y: 320, mx: 228, my: 483, name: "Twin Bridge", reward: "Build your two-bot team" },
  { x: 442, y: 171, mx: 158, my: 298, name: "Reference Peak", reward: "Discover a new connection" },
  { x: 602, y: 299, mx: 412, my: 436, name: "Parcel Post", reward: "Make your first town delivery" },
  { x: 754, y: 178, mx: 423, my: 204, name: "Pocket Bank", reward: "Keep the town’s next journey on track" },
  { x: 805, y: 463, mx: 475, my: 647, name: "Harbor Dispatch", reward: "Bring the harbor crew together" },
] as const;

const quarterLocations = [
  { x: 265, y: 445, mx: 174, my: 579, name: "Riverside Café", reward: "Make a little something together" },
  { x: 510, y: 226, mx: 425, my: 288, name: "Glasshouse", reward: "Help the festival flowers flourish" },
  { x: 772, y: 420, mx: 430, my: 650, name: "Lantern Library", reward: "Find the story behind every object" },
] as const;

function MissionIcon({ icon }: { icon: MapMission["icon"] }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icon === "seed" ? <><path d="M16 27V13M16 19C6 19 4 13 5 7c8-1 12 4 11 12Zm0-7C16 5 21 2 27 3c1 8-4 12-11 12" /><path d="M8 27h16" /></> : null}
      {icon === "robots" ? <><rect x="2" y="9" width="13" height="13" rx="4" /><rect x="18" y="9" width="12" height="13" rx="4" /><path d="M8 9V5m16 4V5M6 14v2m5-2v2m11-2v2m5-2v2M5 26h7m9 0h7" /></> : null}
      {icon === "link" ? <><path d="m13 9 3-3a7 7 0 0 1 10 10l-5 5a7 7 0 0 1-10 0m8 2-3 3A7 7 0 0 1 6 16l5-5a7 7 0 0 1 10 0M11 21l10-10" /></> : null}
      {icon === "parcel" ? <><path d="m4 10 12-6 12 6v15l-12 5-12-5V10Zm0 0 12 6 12-6M16 16v14M10 7l12 6v7" /></> : null}
      {icon === "bank" ? <><path d="m3 10 13-7 13 7H3Zm2 4v12m7-12v12m8-12v12m7-12v12M2 29h28" /><circle cx="16" cy="8" r="1" /></> : null}
      {icon === "fleet" ? <><path d="M3 24h26l-5 6H9l-6-6Zm13 0V3l10 17H16ZM5 19l7-10v10H5Z" /></> : null}
      {icon === "coffee" ? <><path d="M5 12h18v9a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7v-9Zm18 2h3a4 4 0 0 1 0 8h-3M3 30h24M10 8c-5-3 5-4 0-7m8 7c-5-3 5-4 0-7" /></> : null}
      {icon === "flower" ? <><path d="M16 21v10m0-3c-8 0-11-4-11-9 7 0 11 3 11 9m0-4c7 0 10-4 10-8-7 0-10 3-10 8" /><path d="M16 6c-6-10-15-1-8 5-11 2-6 14 3 9 1 11 14 8 11-1 10 4 14-8 4-11 5-9-7-13-10-2Z" /><circle cx="17" cy="12" r="4" /></> : null}
      {icon === "book" ? <><path d="M16 8C11 4 7 4 2 5v23c5-1 9-1 14 3m0-23c5-4 9-4 14-3v23c-5-1-9-1-14 3V8ZM6 11l6 2m-6 4 6 2m8-6 6-2m-6 8 6-2" /></> : null}
    </svg>
  );
}

function Tree({ x, y, size = 1, pine = false }: { x: number; y: number; size?: number; pine?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} stroke="#326452" strokeWidth="2.5" strokeLinejoin="round">
      <ellipse cy="5" rx="19" ry="7" fill="#2d6c57" opacity=".15" stroke="none" />
      <path d="M0 2v-28" stroke="#746e4c" strokeWidth="6" strokeLinecap="round" />
      {pine ? <><path d="m0-63 18 24h-9l16 25h-50l16-25h-9z" fill="#4c926d" /><path d="m0-59 10 18H2l12 20" fill="none" stroke="#79b384" /></> : <><path d="M-23-23c-13-11-4-29 7-29 3-21 28-22 33-4 17-4 28 23 13 33 4 18-16 28-29 18-15 8-27-3-24-18Z" fill="#7cb27b" /><path d="M-14-39q2-13 13-15m5 11q13-9 20 2" fill="none" stroke="#a4cc8c" strokeWidth="4" strokeLinecap="round" /></>}
    </g>
  );
}

function FlowerPatch({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeLinecap="round">
      <path d="M-11 3v-9M0 4V-9M12 2V-4" stroke="#629a6d" strokeWidth="2" />
      <g fill="#f7d98c"><circle cx="-11" cy="-8" r="4" /><circle cy="-11" r="5" /></g>
      <circle cx="12" cy="-6" r="4" fill="#e8abc0" />
      <g fill="#b78551"><circle cx="-11" cy="-8" r="1.5" /><circle cy="-11" r="1.5" /></g>
    </g>
  );
}

function Garden() {
  return (
    <g stroke="#3e6953" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cy="17" rx="65" ry="26" fill="#6f9e6f" opacity=".25" stroke="none" />
      <path d="M-52 9v-43m104 43v-43m-104 9H52m-104 16H52" fill="none" stroke="#e4d4a0" strokeWidth="5" />
      <path d="M-42 3h84l-9 22h-66z" fill="#bd8059" /><path d="M-42 3h84l-7-13h-70z" fill="#5d7851" />
      <path d="M0-5v-47" fill="none" strokeWidth="4" />
      <path d="M0-21c-26 2-35-15-32-28C-9-51 3-40 0-21Z" fill="#9acb7e" />
      <path d="M0-35c0-25 17-38 36-32C37-43 24-33 0-35Z" fill="#c4df8d" />
      <path d="M-26 12h9m10 0h9m10 0h9" stroke="#e1a16c" />
      <FlowerPatch x={-46} y={17} /><FlowerPatch x={46} y={18} />
    </g>
  );
}

function Bridge() {
  return (
    <g transform="rotate(-24)" stroke="#806a4b" strokeWidth="2.5" strokeLinecap="round">
      <path d="M-60-8Q0-23 60-8v31Q0 8-60 23Z" fill="#d4b77c" stroke="none" />
      <path d="M-59-14Q0-30 59-14v28Q0-2-59 14Z" fill="#efd39a" />
      <path d="M-45-17v27m15-31v28m15-30V5M0-25V4m15-28V5m15-26V7m15-24v27" stroke="#b99360" strokeWidth="1.5" />
      <path d="M-60-13v-24m120 24v-24M-60-31Q0-47 60-31m-120 15Q0-32 60-16" fill="none" stroke="#f5deb0" strokeWidth="5" />
      <path d="M-26-21v-22m52 22v-22" stroke="#f5deb0" strokeWidth="5" />
      <path d="M-48-39q6-12 12 0m72 0q6-12 12 0" stroke="#d2ae75" fill="none" />
    </g>
  );
}

function Observatory() {
  return (
    <g stroke="#555977" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="m-65 20 18-39 24-8 21-39 30 31 10 22 30 34Z" fill="#a9b5a4" stroke="#76958a" />
      <path d="m-23-27 21-39 15 16-15-4-9 17Z" fill="#d9dec4" stroke="none" />
      <path d="M-30-25h67v43h-67z" fill="#efe3c3" />
      <path d="M-34-26c0-47 74-47 74 0Z" fill="#b5a8d5" />
      <path d="M3-60v34m-28 0h58" fill="none" stroke="#e0cdea" />
      <path d="m13-59 26-18 7 12-26 18Z" fill="#657f95" /><path d="m38-78 7-4 9 15-8 4Z" fill="#d8d7c4" />
      <path d="M-6 18V0q10-15 20 0v18" fill="#567382" />
      <circle cx="-18" cy="-6" r="4" fill="#b6d3cf" /><circle cx="26" cy="-6" r="4" fill="#b6d3cf" />
      <path d="M-52 17h105" stroke="#dce2c0" strokeWidth="5" />
    </g>
  );
}

function PostOffice() {
  return (
    <g stroke="#765b4b" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cy="26" rx="67" ry="15" fill="#78956a" opacity=".2" stroke="none" />
      <path d="M-44-31h88v53h-88z" fill="#f0dfaf" /><path d="m-53-31 19-31h63l24 31Z" fill="#df876d" />
      <path d="M-29-50h48m-55 10h66" stroke="#f2ab86" />
      <path d="M-25 22v-30H-5v30" fill="#77998b" /><path d="M11-13h22V4H11z" fill="#94bdaf" />
      <path d="M-25-27H25v16H-25z" fill="#fff1cc" /><path d="m-14-23 14 9 14-9" fill="none" stroke="#be775e" />
      <path d="M-68 20V-5h17v25m-17-25q8-16 17 0" fill="#cd7c67" /><path d="M-65 1h10" />
      <path d="m38 8 22-3 2 20-22 3Z" fill="#d8b67e" /><path d="m49 7 2 20" stroke="#f2d297" />
      <path d="M-48 23h88" stroke="#eee2bd" strokeWidth="5" />
    </g>
  );
}

function Bank() {
  return (
    <g stroke="#5b7162" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M-45-31h90v55h-90z" fill="#d4dcb6" /><path d="m-54-31 54-35 54 35Z" fill="#7faaa0" />
      <path d="m-38-36 38-23 38 23Z" fill="#aec9ae" stroke="none" />
      <path d="M-34-24v40m23-40v40m23-40v40m23-40v40" stroke="#f3e7bd" strokeWidth="10" />
      <path d="M-43-23h86m-87 43h88m-95 9H51" stroke="#f3e7bd" strokeWidth="7" />
      <circle cy="-42" r="10" fill="#edc76e" /><path d="M-3-42h6m-3-4v8" stroke="#9c804f" />
      <path d="M-9 15V-1a9 9 0 0 1 18 0v16" fill="#638a81" />
      <path d="M-56 28h112" stroke="#b4bf9c" strokeWidth="4" />
    </g>
  );
}

function Harbor() {
  return (
    <g stroke="#547274" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M-63 4h101v34H-63z" fill="#c7a573" /><path d="M-54 4v34m15-34v34m15-34v34M-9 4v34M6 4v34m15-34v34" stroke="#e1c38c" />
      <path d="M-59 3v-14m91 14v-14m-91 49v12m91-12v12" stroke="#776d52" strokeWidth="6" />
      <path d="M-33-37h58V4h-58z" fill="#e4ddb0" /><path d="m-42-37 12-25h42l24 25Z" fill="#789ba8" />
      <path d="M-18-28h15v16h-15m15 16V-7h15V4" fill="#8ac0bf" />
      <path d="M38 20h52l-12 19H52Z" fill="#efbf7c" /><path d="M63 20v-62l28 49H63" fill="#fff0cf" /><path d="m57 9-20-4 20-29Z" fill="#d79580" />
      <path d="M41 48q7 4 14 0m12 0q7 4 14 0m-16 7q7 4 14 0" fill="none" stroke="#a8d8c7" />
    </g>
  );
}

function MapLandscape({ mobile = false }: { mobile?: boolean }) {
  const width = mobile ? 640 : 960;
  const height = mobile ? 800 : 640;
  const route = mobile ? "M138 637C147 568 263 559 228 483S107 380 158 298C219 172 413 351 412 436S505 345 423 204C489 259 581 522 475 647" : "M165 440C190 394 253 376 310 320S377 189 442 171C496 151 524 300 602 299S713 290 754 178C806 235 857 362 805 463";
  const island = mobile ? "M59 379C14 248 83 139 189 142 232 58 375 66 433 123 588 99 612 267 572 344 637 465 592 641 521 720 435 786 331 719 264 738 110 757 28 646 59 545 15 481 24 417 59 379Z" : "M65 260C40 151 138 95 261 109 361 17 481 35 535 102 667 56 856 91 887 209 946 298 906 433 813 511 704 600 490 574 407 569 292 625 79 560 62 386 46 340 48 301 65 260Z";
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={mobile ? s.mobileLandscape : s.landscape} aria-hidden="true" focusable="false">
      <g fill="#bcd9bd" opacity=".23"><circle cx={width - 42} cy="83" r="2" /><circle cx="61" cy={height - 73} r="2" /><path d={`M${width - 70} ${height - 95}v10m-5-5h10M46 171v8m-4-4h8`} stroke="#bcd9bd" strokeWidth="1.5" /></g>
      <ellipse cx={width / 2} cy={height - 39} rx={width * .36} ry="20" fill="#102f3a" opacity=".3" />
      <g transform="translate(0 22)"><path d={island} fill="#447a64" stroke="#254e49" strokeWidth="4" /></g>
      <path d={island} fill="#a2bf86" stroke="#ccdb9e" strokeWidth="5" />
      <path d={mobile ? "M61 378Q85 294 189 303T367 264Q432 387 574 345L548 544Q393 493 268 571T59 545Z" : "M65 260Q183 216 310 267T523 242Q719 199 887 209L875 377Q703 326 550 388T92 415Z"} fill="#a9c991" opacity=".75" />
      <path d={mobile ? "M264 149C206 266 300 370 228 483S299 611 264 738" : "M267 113C207 204 242 261 310 320S375 461 407 569"} fill="none" stroke="#d3d9a5" strokeWidth="61" />
      <path d={mobile ? "M264 149C206 266 300 370 228 483S299 611 264 738" : "M267 113C207 204 242 261 310 320S375 461 407 569"} fill="none" stroke="#65a9a0" strokeWidth="45" />
      <path d={mobile ? "M264 149C206 266 300 370 228 483S299 611 264 738" : "M267 113C207 204 242 261 310 320S375 461 407 569"} fill="none" stroke="#9ccab4" strokeWidth="5" strokeDasharray="19 25" strokeLinecap="round" opacity=".7" />
      <path d={route} fill="none" stroke="#7da071" strokeWidth="24" strokeLinecap="round" />
      <path d={route} fill="none" stroke="#dfd4a0" strokeWidth="18" strokeLinecap="round" />
      <path d={route} className={s.route} fill="none" stroke="#fff0bf" strokeWidth="2.5" strokeDasharray="2 12" strokeLinecap="round" />
      {mobile ? <>
        <Tree x={99} y={380} size={.9} /><Tree x={81} y={452} size={.75} pine /><Tree x={329} y={178} size={.8} pine /><Tree x={371} y={212} size={.55} pine /><Tree x={135} y={222} size={.65} pine /><Tree x={92} y={581} size={.7} /><Tree x={333} y={656} size={.75} /><Tree x={305} y={697} size={.5} />
        <FlowerPatch x={144} y={509} /><FlowerPatch x={342} y={347} /><FlowerPatch x={533} y={536} />
        <path d="M409 570q-13 18 14 39 14 36-6 79 85 17 126-58l23-85Z" fill="#65a9a0" stroke="#d1d79f" strokeWidth="7" />
      </> : <>
        <Tree x={118} y={297} /><Tree x={162} y={252} size={.8} /><Tree x={99} y={372} size={.65} pine /><Tree x={346} y={153} size={.8} pine /><Tree x={375} y={111} size={.65} pine /><Tree x={523} y={420} size={.8} /><Tree x={563} y={456} size={.6} /><Tree x={258} y={483} size={.6} /><Tree x={830} y={267} size={.6} pine /><Tree x={878} y={336} size={.7} />
        <FlowerPatch x={206} y={341} /><FlowerPatch x={451} y={361} /><FlowerPatch x={669} y={180} /><FlowerPatch x={613} y={476} />
        <path d="M737 391q-32 28-8 60 18 17 1 84 92-10 143-106l-6-53Z" fill="#65a9a0" stroke="#d1d79f" strokeWidth="7" />
      </>}
      {locations.map((place, index) => <g key={place.name} transform={`translate(${mobile ? place.mx : place.x} ${(mobile ? place.my : place.y) - 53})`}>
        {index === 0 ? <Garden /> : index === 1 ? <Bridge /> : index === 2 ? <Observatory /> : index === 3 ? <PostOffice /> : index === 4 ? <Bank /> : <Harbor />}
      </g>)}
      <g transform={`translate(${mobile ? 468 : 681} ${mobile ? 518 : 397})`} stroke="#4b6d66" strokeWidth="2" strokeLinejoin="round">
        <ellipse cy="19" rx="28" ry="5" fill="#587b59" opacity=".2" stroke="none" /><path d="M-27-9H5v25h-32z" fill="#dca274" /><path d="M5-3h13l10 12v7H5Z" fill="#8dbbb0" /><path d="M10 1h6l7 8H10Z" fill="#dbe8c7" /><circle cx="-16" cy="17" r="6" fill="#39584f" /><circle cx="17" cy="17" r="6" fill="#39584f" /><path d="M-11-8v24" stroke="#f2cc92" />
      </g>
      <g transform={`translate(${mobile ? 518 : 861} ${mobile ? 320 : 294})`} stroke="#5a7778" strokeWidth="2" strokeLinecap="round">
        <ellipse cy="28" rx="16" ry="4" fill="#547f6e" opacity=".15" stroke="none" /><path d="M-16-5H16v12h-32Z" fill="#eee2b8" /><path d="M-27-7h54m-17 0v12m-20-12v12" /><ellipse cx="-26" cy="-9" rx="11" ry="3" fill="#b7d5c2" /><ellipse cx="26" cy="-9" rx="11" ry="3" fill="#b7d5c2" /><path d="M-5 7v8h10V7" fill="#d4a477" />
      </g>
      <g fill="#f0e3ae" fontFamily="system-ui, sans-serif" fontSize="11" fontWeight="750" letterSpacing="3" opacity=".65">
        <text x={mobile ? 68 : 97} y={mobile ? 178 : 188} transform={mobile ? undefined : "rotate(-12 97 188)"}>THE GROVE</text>
        <text x={mobile ? 370 : 656} y={mobile ? 368 : 91}>LITTLE TOWN</text>
      </g>
    </svg>
  );
}

function Cafe() {
  return (
    <g stroke="#775a4c" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cy="26" rx="91" ry="22" fill="#ad9c73" opacity=".25" stroke="none" />
      <path d="M-61-56H61v76H-61z" fill="#f3ddb0" /><path d="m-70-56 19-31H46l24 31Z" fill="#cc8069" />
      <path d="M-37-74H32m-79 9H44" stroke="#efb08c" />
      <path d="M-62-43H62l9 20H-71Z" fill="#f7e9c5" /><path d="m-52-43-5 20h17l3-20m17 0-2 20h17v-20m17 0 2 20h17l-3-20m17 0 5 20h18l-9-20" fill="#dc8d75" stroke="none" />
      <path d="M-71-23v6q8 10 17 0 8 10 17 0 9 10 18 0 9 10 18 0 9 10 18 0 9 10 18 0 9 10 18 0 9 10 18 0v-6" fill="#eed7a9" />
      <path d="M-43-7h28v23h-28z" fill="#8eb7a1" /><path d="M-29-7v23m-14-11h28" stroke="#e5d8b3" />
      <path d="M12 20v-29h25v29" fill="#75a292" /><circle cx="30" cy="6" r="1.5" fill="#f1dba2" stroke="none" />
      <path d="M-12-75h23v11q-12 16-23 0Zm23 2h7q8 8-2 11h-5" fill="#fff0ce" /><path d="M-5-80q-6-5 0-9m10 9q-6-5 0-9" fill="none" stroke="#f2e0b5" strokeWidth="2" />
      <g transform="translate(-83 16)"><path d="M0-5v24m-15 0 5-14m25 14L10 5" /><ellipse cy="-6" rx="19" ry="8" fill="#eac48a" /><path d="M-7-13h10v7H-7Zm10 2h4v4H3" fill="#fff0cb" strokeWidth="1.5" /></g>
      <FlowerPatch x={68} y={17} /><path d="M57 17h23l-4 15H61Z" fill="#b88164" />
      <path d="M-60 22H60" stroke="#f5e6bc" strokeWidth="5" />
    </g>
  );
}

function Glasshouse() {
  return (
    <g stroke="#568378" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cy="26" rx="80" ry="20" fill="#7e9d76" opacity=".25" stroke="none" />
      <path d="M-65-52 0-105 65-52v74H-65Z" fill="#b1d9bf" /><path d="m-65-52 65-53 65 53H-65Z" fill="#d2e4c7" />
      <path d="M0-105v128m-33-101v101m66-101v101m-98-76H65m-130 29H65m-130 29H65" fill="none" stroke="#75a496" strokeWidth="3" />
      <path d="m-31-57 12-20m27 44 13-21m-75 43 11-17m85 12 12-20" stroke="#e5f0d3" strokeWidth="5" opacity=".8" />
      <g transform="translate(-20 4)"><path d="M0 9v-50" fill="none" stroke="#59865f" strokeWidth="4" /><path d="M0-9c-20 0-28-12-25-24C-9-34 2-23 0-9Zm0-18c1-18 12-25 27-22C29-30 16-24 0-27Z" fill="#8bbb7c" /><path d="M0-48c-13-15-27 0-13 10-19 7-5 24 9 13 7 18 26 4 15-10 21-7 3-26-11-13Z" fill="#e8a7ae" /><circle cy="-37" r="8" fill="#f4d07f" stroke="#be9e69" /></g>
      <path d="M28 22v-34q10-14 20 0v34Z" fill="#8bb5a2" /><path d="M38-15v37m-9-18h18" stroke="#5a8978" /><path d="M-70 23H70" stroke="#e2dfb6" strokeWidth="7" />
      <FlowerPatch x={-77} y={17} /><FlowerPatch x={77} y={19} />
    </g>
  );
}

function Library() {
  return (
    <g stroke="#685e64" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cy="25" rx="86" ry="20" fill="#9f957d" opacity=".2" stroke="none" />
      <path d="M-62-68H62v90H-62Z" fill="#e9d6b0" /><path d="m-74-68 19-34H49l25 34Z" fill="#9a8aa9" /><path d="M-50-91H35m-93 11H49" stroke="#c0aec9" />
      <path d="M-43-51h27v27h-27Zm59 0h27v27H16Z" fill="#7c9593" /><path d="M-38-31v-14m6 14v-17m7 17v-12m46 12v-14m6 14v-17m7 17v-12" stroke="#e7c28b" strokeWidth="4" />
      <path d="M-20 21V-3a20 20 0 0 1 40 0v24Z" fill="#8ea795" /><path d="M0-21v42" stroke="#6c8d80" /><path d="M-6 5h12" stroke="#e9d4a0" />
      <path d="M-20-75v-18q10-4 20 3 10-7 20-3v18q-10-4-20 3-10-7-20-3Z" fill="#f9ebbd" /><path d="M0-90v18m-13-15 7 2m-7 5 7 2m12-7 7-2m-7 9 7-2" stroke="#b0a17a" strokeWidth="1.5" />
      <path d="M-77 20v-47m154 47v-47m-154 0h10m67 4" fill="none" stroke="#666d61" strokeWidth="3" />
      <path d="m-84-24 7-8 7 8v15h-14Zm154 0 7-8 7 8v15H70Z" fill="#f7d587" /><path d="M-77-24v15m154-15v15" stroke="#cca975" strokeWidth="1.5" />
      <path d="M-65 23H65" stroke="#f3e3bc" strokeWidth="6" />
      <g transform="translate(62 19)"><path d="m-6-7 24 3-2 7-24-3Z" fill="#a7bfa1" /><path d="m-9-14 25 2-1 7-25-2Z" fill="#d79a83" /><path d="m-5-20 23 2-1 5-23-2Z" fill="#e8d5a8" /></g>
    </g>
  );
}

function FestivalLandscape({ mobile = false }: { mobile?: boolean }) {
  const width = mobile ? 640 : 960;
  const height = mobile ? 800 : 640;
  const island = mobile ? "M66 333C18 213 100 111 218 138 295 61 448 86 495 177 588 187 611 298 567 381 620 485 587 661 503 730 415 779 307 720 240 737 100 739 43 658 63 555 22 465 34 403 66 333Z" : "M73 294C30 188 127 108 262 120 361 35 480 58 546 112 669 59 840 95 878 220 932 320 881 465 792 509 674 584 553 549 465 575 321 618 121 566 86 462 53 411 50 340 73 294Z";
  const route = mobile ? "M174 579C130 453 263 434 425 288C526 353 545 514 430 650" : "M265 445C292 348 355 277 510 226C618 263 689 353 772 420";
  const lanterns = mobile ? [[144, 286], [278, 270], [417, 284], [520, 334]] : [[320, 182], [458, 145], [599, 164], [746, 207]];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={mobile ? s.mobileLandscape : s.landscape} aria-hidden="true" focusable="false">
      <ellipse cx={width / 2} cy={height - 40} rx={width * .35} ry="20" fill="#132c3b" opacity=".3" />
      <g fill="#d9d7bc" opacity=".3"><circle cx="60" cy="224" r="2" /><circle cx={width - 42} cy={height - 94} r="2" /><path d={`M${width - 80} 118v10m-5-5h10M60 ${height - 139}v8m-4-4h8`} stroke="#e6dfba" strokeWidth="1.5" /></g>
      <g transform="translate(0 20)"><path d={island} fill="#6c8062" stroke="#334e4c" strokeWidth="4" /></g>
      <path d={island} fill="#b7c48d" stroke="#d8d9a6" strokeWidth="5" />
      <path d={mobile ? "M105 360Q245 287 464 307L548 530Q488 660 277 645 138 577 105 360Z" : "M201 279Q472 146 738 262L828 431Q638 549 381 493 272 440 201 279Z"} fill="#d6c8a0" stroke="#b6b68c" strokeWidth="3" />
      <g stroke="#bcb591" strokeWidth="1.5" opacity=".5">
        <path d={mobile ? "M180 381h98m36-24h127m-234 69h87m96 63h105m-256 67h112m-47 59h143" : "M284 318h109m95-38h132m-272 88h120m63 55h121m-226 37h105m106-119h97"} />
      </g>
      <path d={mobile ? "M105 220C137 316 51 429 118 549S239 672 240 738" : "M166 160C211 253 109 338 185 438S327 532 355 593"} fill="none" stroke="#dcdbb0" strokeWidth="68" />
      <path d={mobile ? "M105 220C137 316 51 429 118 549S239 672 240 738" : "M166 160C211 253 109 338 185 438S327 532 355 593"} fill="none" stroke="#6da5ab" strokeWidth="53" />
      <path d={mobile ? "M105 220C137 316 51 429 118 549S239 672 240 738" : "M166 160C211 253 109 338 185 438S327 532 355 593"} fill="none" stroke="#b9d8c6" strokeWidth="4" strokeDasharray="21 31" strokeLinecap="round" opacity=".7" />
      <path d={route} fill="none" stroke="#bcad84" strokeWidth="25" strokeLinecap="round" /><path d={route} fill="none" stroke="#eee0b5" strokeWidth="19" strokeLinecap="round" /><path d={route} className={s.route} fill="none" stroke="#fff4ca" strokeWidth="2.5" strokeDasharray="2 12" strokeLinecap="round" />
      <g transform={`translate(${mobile ? 129 : 181} ${mobile ? 515 : 410}) scale(.8)`}><Bridge /></g>
      <g transform={`translate(${mobile ? 331 : 520} ${mobile ? 496 : 414})`} stroke="#678789" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cy="20" rx="59" ry="26" fill="#ab9b7c" opacity=".2" stroke="none" /><ellipse cy="10" rx="57" ry="25" fill="#b5c7ad" /><ellipse cy="3" rx="57" ry="25" fill="#e8dcb4" /><ellipse cy="1" rx="47" ry="18" fill="#8fc0b9" />
        <path d="M-8-8v-27H8v27" fill="#c8d6bb" /><ellipse cy="-35" rx="23" ry="9" fill="#e8dfbb" /><path d="M0-42v-16m-9 12q-18 7-18 22m36-22q18 7 18 22" fill="none" stroke="#b3ddd0" strokeWidth="3" /><path d="M-35 3q6 3 12 0m39 4q6 3 12 0" fill="none" stroke="#d5ecce" strokeWidth="2" />
      </g>
      <path d={mobile ? "M143 269Q287 236 420 265T534 320" : "M301 169Q449 117 605 151T776 198"} fill="none" stroke="#8a8573" strokeWidth="2" />
      {lanterns.map(([x, y], index) => <g key={index} transform={`translate(${x} ${y})`} stroke="#a38c72" strokeWidth="1.8"><path d="M0-14V0" /><path d="m-8 0 8-5 8 5-2 15H-6Z" fill={index % 2 ? "#e4b19c" : "#f1d592"} /><path d="M-5 19H5" strokeLinecap="round" /></g>)}
      {mobile ? <><Tree x={341} y={188} size={.7} /><Tree x={545} y={436} size={.7} /><Tree x={294} y={692} size={.7} /><Tree x={96} y={644} size={.6} /><FlowerPatch x={216} y={389} /><FlowerPatch x={521} y={570} /><FlowerPatch x={383} y={716} /></> : <><Tree x={336} y={197} size={.65} /><Tree x={833} y={278} size={.8} /><Tree x={658} y={486} size={.7} /><Tree x={393} y={518} size={.6} /><Tree x={117} y={351} size={.65} /><FlowerPatch x={623} y={306} /><FlowerPatch x={404} y={418} /><FlowerPatch x={743} y={494} /></>}
      {quarterLocations.map((place, index) => <g key={place.name} transform={`translate(${mobile ? place.mx : place.x} ${(mobile ? place.my : place.y) - 52})`}>{index === 0 ? <Cafe /> : index === 1 ? <Glasshouse /> : <Library />}</g>)}
      <g transform={`translate(${mobile ? 491 : 679} ${mobile ? 419 : 304})`} stroke="#886d56" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M-21 0h42v24h-42Z" fill="#dca077" /><path d="M-27 0v-23h54V0" fill="none" /><path d="m-32-23 14-17h36l14 17Z" fill="#ddb276" /><path d="m-16-40-5 17m21-17v17m16-17 5 17" stroke="#fff0b5" strokeWidth="7" /><path d="M-8 8h16v11H-8Z" fill="#f6e8c2" /><path d="m-15-6 4-5 5 5m6 0 4-5 5 5m3 0 4-5 5 5" fill="#a7c78c" />
      </g>
      <g transform={`translate(${mobile ? 208 : 655} ${mobile ? 218 : 204})`} stroke="#76916e" strokeWidth="2" strokeLinecap="round"><path d="M-25 0H25m-25 7H25m-18-7v19m36-19v19" /><path d="M-25-5H25" stroke="#e6d5a5" strokeWidth="7" /></g>
      <g fill="#f0e1ad" opacity=".75" fontFamily="system-ui, sans-serif" fontSize="10" fontWeight="750" letterSpacing="3"><text x={mobile ? 310 : 572} y={mobile ? 173 : 108}>FESTIVAL SQUARE</text></g>
    </svg>
  );
}

export function AdventureMap({ missions, completed, onSelect, onSound, motionOff = false, initialMissionIndex }: AdventureMapProps) {
  const [chosenIndex, setChosenIndex] = useState<number | null>(initialMissionIndex !== undefined && initialMissionIndex >= 0 && initialMissionIndex < missions.length ? initialMissionIndex : null);
  const [chosenWorld, setChosenWorld] = useState<0 | 1 | null>(null);
  const nextIndex = missions.findIndex(mission => !completed.includes(mission.id));
  const worlds = [
    { number: "01", name: "Grove & Town", subtitle: "Pick a place. Build something that works.", entries: missions.map((mission, index) => ({ mission, index })).filter(({ mission }) => mission.area !== "quarter") },
    { number: "02", name: "Festival Quarter", subtitle: "A fresh chapter across the river.", entries: missions.map((mission, index) => ({ mission, index })).filter(({ mission }) => mission.area === "quarter") },
  ];
  const suggestedIndex = chosenIndex ?? (nextIndex < 0 ? missions.length - 1 : nextIndex);
  const worldIndex = chosenWorld ?? (missions[suggestedIndex]?.area === "quarter" ? 1 : 0);
  const world = worlds[worldIndex];
  const defaultEntry = world.entries.find(({ mission }) => !completed.includes(mission.id)) ?? world.entries[0];
  const focusIndex = chosenIndex !== null && world.entries.some(({ index }) => index === chosenIndex) ? chosenIndex : defaultEntry?.index ?? 0;
  const mission = missions[focusIndex];
  if (!mission) return null;
  const finished = completed.includes(mission.id);
  const unlocked = finished || focusIndex === 0 || missions.slice(0, focusIndex).every(item => completed.includes(item.id));
  const worldLocations = worldIndex === 1 ? quarterLocations : locations;
  const localFocusIndex = Math.max(0, world.entries.findIndex(({ index }) => index === focusIndex));
  const location = worldLocations[Math.min(localFocusIndex, worldLocations.length - 1)];
  const completedCount = world.entries.filter(({ mission }) => completed.includes(mission.id)).length;
  return (
    <section className={s.root} data-motion-off={motionOff || undefined} aria-label="Object Grove adventure map">
      <div className={s.world} data-world={worldIndex + 1}>
        <div className={s.mapHeading}>
          <span className={s.worldNumber}>{`WORLD ${world.number}`}</span>
          <h2>{world.name}</h2>
          <p>{world.subtitle}</p>
        </div>
        <nav className={s.worldSwitcher} aria-label="Choose a game world">
          {worlds.map((candidate, index) => {
            if (!candidate.entries.length) return null;
            const cleared = candidate.entries.filter(({ mission: entry }) => completed.includes(entry.id)).length;
            return <button key={candidate.number} className={s.worldButton} aria-pressed={worldIndex === index} onClick={() => { setChosenWorld(index as 0 | 1); setChosenIndex(null); onSound?.(); }} aria-label={`World ${candidate.number}: ${candidate.name}. ${cleared} of ${candidate.entries.length} missions complete.`}><span className={s.worldButtonNumber}>{candidate.number}</span><span className={s.worldButtonName}>{candidate.name}<small>{cleared}/{candidate.entries.length} explored</small></span>{cleared === candidate.entries.length ? <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 8 3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}</button>;
          })}
        </nav>
        <div className={s.mapCanvas} key={world.number}>
          {worldIndex === 1 ? <><FestivalLandscape /><FestivalLandscape mobile /></> : <><MapLandscape /><MapLandscape mobile /></>}
          {world.entries.slice(0, worldLocations.length).map(({ mission: item, index }, localIndex) => {
            const place = worldLocations[localIndex];
            const done = completed.includes(item.id);
            const open = done || index === 0 || missions.slice(0, index).every(previous => completed.includes(previous.id));
            const next = index === nextIndex;
            const selected = index === focusIndex;
            const placement = { "--x": `${place.x / 960 * 100}%`, "--y": `${place.y / 640 * 100}%`, "--mx": `${place.mx / 640 * 100}%`, "--my": `${place.my / 800 * 100}%` } as CSSProperties;
            return (
              <div key={item.id} className={s.stop} style={placement} data-selected={selected || undefined} data-locked={!open || undefined} data-completed={done || undefined}>
                {next ? <span className={s.traveler} aria-hidden="true"><RobotPortrait color="gold" size={49} /><span>Next stop</span></span> : null}
                <button className={s.node} aria-label={`${place.name}. Mission ${item.number}: ${item.title}. ${done ? "Completed. Play again." : open ? "Ready to play." : `Locked. Complete mission ${missions[index - 1]?.number} first.`} Preview mission.`} aria-pressed={selected} aria-describedby={selected ? "map-mission-description" : undefined} onClick={() => { setChosenIndex(index); onSound?.(); }}>
                  {done ? <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 10 3 3 7-7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg> : open ? <span>{item.number.toString().padStart(2, "0")}</span> : <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M6 9V6a4 4 0 0 1 8 0v3M5 9h10v8H5V9Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /><circle cx="10" cy="13" r="1" fill="currentColor" /></svg>}
                </button>
                <span className={s.placeName} aria-hidden="true">{place.name}</span>
                {done ? <span className={s.completeFlag} aria-hidden="true">Cleared</span> : null}
              </div>
            );
          })}
        </div>
        <div className={s.mapFooter}><span><i className={s.readyDot} /> Next adventure</span><span><i className={s.doneDot} /> Completed</span><span className={s.explored}>{completedCount}/{world.entries.length} explored</span></div>
      </div>
      <aside className={s.detail} aria-label="Selected mission">
        <div className={s.detailTop}><span>{mission.area === "grove" ? "The Grove" : mission.area === "quarter" ? "Festival Quarter" : "Little Town"}</span><span>{mission.number.toString().padStart(2, "0")} / {missions.length.toString().padStart(2, "0")}</span></div>
        <div className={s.postcard} data-area={mission.area}>
          <div className={s.postcardStars} aria-hidden="true"><i /><i /><i /></div>
          <div className={s.missionEmblem}><MissionIcon icon={mission.icon} /></div>
          <span>{location.name}</span>
        </div>
        <div className={s.missionCopy} key={mission.id}>
          <p className={s.missionStatus}>{finished ? "ADVENTURE COMPLETE" : unlocked ? "READY TO EXPLORE" : "A LITTLE FURTHER AHEAD"}</p>
          <h2>{mission.title}</h2>
          <p className={s.description} id="map-mission-description">{mission.description}</p>
          <div className={s.concept}><span>You’ll practice</span><strong>{mission.concept}</strong></div>
          <div className={s.reward}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg><span>{location.reward}</span></div>
        </div>
        <div className={s.detailActions}>
          <button className={s.play} disabled={!unlocked} onClick={() => { onSound?.(); onSelect(focusIndex); }}><span>{!unlocked ? "Finish the previous adventures" : finished ? "Play again" : "Play mission"}</span><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d={unlocked ? "m8 5 5 5-5 5" : "M6 9V6a4 4 0 0 1 8 0v3M5 9h10v8H5V9Z"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
          <p>{!unlocked ? `Complete mission ${missions[focusIndex - 1]?.number} to open this place.` : finished ? "Your progress is saved. Revisit any cleared stop." : "No rush. Experiment, replay, and make it your own."}</p>
        </div>
      </aside>
    </section>
  );
}
