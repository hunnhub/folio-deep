/** The reader's last few selected results, kept on this device only. */

const RECENT_KEY = "site-search:recent";

export function readRecents(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list)
      ? list
          .filter((item): item is string => typeof item === "string")
          .slice(0, 5)
      : [];
  } catch {
    return [];
  }
}

export function saveRecent(id: string): void {
  try {
    const next = [id, ...readRecents().filter((known) => known !== id)];
    localStorage.setItem(RECENT_KEY, JSON.stringify(next.slice(0, 5)));
  } catch {
    /* storage may be unavailable; recents just will not persist */
  }
}
