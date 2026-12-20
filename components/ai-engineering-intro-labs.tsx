"use client";

import { useEffect } from "react";

function parsedIndex(value: string | undefined): number | null {
  if (value === undefined) return null;
  const index = Number.parseInt(value, 10);
  return Number.isInteger(index) && index >= 0 ? index : null;
}

function showSystemStage(map: HTMLElement, index: number) {
  const choices = Array.from(
    map.querySelectorAll<HTMLButtonElement>("[data-ai-system-stage]")
  );
  const panels = Array.from(
    map.querySelectorAll<HTMLElement>("[data-ai-system-panel]")
  );
  if (!choices[index] || !panels[index]) return;

  map.dataset.activeStage = String(index);
  map.dataset.activeKind = choices[index].dataset.kind ?? "input";
  choices.forEach((choice, choiceIndex) => {
    choice.setAttribute("aria-pressed", String(choiceIndex === index));
  });
  panels.forEach((panel, panelIndex) => {
    panel.hidden = panelIndex !== index;
  });

  const status = map.querySelector<HTMLElement>(".ai-intro-lab__status");
  const title = choices[index].querySelector<HTMLElement>(
    ".ai-system-map__stage-title"
  )?.textContent;
  if (status) {
    status.textContent = `Stage ${index + 1} of ${choices.length}: ${title ?? "selected stage"}`;
  }
}

function showTokenScenario(lab: HTMLElement, index: number) {
  const choices = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-next-token-choice]")
  );
  const panels = Array.from(
    lab.querySelectorAll<HTMLElement>("[data-next-token-panel]")
  );
  if (!choices[index] || !panels[index]) return;

  lab.dataset.activeScenario = String(index);
  choices.forEach((choice, choiceIndex) => {
    choice.setAttribute("aria-pressed", String(choiceIndex === index));
  });
  panels.forEach((panel, panelIndex) => {
    panel.hidden = panelIndex !== index;
  });

  const status = lab.querySelector<HTMLElement>(".ai-intro-lab__status");
  const title = choices[index].querySelector<HTMLElement>(
    ".next-token-lab__choice-title"
  )?.textContent;
  if (status) {
    status.textContent = `Context ${index + 1} of ${choices.length}: ${title ?? "selected context"}`;
  }
}

/**
 * Progressive enhancement for the two server-rendered labs in the opening AI
 * Engineering lesson. The Markdown renderer owns all teaching content.
 */
export function AiEngineeringIntroLabsEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const systemMaps = Array.from(
      root.querySelectorAll<HTMLElement>("[data-ai-system-map]")
    );
    const tokenLabs = Array.from(
      root.querySelectorAll<HTMLElement>("[data-next-token-lab]")
    );
    if (systemMaps.length === 0 && tokenLabs.length === 0) return;

    systemMaps.forEach((map) => {
      showSystemStage(map, parsedIndex(map.dataset.activeStage) ?? 0);
      map.dataset.enhanced = "true";
    });
    tokenLabs.forEach((lab) => {
      showTokenScenario(lab, parsedIndex(lab.dataset.activeScenario) ?? 0);
      lab.dataset.enhanced = "true";
    });

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const systemChoice = target.closest<HTMLButtonElement>(
        "[data-ai-system-stage]"
      );
      if (systemChoice && root.contains(systemChoice)) {
        const map = systemChoice.closest<HTMLElement>("[data-ai-system-map]");
        const index = parsedIndex(systemChoice.dataset.aiSystemStage);
        if (map && index !== null) showSystemStage(map, index);
        return;
      }

      const tokenChoice = target.closest<HTMLButtonElement>(
        "[data-next-token-choice]"
      );
      if (!tokenChoice || !root.contains(tokenChoice)) return;

      const lab = tokenChoice.closest<HTMLElement>("[data-next-token-lab]");
      const index = parsedIndex(tokenChoice.dataset.nextTokenChoice);
      if (lab && index !== null) showTokenScenario(lab, index);
    };

    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, []);

  return null;
}
