"use client";

import { useSyncExternalStore } from "react";

/**
 * Full screen for the exam room. A page may only ask for it in answer to a
 * click or a key, so entering is a plain function the buttons call; phones
 * that don't offer it simply keep the exam filling their window.
 */

const QUERY = "(display-mode: fullscreen)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(QUERY);
  document.addEventListener("fullscreenchange", onChange);
  query.addEventListener("change", onChange);
  return () => {
    document.removeEventListener("fullscreenchange", onChange);
    query.removeEventListener("change", onChange);
  };
}

const noSubscription = () => () => {};

export function useFullscreen(): { active: boolean; supported: boolean } {
  // The media query also sees F11, which the Fullscreen API doesn't report.
  const active = useSyncExternalStore(
    subscribe,
    () => Boolean(document.fullscreenElement) || window.matchMedia(QUERY).matches,
    () => false
  );
  const supported = useSyncExternalStore(
    noSubscription,
    () => Boolean(document.fullscreenEnabled),
    () => false
  );
  return { active, supported };
}

/** False only when the browser offers full screen and then refuses it. */
export async function enterFullscreen(): Promise<boolean> {
  if (!document.fullscreenEnabled || document.fullscreenElement) return true;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    return true;
  } catch {
    return false;
  }
}

export function leaveFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
