import Link from "next/link";
import styles from "./play-game-card.module.css";

/** A server-rendered invitation: game code loads only after opening Play Game. */
export function PlayGameCard() {
  return (
    <section className={styles.card} aria-labelledby="oop-playground-title">
      <div className={styles.copy}>
        <p className={styles.eyebrow}>
          <span className={styles.dot} /> The OOP playground
        </p>
        <h2 id="oop-playground-title" className={styles.title}>
          Small robots.
          <br />
          Big object ideas.
        </h2>
        <p className={styles.description}>
          Explore Object Grove, from a floating garden to a bustling little town.
          Six playable missions turn objects, constructors, encapsulation, and polymorphism into things you can do.
        </p>
        <div className={styles.actions}>
          <Link
            href="/learn/oop-java/play"
            prefetch={false}
            className={styles.play}
          >
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="m5 3 8 5-8 5V3Z" fill="currentColor" />
            </svg>
            Play Game
          </Link>
          <span className={styles.note}>6 missions · Explore the adventure map</span>
        </div>
      </div>
      <div className={styles.art} aria-hidden="true">
        <span className={styles.worldLabel}>Object Grove</span>
        <svg viewBox="0 0 360 310" fill="none" className={styles.illustration}>
          <circle cx="181" cy="145" r="111" stroke="#344b50" strokeDasharray="3 8" />
          <circle cx="181" cy="145" r="84" fill="#203b3d" />
          <path d="M31 236c47-21 92-24 152-15 58 9 109 7 154-8v97H31v-74Z" fill="#274b43" />
          <path d="M0 264c63-33 122-29 189-13 62 14 122 7 171-12v71H0v-46Z" fill="#3a6653" />
          <ellipse cx="168" cy="257" rx="72" ry="14" fill="#17342f" fillOpacity=".45" />
          <g stroke="#142d31" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M145 225v23h-23" stroke="#9cdac1" strokeWidth="12" />
            <path d="M185 225v23h23" stroke="#9cdac1" strokeWidth="12" />
            <path d="m132 182-25 17-15-12" stroke="#83cdb4" strokeWidth="11" />
            <path d="m198 182 24 11 11-20" stroke="#83cdb4" strokeWidth="11" />
            <rect x="130" y="164" width="70" height="65" rx="17" fill="#a4dec5" />
            <rect x="143" y="181" width="44" height="29" rx="8" fill="#e8efce" strokeWidth="3" />
            <path d="M151 197h9m-4-5v10" stroke="#467766" strokeWidth="3" />
            <circle cx="177" cy="195" r="3" fill="#ee9465" stroke="none" />
            <path d="M164 110V93" stroke="#a4dec5" strokeWidth="5" />
            <circle cx="164" cy="88" r="8" fill="#efac69" strokeWidth="3" />
            <rect x="111" y="109" width="108" height="61" rx="21" fill="#bce9cd" />
            <rect x="122" y="120" width="85" height="35" rx="12" fill="#203b3d" stroke="none" />
            <path d="M138 134v8m54-8v8" stroke="#fcdf8c" strokeWidth="5" />
            <path d="M158 142c4 4 10 4 14 0" stroke="#a4dec5" strokeWidth="3" />
          </g>
          <g stroke="#183630" strokeWidth="3" strokeLinejoin="round">
            <path d="m255 234-7-34h41l-7 34c-7 5-20 5-27 0Z" fill="#e89c67" />
            <path d="M269 199v-31" stroke="#a4dec5" strokeWidth="4" strokeLinecap="round" />
            <path d="M268 185c-18 0-25-10-25-22 16-1 25 7 25 22Z" fill="#91c58d" />
            <path d="M269 175c0-17 9-26 23-25 0 15-8 25-23 25Z" fill="#c4dc89" />
            <rect x="244" y="195" width="49" height="9" rx="4" fill="#f3b279" />
          </g>
          <g stroke="#d7d8a8" strokeWidth="2" strokeLinecap="round">
            <path d="M72 103h10m-5-5v10m210-9h10m-5-5v10" />
            <path d="M72 216v-13m-6 9 6-5 6 5m224 59v-13m-6 9 6-5 6 5" stroke="#9db482" />
          </g>
          <circle cx="270" cy="68" r="12" fill="#efac69" />
          <circle cx="58" cy="158" r="3" fill="#9cdac1" />
          <circle cx="307" cy="137" r="3" fill="#9cdac1" />
        </svg>
        <div className={styles.artCaption}>
          <span className={styles.codeLabel}>new Gardener()</span>
          <span>One class. A world of possibilities.</span>
        </div>
      </div>
    </section>
  );
}
