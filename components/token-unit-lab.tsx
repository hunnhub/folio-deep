"use client";

import { useEffect } from "react";

function showTokenUnitSelection(
  lab: HTMLElement,
  nextExample: string,
  nextStrategy: string
) {
  const panels = Array.from(
    lab.querySelectorAll<HTMLElement>("[data-token-unit-panel]")
  );
  const selectedPanel = panels.find(
    (panel) =>
      panel.dataset.exampleId === nextExample &&
      panel.dataset.strategyKind === nextStrategy
  );
  if (!selectedPanel) return;

  lab.dataset.activeExample = nextExample;
  lab.dataset.activeStrategy = nextStrategy;

  lab
    .querySelectorAll<HTMLButtonElement>("[data-token-unit-example]")
    .forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.tokenUnitExample === nextExample)
      );
    });
  lab
    .querySelectorAll<HTMLButtonElement>("[data-token-unit-strategy]")
    .forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.tokenUnitStrategy === nextStrategy)
      );
    });

  panels.forEach((panel) => {
    panel.hidden = panel !== selectedPanel;
  });

  const exampleLabel = lab
    .querySelector<HTMLButtonElement>(
      `[data-token-unit-example="${CSS.escape(nextExample)}"]`
    )
    ?.textContent?.replace(/^\s*\d+/, "")
    .trim();
  const strategyLabel = lab
    .querySelector<HTMLButtonElement>(
      `[data-token-unit-strategy="${CSS.escape(nextStrategy)}"]`
    )
    ?.textContent?.trim();
  const positionCount = selectedPanel.querySelector<HTMLElement>(
    ".token-unit-lab__count"
  )?.textContent;
  const status = lab.querySelector<HTMLElement>(".token-unit-lab__status");
  if (status) {
    status.textContent = [exampleLabel, strategyLabel, positionCount]
      .filter(Boolean)
      .join(". ");
  }
}

/** Progressive enhancement for server-rendered token-unit comparison labs. */
export function TokenUnitLabEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const labs = Array.from(
      root.querySelectorAll<HTMLElement>("[data-token-unit-lab]")
    );
    if (labs.length === 0) return;

    labs.forEach((lab) => {
      showTokenUnitSelection(
        lab,
        lab.dataset.activeExample ?? "",
        lab.dataset.activeStrategy ?? "characters"
      );
      lab.dataset.enhanced = "true";
    });

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const exampleButton = target.closest<HTMLButtonElement>(
        "[data-token-unit-example]"
      );
      if (exampleButton && root.contains(exampleButton)) {
        const lab = exampleButton.closest<HTMLElement>("[data-token-unit-lab]");
        if (!lab) return;
        showTokenUnitSelection(
          lab,
          exampleButton.dataset.tokenUnitExample ?? "",
          lab.dataset.activeStrategy ?? "characters"
        );
        return;
      }

      const strategyButton = target.closest<HTMLButtonElement>(
        "[data-token-unit-strategy]"
      );
      if (!strategyButton || !root.contains(strategyButton)) return;

      const lab = strategyButton.closest<HTMLElement>("[data-token-unit-lab]");
      if (!lab) return;
      showTokenUnitSelection(
        lab,
        lab.dataset.activeExample ?? "",
        strategyButton.dataset.tokenUnitStrategy ?? "characters"
      );
    };

    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, []);

  return null;
}
