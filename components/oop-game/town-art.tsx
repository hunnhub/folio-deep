import { useId } from "react";
import s from "./town-mission.module.css";

export function ParcelArt({ built, delivered, constructing = false, sending = false }: { built: number; delivered: number; constructing?: boolean; sending?: boolean }) {
  const id = useId();
  return <svg viewBox="0 0 700 390" role="img" aria-labelledby={id}>
    <title id={id}>{`A sunny village parcel workshop. ${built} parcels on the counter; ${delivered} deliveries completed.`}</title>
    <rect width="700" height="390" fill="#cce7dc" />
    <circle cx="586" cy="62" r="31" fill="#f7d783" />
    <path d="M0 173Q100 79 209 174T425 166T700 153V390H0Z" fill="#b0c8a6" />
    <path d="M0 215Q132 147 254 211T477 203T700 186V390H0Z" fill="#92b896" />
    <path d="M0 324H700V390H0Z" fill="#e7d6ac" />
    <path d="M30 351H670" stroke="#c2ae83" strokeWidth="3" strokeDasharray="13 13" />
    <g stroke="#294b48" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path d="M98 142h390v190H98Z" fill="#f5ecd6" />
      <path d="M84 135h418l-25-46H110Z" fill="#d38b70" />
      <rect x="205" y="57" width="172" height="58" rx="11" fill="#f9e9c9" />
      <path d="m263 87 17-12h24l17 12-29 18-29-18Z" fill="#f0b068" />
      <path d="M263 87v17l29 16 29-16V87m-29 18v15m-12-45 28 20" fill="#f0b068" />
      <path d="M93 143h400v29c-12 17-28 17-40 0-12 17-28 17-40 0-12 17-28 17-40 0-12 17-28 17-40 0-12 17-28 17-40 0-12 17-28 17-40 0-12 17-28 17-40 0-12 17-28 17-40 0-12 17-28 17-40 0-12 17-28 17-40 0v-29Z" fill="#e6a184" />
      <path d="M133 143h40v29c-12 17-28 17-40 0Zm80 0h40v29c-12 17-28 17-40 0Zm80 0h40v29c-12 17-28 17-40 0Zm80 0h40v29c-12 17-28 17-40 0Zm80 0h40v29c-12 17-28 17-40 0Z" fill="#fff1d3" />
      <rect x="124" y="197" width="334" height="95" rx="8" fill="#456b64" />
      <path d="M146 249h290M291 198v93" stroke="#78998a" />
      <rect x="113" y="281" width="359" height="22" rx="7" fill="#b3c993" />
      <rect x="107" y="300" width="372" height="32" rx="9" fill="#8aaf8f" />
      <path d="M130 316h326" stroke="#d7dfb6" strokeDasharray="15 11" />
      <g transform="translate(194 261)">
        <path d="M-26 20v-43c0-21 53-21 53 0v43" fill="#e8a781" />
        <circle cy="-35" r="23" fill="#f3c7a0" />
        <path d="M-23-39c-1-36 52-29 46 3-13-3-22-11-28-17-4 9-11 13-18 14Z" fill="#35594c" />
        <path d="M-8-34v3m16-3v3m-11 8q4 4 8 0" fill="none" />
        <path d="M-18 8h37" stroke="#fff0d0" />
      </g>
      <g transform="translate(375 260)">
        <rect x="-29" y="-17" width="58" height="36" rx="5" fill="#e0c17e" />
        <path d="M0-16v35m-27-18h54" stroke="#a88450" />
        <rect x="9" y="-9" width="14" height="10" rx="2" fill="#fff1cf" strokeWidth="2" />
      </g>
      <g transform="translate(554 290)">
        <rect x="-23" y="-77" width="57" height="64" rx="9" fill="#aeb6cf" />
        <path d="M-23-51h57M5-13v45m-16 0h33" />
        <path d="M-11-67h32v10h-32Z" fill="#294b48" stroke="none" />
        <path d="m-11-38 13 10 19-14" fill="none" stroke="#f5eed5" />
      </g>
      <g transform="translate(605 322)">
        <path d="M-22 0h44l-7 33h-30Z" fill="#c8856d" />
        <path d="M0 0v-37m0 12c-18 0-25-9-23-23 17 0 25 9 23 23Zm0-8c0-18 9-28 25-27 0 18-10 27-25 27Z" fill="#679b74" />
      </g>
      {Array.from({ length: Math.min(built, 4) }, (_, index) => <g key={index} className={constructing && index === Math.min(built, 4) - 1 ? s.newParcel : undefined}><g transform={`translate(${124 + index * 75} 316)`}>
        <rect x="0" y="-20" width="42" height="30" rx="3" fill={index % 2 ? "#ceb3ce" : "#edc27a"} />
        <path d="M21-19v28" stroke="#fff1cc" strokeWidth="6" />
      </g></g>)}
      {sending ? <g className={s.sentParcel}><rect x="399" y="241" width="46" height="34" rx="4" fill="#e8c180" /><path d="M422 242v32" stroke="#fff0ca" strokeWidth="7" /><path d="M394 253h-24m21 13h-15" stroke="#fff0ca" strokeWidth="3" /></g> : null}
    </g>
    <g fill="#3c6256"><path d="m46 300 10-26 10 26h-7v22h-7v-22Z" /><path d="m651 267 10-26 10 26h-7v22h-7v-22Z" /></g>
    {delivered > 0 ? <g fill="#fff1c9" stroke="#5a816b" strokeWidth="2"><circle cx="629" cy="105" r="22" /><path d="m619 105 7 7 13-15" fill="none" strokeWidth="4" /></g> : null}
  </svg>;
}

