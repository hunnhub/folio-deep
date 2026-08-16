"use client";

import { useEffect } from "react";

function parsedIndex(value: string | undefined): number | null {
  if (value === undefined) return null;
  const index = Number.parseInt(value, 10);
  return Number.isInteger(index) && index >= 0 ? index : null;
}

function showEra(lab: HTMLElement, index: number) {
  const choices = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-ai-history-choice]")
  );
  const panels = Array.from(
    lab.querySelectorAll<HTMLElement>("[data-ai-history-panel]")
  );
  if (!choices[index] || !panels[index]) return;

  lab.dataset.activeEra = String(index);
  lab.dataset.activeKind = choices[index].dataset.kind ?? "logic";
  choices.forEach((choice, choiceIndex) => {
    choice.setAttribute("aria-pressed", String(choiceIndex === index));
  });
  panels.forEach((panel, panelIndex) => {
    panel.hidden = panelIndex !== index;
  });

  const status = lab.querySelector<HTMLElement>(".ai-history-lab__status");
  const title = choices[index].querySelector<HTMLElement>(
    ".ai-history-lab__choice-name"
  )?.textContent;
  if (status) {
    status.textContent = `Era ${index + 1} of ${choices.length}: ${title ?? "selected era"}`;
  }
}

/** Progressive enhancement for server-rendered AI history comparisons. */
export function AiHistoryLabEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const labs = Array.from(
      root.querySelectorAll<HTMLElement>("[data-ai-history-lab]")
    );
    if (labs.length === 0) return;

    labs.forEach((lab) => {
      lab.dataset.enhanced = "true";
      showEra(lab, parsedIndex(lab.dataset.activeEra) ?? 0);
    });

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const choice = target.closest<HTMLButtonElement>(
        "[data-ai-history-choice]"
      );
      if (!choice || !root.contains(choice)) return;

      const lab = choice.closest<HTMLElement>("[data-ai-history-lab]");
      const index = parsedIndex(choice.dataset.aiHistoryChoice);
      if (lab && index !== null) showEra(lab, index);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
        return;
      }
      const target = event.target;
      if (!(target instanceof HTMLButtonElement)) return;
      if (!target.matches("[data-ai-history-choice]")) return;

      const lab = target.closest<HTMLElement>("[data-ai-history-lab]");
      if (!lab) return;
      const choices = Array.from(
        lab.querySelectorAll<HTMLButtonElement>("[data-ai-history-choice]")
      );
      const current = choices.indexOf(target);
      if (current < 0) return;

      event.preventDefault();
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? choices.length - 1
            : event.key === "ArrowRight"
              ? (current + 1) % choices.length
              : (current - 1 + choices.length) % choices.length;
      showEra(lab, next);
      choices[next]?.focus();
    };

    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKeyDown);
    return () => {
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return null;
}
