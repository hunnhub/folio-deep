/**
 * The reader's analytics decision, kept in localStorage on their device.
 *
 * "unset" means no decision yet (the banner shows); "granted" and "denied"
 * are explicit choices. The record is versioned: bump CONSENT_VERSION when
 * the banner asks for something new, and everyone is asked again.
 *
 * Shaped for useSyncExternalStore: `readConsent` returns a primitive, and a
 * window event announces changes in this tab (the `storage` event covers
 * other tabs).
 */

export type ConsentState = "unset" | "granted" | "denied";

const STORAGE_KEY = "analytics-consent";
const CONSENT_VERSION = 1;
const CHANGE_EVENT = "consent:change";

/** Dispatched by "Privacy settings" links to reopen the banner. */
export const CONSENT_OPEN_EVENT = "consent:open";

export function readConsent(): ConsentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return "unset";
    const record = JSON.parse(raw) as { v?: number; value?: string };
    if (record.v !== CONSENT_VERSION) return "unset";
    return record.value === "granted" || record.value === "denied"
      ? record.value
      : "unset";
  } catch {
    return "unset";
  }
}

export function writeConsent(value: "granted" | "denied") {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        v: CONSENT_VERSION,
        value,
        at: new Date().toISOString(),
      })
    );
  } catch {
    /* Storage blocked: the choice holds for this page view only. */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeConsent(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function openConsentSettings() {
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
}