export function BankArt({ balance, purchased, coinChange = false, ticketNew = false }: { balance: number; purchased: boolean; coinChange?: boolean; ticketNew?: boolean }) {
  const id = useId();
  return <svg viewBox="0 0 700 390" role="img" aria-labelledby={id}>
    <title id={id}>{`Pocket Bank beside a little railway station. Wallet balance ${balance} ${balance === 1 ? "coin" : "coins"}. ${purchased ? "Your train ticket is ready." : "A train ticket waits at the station."}`}</title>
    <rect width="700" height="390" fill="#e6dfeb" />
    <circle cx="103" cy="72" r="31" fill="#f4d99a" />
    <path d="M0 252Q100 172 220 234T452 222T700 228V390H0Z" fill="#b9c9b1" />
    <rect y="318" width="700" height="72" fill="#d9d7bc" />
    <g stroke="#354d52" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path d="M386 128h217v190H386Z" fill="#e7a68d" />
      <path d="m369 131 124-76 127 76Z" fill="#758e8d" />
      <rect x="445" y="140" width="100" height="25" rx="4" fill="#fff1d8" />
      <path d="M461 151h66m-66 5h66" stroke="#9eae98" strokeWidth="2" />
      <rect x="410" y="189" width="74" height="73" rx="6" fill="#446969" />
      <rect x="507" y="189" width="72" height="129" rx="7" fill="#fff1d3" />
      <rect x="517" y="201" width="52" height="51" rx="4" fill="#9cbeb3" />
      <path d="M519 277h46m-46 9h46" stroke="#809f94" />
      <circle cx="559" cy="269" r="3" fill="#c48563" stroke="none" />
      <circle cx="494" cy="110" r="20" fill="#fff2d9" />
      <path d="M494 97v13l9 5" fill="none" />
      <path d="M411 233h72" stroke="#fff1d8" />
      <g transform="translate(146 201)">
        <rect x="-79" y="-42" width="217" height="145" rx="24" fill="#679b89" />
        <path d="M-61-29h178M-61 88h178" stroke="#aed2ac" strokeDasharray="4 7" strokeWidth="2" />
        <path d="M108-6h45v65h-45c-18 0-18-65 0-65Z" fill="#c4d9ad" />
        <circle cx="125" cy="26" r="8" fill="#789e81" />
        <rect x="-39" y="-7" width="94" height="66" rx="8" fill="#f3e5ba" />
        <text x="8" y="38" textAnchor="middle" fontSize="38" fontFamily="sans-serif" fill="#52785d" stroke="none" fontWeight="700">{balance}</text>
      </g>
      <g transform="translate(148 142)">
        <ellipse cx="0" cy="0" rx="30" ry="11" fill="#d8b765" />
        <path d="M-30-14v14c0 15 60 15 60 0v-14" fill="#e1bc64" />
        <ellipse cy="-14" rx="30" ry="11" fill="#f8d884" />
        <path d="M-30-29v14c0 15 60 15 60 0v-14" fill="#e1bc64" />
        <ellipse cy="-29" rx="30" ry="11" fill="#f8d884" />
        <path d="M-30-44v14c0 15 60 15 60 0v-14" fill="#e1bc64" />
        <ellipse cy="-44" rx="30" ry="11" fill="#f8d884" />
        <path d="M-10-44h20m-10-6v12" stroke="#b18d45" />
      </g>
      <g className={coinChange ? s.coinDrop : undefined}><g transform="translate(252 109) rotate(12)">
        <rect x="-24" y="-32" width="48" height="64" rx="9" fill="#e8c66e" />
        <rect x="-15" y="-23" width="30" height="46" rx="5" fill="#f5db8e" />
        <path d="M-6-10 4-15v29M-4 14h17" stroke="#b59443" fill="none" />
      </g></g>
      <path d="M35 352h630m-630 13h630" stroke="#8d9f91" strokeWidth="5" />
      <path d="M57 345v29m42-29v29m42-29v29m42-29v29m42-29v29m42-29v29m42-29v29m42-29v29m42-29v29m42-29v29m42-29v29m42-29v29m42-29v29m42-29v29m42-29v29" stroke="#a6ac93" strokeWidth="3" />
      <g transform="translate(640 306)"><circle cy="-57" r="17" fill="#dfb08e" /><path d="M-19-63q2-25 24-15l13 19-37-4Z" fill="#8c745f" /><path d="M-20 0v-35q18-15 39 0V0" fill="#8ca8b2" /><path d="M-10 0v22m20-22v22" stroke="#475e65" strokeWidth="9" /><path d="M-6-56v2m15-2v2m-11 8h7" fill="none" strokeWidth="2" /></g>
      {purchased ? <g className={ticketNew ? s.ticketPop : undefined}><g transform="translate(331 279) rotate(-9)"><path d="M-62-29H62v16c-13 0-13 24 0 24v17H-62V11c13 0 13-24 0-24v-16Z" fill="#f4d889" /><path d="M24-21v42" stroke="#9c905f" strokeDasharray="3 4" /><path d="M-41-8h44m-44 11h30m-30 11h36" stroke="#7a8b6b" strokeWidth="3" /></g></g> : null}
    </g>
  </svg>;
}

