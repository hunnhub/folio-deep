"use client";

import { useEffect } from "react";

/**
 * Progressive enhancement for multi-file code blocks (lib/markdown.ts,
 * rehypeCodeTabs): show one file at a time behind a row of tabs. Without
 * script every file shows in turn with its own title. The tabs sit above the
 * code, so switching files never moves them under the reader's cursor.
 */
export function CodeTabsEnhancer() {
  useEffect(() => {
    const groups = document.querySelectorAll<HTMLElement>(".prose [data-code-tabs]");
    const cleanups: Array<() => void> = [];

    groups.forEach((group) => {
      if (group.dataset.ready !== undefined) return;
      const tabs = Array.from(group.querySelectorAll<HTMLButtonElement>("[data-code-tab]"));
      const panels = Array.from(group.querySelectorAll<HTMLElement>("[data-code-panel]"));

      const select = (index: number, focus = false) => {
        tabs.forEach((tab, i) => {
          const on = i === index;
          tab.setAttribute("aria-selected", on ? "true" : "false");
          tab.tabIndex = on ? 0 : -1;
          if (on && focus) tab.focus();
        });
        panels.forEach((panel, i) => {
          panel.hidden = i !== index;
        });
      };

      const onClick = (event: MouseEvent) => {
        const tab = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-code-tab]");
        if (tab) select(Number(tab.dataset.codeTab));
      };
      const onKey = (event: KeyboardEvent) => {
        const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
        if (current === -1) return;
        const last = tabs.length - 1;
        const next =
          event.key === "ArrowRight" ? (current === last ? 0 : current + 1)
          : event.key === "ArrowLeft" ? (current === 0 ? last : current - 1)
          : event.key === "Home" ? 0
          : event.key === "End" ? last
          : null;
        if (next === null) return;
        event.preventDefault();
        select(next, true);
      };

      const bar = group.querySelector<HTMLElement>(".code-tabs__bar");
      bar?.addEventListener("click", onClick);
      bar?.addEventListener("keydown", onKey);
      select(0);
      group.dataset.ready = "";
      cleanups.push(() => {
        bar?.removeEventListener("click", onClick);
        bar?.removeEventListener("keydown", onKey);
        panels.forEach((panel) => (panel.hidden = false));
        delete group.dataset.ready;
      });
    });

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
