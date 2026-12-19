"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

const defaultLabels = {
  toDark: "Switch to dark theme",
  toLight: "Switch to light theme",
  toggle: "Toggle theme",
};

export function ThemeToggle({
  labels = defaultLabels,
  animate = false,
}: {
  labels?: typeof defaultLabels;
  /**
   * Spread the new theme out from the button as a circle (a view
   * transition) instead of switching in place. The portfolio opts in; its
   * stylesheet holds the animation (app/folio.css, "Theme change").
   */
  animate?: boolean;
}) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const apply = () => {
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
      } catch {
        /* storage may be unavailable; the attribute still applies for the session */
      }
    };

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!animate || calm || typeof document.startViewTransition !== "function") {
      apply();
      return;
    }

    // Grow from the button to the farthest corner of the screen.
    const root = document.documentElement;
    const box = event.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const reach = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-r", `${Math.ceil(reach)}px`);
    root.dataset.vt = "theme";

    const transition = document.startViewTransition(apply);
    transition.ready.catch(() => {});
    transition.finished
      .catch(() => {})
      .finally(() => {
        delete root.dataset.vt;
      });
  }

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? labels.toLight : labels.toDark}
      className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-ink focus-visible:text-ink"
    >
      <span className="sr-only">{labels.toggle}</span>
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {isDark ? (
          // Moon
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        ) : (
          // Sun
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </>
        )}
      </svg>
    </button>
  );
}

function getThemeSnapshot(): Theme {
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

function getServerThemeSnapshot(): Theme {
  return "light";
}

function subscribeTheme(onStoreChange: () => void) {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  return () => observer.disconnect();
}
