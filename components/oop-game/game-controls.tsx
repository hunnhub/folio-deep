"use client";

import { useRef, useSyncExternalStore, type RefObject } from "react";
import s from "./oop-game.module.css";

function subscribeFullscreen(callback: () => void) {
  document.addEventListener("fullscreenchange", callback);
  return () => document.removeEventListener("fullscreenchange", callback);
}

export function GameControls({ gameRef, soundOn, musicOn, motionOff, onSound, onMusic, onMotion }: {
  gameRef: RefObject<HTMLDivElement | null>;
  soundOn: boolean;
  musicOn: boolean;
  motionOff: boolean;
  onSound: () => void;
  onMusic: () => void;
  onMotion: () => void;
}) {
  const fullscreen = useSyncExternalStore(subscribeFullscreen, () => Boolean(document.fullscreenElement), () => false);
  const notice = useRef<HTMLSpanElement>(null);
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (gameRef.current?.requestFullscreen) await gameRef.current.requestFullscreen();
      else if (notice.current) notice.current.textContent = "This browser does not support fullscreen. The game already fills its window.";
    } catch {
      if (notice.current) notice.current.textContent = "Fullscreen is unavailable here. You can keep playing in this window.";
    }
  }
  return <div className={s.gameControls}>
    <button className={s.tool} aria-label={soundOn ? "Mute sounds" : "Enable sounds"} aria-pressed={soundOn} onClick={onSound} title={soundOn ? "Mute sounds" : "Enable sounds"}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" /><path d={soundOn ? "M15 8q4 4 0 8m3-11q7 7 0 14" : "m16 9 5 6m0-6-5 6"} /></svg><span>Sound</span>
    </button>
    <button className={s.tool} aria-label={musicOn ? "Turn music off" : "Turn music on"} aria-pressed={musicOn} onClick={onMusic} title="Gentle garden music">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17V5l11-2v12M9 8l11-2" /><ellipse cx="6" cy="18" rx="3" ry="2.5" /><ellipse cx="17" cy="16" rx="3" ry="2.5" /></svg><span>Music</span>
    </button>
    <button className={s.tool} aria-label="Reduce motion" aria-pressed={motionOff} onClick={onMotion} title="Reduce motion">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h8a3 3 0 1 0-3-3m-5 7h14a3 3 0 1 1-3 3M3 17h5" /></svg><span>Motion</span>
    </button>
    <button className={s.tool} aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"} aria-pressed={fullscreen} onClick={() => void toggleFullscreen()} title={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={fullscreen ? "M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6" : "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"} /></svg><span>Fullscreen</span>
    </button>
    <span ref={notice} role="status" className={s.srOnly} />
  </div>;
}
