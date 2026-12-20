"use client";

import { useEffect } from "react";

/**
 * Progressive enhancement for the three WordPiece and Unigram labs. Every panel
 * is already in the HTML the server sent, so this only decides which one is
 * visible and keeps the live region honest for screen readers.
 */

type Swap = {
  /** The data attribute a choice button carries, in dataset camelCase. */
  key: string;
  /** Selector for the lab root. */
  lab: string;
  /** Selector for the panels inside it. */
  panel: string;
  /** Which dataset field on the lab records the current choice. */
  active: string;
  /** Which dataset field on a panel holds its id. */
  match: string;
  /** Builds the live-region sentence for the newly shown panel. */
  status: (panel: HTMLElement) => string;
};

function textOf(scope: ParentNode, selector: string, fallback = ""): string {
  return scope.querySelector<HTMLElement>(selector)?.textContent?.trim() || fallback;
}

const SWAPS: Swap[] = [
  {
    key: "showdownWord",
    lab: "[data-tokenizer-showdown]",
    panel: "[data-showdown-panel]",
    active: "activeWord",
    match: "wordId",
    status: (panel) => {
      const counts = Array.from(
        panel.querySelectorAll<HTMLElement>(".sub-show__card")
      )
        .map((card) => card.querySelectorAll(".sub-pieces > li").length)
        .join(", ");
      return `${textOf(panel, ".sub-show__spoken", "Selected word")}. Token counts: ${counts}.`;
    },
  },
  {
    key: "scoringView",
    lab: "[data-merge-scoring]",
    panel: "[data-scoring-panel]",
    active: "activeView",
    match: "viewId",
    status: (panel) => {
      const winner = textOf(
        panel,
        '.sub-score__row[data-winner="true"] .sub-score__pair',
        "no pair"
      );
      const asks = textOf(panel, ".tok-lab__eyebrow");
      const headline = textOf(panel, ".sub-score__headline");
      return `${asks}: ${headline} Top pair: ${winner}.`;
    },
  },
  {
    key: "searchWord",
    lab: "[data-segmentation-search]",
    panel: "[data-search-panel]",
    active: "activeWord",
    match: "wordId",
    status: (panel) =>
      `${textOf(panel, ".sub-search__spoken", "Selected word")}. ${textOf(panel, ".sub-search__verdict")}. ${textOf(panel, ".sub-search__total")}.`,
  },
];

function show(swap: Swap, lab: HTMLElement, id: string) {
  const panels = Array.from(lab.querySelectorAll<HTMLElement>(swap.panel));
  const selected = panels.find((panel) => panel.dataset[swap.match] === id);
  if (!selected) return;

  lab.dataset[swap.active] = id;
  panels.forEach((panel) => {
    panel.hidden = panel !== selected;
  });

  lab
    .querySelectorAll<HTMLButtonElement>(`[data-${dashed(swap.key)}]`)
    .forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset[swap.key] === id)
      );
    });

  const status = lab.querySelector<HTMLElement>(".tok-lab__status");
  if (status) status.textContent = swap.status(selected);
}

/** dataset camelCase back to the attribute name it came from. */
function dashed(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

export function SubwordAlgorithmLabsEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const present = SWAPS.filter(
      (swap) => root.querySelector(swap.lab) !== null
    );
    if (present.length === 0) return;

    present.forEach((swap) => {
      root.querySelectorAll<HTMLElement>(swap.lab).forEach((lab) => {
        lab.dataset.enhanced = "true";
        show(swap, lab, lab.dataset[swap.active] ?? "");
      });
    });

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !root.contains(target)) return;

      for (const swap of present) {
        const button = target.closest<HTMLButtonElement>(
          `[data-${dashed(swap.key)}]`
        );
        if (!button) continue;
        const lab = button.closest<HTMLElement>(swap.lab);
        if (lab) show(swap, lab, button.dataset[swap.key] ?? "");
        return;
      }
    };

    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, []);

  return null;
}
