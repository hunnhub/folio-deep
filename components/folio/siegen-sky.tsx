"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

/** The current minute, shared by the drawing and its caption. */
function subscribe(onMinute: () => void) {
  const id = window.setInterval(onMinute, 5_000);
  return () => window.clearInterval(id);
}
const readMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE;
// Pages are built ahead of time, so the sky is worked out in the browser.
const onServer = () => 0;

const useMinute = () => useSyncExternalStore(subscribe, readMinute, onServer);
