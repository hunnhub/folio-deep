"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { GroveAudio, type SoundCue } from "@/lib/oop-game/audio";

const KEY = "object-grove:audio:v1";
const EVENT = "object-grove:audio";
const DEFAULT = '{"sound":true,"music":false}';
let sessionPreference = DEFAULT;
let storageFailed = false;

function snapshot() {
  if (storageFailed) return sessionPreference;
  try { return localStorage.getItem(KEY) ?? sessionPreference; }
  catch { return sessionPreference; }
}
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}
function preference(value: string): { sound: boolean; music: boolean } {
  try {
    const parsed: unknown = JSON.parse(value);
    if (parsed && typeof parsed === "object" && "sound" in parsed && "music" in parsed &&
      typeof parsed.sound === "boolean" && typeof parsed.music === "boolean") return { sound: parsed.sound, music: parsed.music };
  } catch { /* Use the quiet, effects-only default for malformed preferences. */ }
  return { sound: true, music: false };
}
function save(sound: boolean, music: boolean) {
  sessionPreference = JSON.stringify({ sound, music });
  try { localStorage.setItem(KEY, sessionPreference); } catch { storageFailed = true; }
  window.dispatchEvent(new Event(EVENT));
}

export function useGroveAudio() {
  const stored = useSyncExternalStore(subscribe, snapshot, () => DEFAULT);
  const { sound: soundOn, music: musicOn } = preference(stored);
  const audio = useRef<GroveAudio | null>(null);
  const unlocking = useRef<Promise<boolean> | null>(null);
  const getAudio = useCallback(() => {
    audio.current ??= new GroveAudio();
    return audio.current;
  }, []);

  useEffect(() => {
    audio.current?.setEnabled(soundOn);
    audio.current?.setAmbience(musicOn);
  }, [soundOn, musicOn]);

  useEffect(() => {
    const quiet = () => { if (document.hidden) audio.current?.suspend(); };
    window.addEventListener("pagehide", quiet);
    document.addEventListener("visibilitychange", quiet);
    return () => {
      window.removeEventListener("pagehide", quiet);
      document.removeEventListener("visibilitychange", quiet);
      audio.current?.dispose();
      audio.current = null;
      unlocking.current = null;
    };
  }, []);

  const enableAudio = useCallback((cue?: SoundCue) => {
    const player = getAudio();
    player.setEnabled(soundOn);
    player.setAmbience(musicOn);
    const pending = player.unlock();
    unlocking.current = pending;
    void pending.then((ready) => {
      if (unlocking.current === pending) unlocking.current = null;
      if (ready && cue && audio.current === player) player.play(cue);
    });
  }, [getAudio, soundOn, musicOn]);
  const playSound = useCallback((cue: SoundCue) => {
    const player = audio.current;
    if (!player) return;
    if (unlocking.current) {
      void unlocking.current.then((ready) => { if (ready && audio.current === player) player.play(cue); });
    } else player.play(cue);
  }, []);
  const toggleSound = useCallback(() => {
    const next = !soundOn;
    save(next, musicOn);
    const player = getAudio();
    player.setEnabled(next);
    if (next) void player.unlock().then((ready) => { if (ready) player.play("tap"); });
  }, [getAudio, soundOn, musicOn]);
  const toggleMusic = useCallback(() => {
    const next = !musicOn;
    save(next ? true : soundOn, next);
    const player = getAudio();
    if (next) player.setEnabled(true);
    player.setAmbience(next);
    if (next) void player.unlock();
  }, [getAudio, soundOn, musicOn]);

  return { soundOn, musicOn, enableAudio, playSound, toggleSound, toggleMusic };
}