export function VehicleArt({ vehicle, className }: { vehicle: "truck" | "boat" | "drone"; className?: string }) {
  return <svg width="130" height="80" viewBox="0 0 130 80" aria-hidden="true" className={className}>
    <g stroke="#294b50" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      {vehicle === "truck" ? <><rect x="14" y="17" width="62" height="40" rx="6" fill="#e8b260" /><path d="M76 31h24l16 18v12H76Z" fill="#d77f6a" /><path d="M82 37h15l10 12H82Z" fill="#cbe3d6" /><path d="M12 59h106" /><circle cx="35" cy="62" r="11" fill="#526973" /><circle cx="96" cy="62" r="11" fill="#526973" /><circle cx="35" cy="62" r="4" fill="#e3e2c6" /><circle cx="96" cy="62" r="4" fill="#e3e2c6" /><path d="M45 18v36" stroke="#fce5b1" strokeWidth="7" /></> : vehicle === "boat" ? <><path d="M8 45h114l-19 24H30Z" fill="#87afa3" /><rect x="43" y="24" width="46" height="21" rx="3" fill="#f0c579" /><path d="M62 24V8h28v16Z" fill="#c4dcd4" /><path d="M65 33h8m5 0h8" stroke="#fff0d0" /><path d="M8 73q14-8 28 0t28 0t28 0t28 0" fill="none" stroke="#80c5c3" /></> : <><path d="M47 41 21 19m62 22 26-22M47 41 21 59m62-18 26 18" stroke="#7c8a9b" strokeWidth="7" /><ellipse cx="21" cy="17" rx="18" ry="5" fill="#c8c6df" /><ellipse cx="109" cy="17" rx="18" ry="5" fill="#c8c6df" /><ellipse cx="21" cy="61" rx="18" ry="5" fill="#c8c6df" /><ellipse cx="109" cy="61" rx="18" ry="5" fill="#c8c6df" /><rect x="42" y="27" width="46" height="27" rx="10" fill="#c3add4" /><path d="M51 54v14h28V54" fill="#f2ce85" /><circle cx="65" cy="41" r="6" fill="#ebead4" /></>}
    </g>
  </svg>;
}

