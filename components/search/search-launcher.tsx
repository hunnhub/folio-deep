"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Locale } from "@/lib/i18n/config";
import { readRecents } from "./recent-searches";
import { SearchIcon } from "./search-icons";
import { SearchPalette } from "./search-palette";
import { searchStringsEn, type SearchStrings } from "./search-strings";
import { preloadSearchIndex } from "./use-search-index";

const subscribeToNothing = () => () => {};
const isMacLike = () =>
  /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
const isMacOnServer = () => false;

/**
 * The header search control plus the global shortcuts that summon the
 * palette: Ctrl K (or Cmd K on a Mac) anywhere, and a bare "/" whenever the
 * reader is not already typing somewhere.
 */
export function SearchLauncher({
  locale = "en",
  strings = searchStringsEn,
  compact = false,
}: {
  /** Results that have a page in this language open in it. */
  locale?: Locale;
  strings?: SearchStrings;
  /** Icon only at every width, for headers with little room. */
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // Counts opens; keys the palette session so each summon starts clean.
  const [session, setSession] = useState(0);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const mac = useSyncExternalStore(subscribeToNothing, isMacLike, isMacOnServer);
  const shortcut = mac ? "⌘ K" : `${strings.ctrl} K`;

  function openPalette() {
    setRecentIds(readRecents());
    setSession((count) => count + 1);
    setOpen(true);
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        if (open) setOpen(false);
        else openPalette();
        return;
      }
      if (
        !open &&
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        const target =
          event.target instanceof Element ? event.target : null;
        if (target?.closest("input, textarea, select, [contenteditable]")) {
          return;
        }
        event.preventDefault();
        openPalette();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Leaving the page through history (back/forward) dismisses the palette.
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);

  // Fetch the index once the page is idle so the first open never waits.
  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(preloadSearchIndex);
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(preloadSearchIndex, 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={openPalette}
        onPointerEnter={preloadSearchIndex}
        onFocus={preloadSearchIndex}
        aria-label={strings.buttonLabel}
        aria-keyshortcuts="Control+K Meta+K"
        title={`${strings.button} (${shortcut})`}
        className={
          compact
            ? "flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-ink focus-visible:text-ink"
            : "flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-ink focus-visible:text-ink sm:w-auto sm:gap-2 sm:px-3.5"
        }
      >
        <SearchIcon
          className={compact ? "h-4 w-4" : "h-4 w-4 sm:h-3.5 sm:w-3.5"}
        />
        {!compact && (
          <>
            <span className="hidden text-[0.78rem] sm:block">
              {strings.button}
            </span>
            <kbd className="kbd hidden sm:block">{shortcut}</kbd>
          </>
        )}
      </button>

      <SearchPalette
        open={open}
        session={session}
        recentIds={recentIds}
        onClose={() => setOpen(false)}
        locale={locale}
        strings={strings}
      />
    </>
  );
}