export function HarborArt({ delivered, activeVehicle, deliveredVehicles = [] }: { delivered: number; activeVehicle?: "truck" | "boat" | "drone"; deliveredVehicles?: ("truck" | "boat" | "drone")[] }) {
  const id = useId();
  return <svg viewBox="0 0 700 390" role="img" aria-labelledby={id}>
    <title id={id}>{`The harbor delivery network: a truck takes the road, a boat crosses the water, and a drone reaches the rooftop. ${delivered} orders delivered.`}</title>
    <rect width="700" height="390" fill="#cee4e1" />
    <circle cx="594" cy="58" r="29" fill="#f3d894" />
    <path d="M0 184Q100 88 223 183T469 163T700 168V390H0Z" fill="#9fbd9d" />
    <path d="M0 238Q175 247 287 211T700 223V390H0Z" fill="#7db9bd" />
    <path d="M0 196h260v98H0Z" fill="#e2d2ad" />
    <path d="M0 265h247l39 39H0Z" fill="#ddc299" />
    <path d="M0 239h206l35 31" stroke="#b2a88c" strokeWidth="30" fill="none" />
    <path d="M0 239h206l35 31" stroke="#f5efd3" strokeWidth="3" strokeDasharray="13 11" fill="none" />
    <g stroke="#365855" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path d="M49 196V122h115v74" fill="#e8b873" /><path d="m35 123 73-45 70 45Z" fill="#8eaf97" />
      <path d="M88 196v-45h39v45" fill="#6c8f7d" /><path d="M57 141h21v25H57Zm86 0h13v25h-13Z" fill="#f2ecd4" />
      <path d="M419 204q42-40 90-12t105 7l17 48q-89 20-184-1Z" fill="#b4ca91" />
      <path d="M476 209v-61h83v61" fill="#e7a68d" /><path d="m464 148 54-32 54 32Z" fill="#749d8d" /><rect x="489" y="165" width="20" height="21" fill="#f5eac8" /><path d="M531 208v-35h16v35" fill="#63857d" />
      <path d="M430 231h-53v17h78m-62 0v25m45-25v25" fill="#d3ba8c" />
      <path d="M263 164V83h102v81" fill="#b3b7ca" /><path d="M251 84h126V72H251Z" fill="#e4d4aa" /><path d="M279 101h20v22h-20Zm47 0h20v22h-20Zm-47 38h20v18h-20Zm47 0h20v18h-20Z" fill="#f2edce" />
      <path d="M314 73V47m-15 0h30" /><path d="m291 49 23-10 24 10" fill="#b8d3ad" />
      <path d="M281 57h17m33 0h16" stroke="#f8f0cf" />
      <path d="M21 315q14-8 28 0t28 0m300 10q14-8 28 0t28 0m130-43q14-8 28 0t28 0m-94 66q14-8 28 0t28 0m-387 12q14-8 28 0t28 0" fill="none" stroke="#c6e0d6" strokeWidth="3" />
      <path d="M265 235q71-4 92-80m39 130q31-62 78-66" fill="none" stroke="#edf0ca" strokeDasharray="5 7" />
      <path d="M206 154q12-60 58-82" fill="none" stroke="#faf1cf" strokeDasharray="5 7" />
    </g>
    <g className={`${deliveredVehicles.includes("truck") ? s.truckParked : ""} ${activeVehicle === "truck" ? s.truckJourney : ""}`}><g transform="translate(110 197) scale(.9)"><VehicleArt vehicle="truck" /></g></g>
    <g className={`${deliveredVehicles.includes("boat") ? s.boatParked : ""} ${activeVehicle === "boat" ? s.boatJourney : ""}`}><g transform="translate(310 260) scale(.95)"><VehicleArt vehicle="boat" /></g></g>
    <g className={`${deliveredVehicles.includes("drone") ? s.droneParked : ""} ${activeVehicle === "drone" ? s.droneJourney : ""}`}><g transform="translate(182 27) scale(.65)"><VehicleArt vehicle="drone" /></g></g>
    <g fill="#fff2d1"><path d="m627 140 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2Z" /><path d="m49 48 3 7 8 1-5 6 1 8-7-4-7 4 1-8-5-6 8-1Z" /></g>
  </svg>;
}
