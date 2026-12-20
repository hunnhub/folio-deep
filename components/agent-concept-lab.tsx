"use client";

import { useEffect } from "react";

function parsedIndex(value: string | undefined): number | null {
  if (value === undefined) return null;
  const index = Number.parseInt(value, 10);
  return Number.isInteger(index) && index >= 0 ? index : null;
}

function showSystem(map: HTMLElement, index: number) {
  const choices = Array.from(
    map.querySelectorAll<HTMLButtonElement>("[data-agent-system-choice]")
  );
  const panels = Array.from(
    map.querySelectorAll<HTMLElement>("[data-agent-system-panel]")
  );
  if (!choices[index] || !panels[index]) return;

  map.dataset.activeSystem = String(index);
  choices.forEach((choice, choiceIndex) => {
    choice.setAttribute("aria-pressed", String(choiceIndex === index));
  });
  panels.forEach((panel, panelIndex) => {
    panel.hidden = panelIndex !== index;
  });
}

function showCore(map: HTMLElement, index: number) {
  const choices = Array.from(
    map.querySelectorAll<HTMLButtonElement>("[data-agent-core-choice]")
  );
  const panels = Array.from(
    map.querySelectorAll<HTMLElement>("[data-agent-core-panel]")
  );
  const hasChoice = choices.some(
    (choice) => parsedIndex(choice.dataset.agentCoreChoice) === index
  );
  const hasPanel = panels.some(
    (panel) => parsedIndex(panel.dataset.agentCorePanel) === index
  );
  if (!hasChoice || !hasPanel) return;

  map.dataset.activeCore = String(index);
  choices.forEach((choice) => {
    choice.setAttribute(
      "aria-pressed",
      String(parsedIndex(choice.dataset.agentCoreChoice) === index)
    );
  });
  panels.forEach((panel) => {
    panel.hidden = parsedIndex(panel.dataset.agentCorePanel) !== index;
  });
}

function showModelScenario(lab: HTMLElement, index: number) {
  const choices = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-agent-model-choice]")
  );
  const panels = Array.from(
    lab.querySelectorAll<HTMLElement>("[data-agent-model-panel]")
  );
  if (!choices[index] || !panels[index]) return;

  lab.dataset.activeScenario = String(index);
  choices.forEach((choice, choiceIndex) => {
    choice.setAttribute("aria-pressed", String(choiceIndex === index));
  });
  panels.forEach((panel, panelIndex) => {
    panel.hidden = panelIndex !== index;
  });
}

function showLoopStep(loop: HTMLElement, index: number) {
  const steps = Array.from(
    loop.querySelectorAll<HTMLButtonElement>("[data-agent-loop-step]")
  );
  const panels = Array.from(
    loop.querySelectorAll<HTMLElement>("[data-agent-loop-panel]")
  );
  if (!steps[index] || !panels[index]) return;

  const panel = panels[index];
  const phase = panel.dataset.phase ?? "step";
  loop.dataset.activeStep = String(index);
  loop.dataset.activePhase = phase;

  steps.forEach((step, stepIndex) => {
    if (stepIndex === index) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
  });
  panels.forEach((candidate, panelIndex) => {
    candidate.hidden = panelIndex !== index;
  });

  const status = loop.querySelector<HTMLElement>(".agent-loop__status");
  if (status) status.textContent = `Step ${index + 1} of ${steps.length}: ${phase}`;

  const next = loop.querySelector<HTMLButtonElement>(
    '[data-agent-loop-action="next"]'
  );
  if (next) {
    next.textContent = index === steps.length - 1 ? "Start again" : "Next step";
  }

  const activeStep = steps[index];
  const rail = activeStep.closest<HTMLElement>(".agent-loop__rail");
  if (rail && rail.scrollWidth > rail.clientWidth) {
    const centered =
      activeStep.offsetLeft - (rail.clientWidth - activeStep.offsetWidth) / 2;
    const left = Math.max(0, Math.min(centered, rail.scrollWidth - rail.clientWidth));
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    rail.scrollTo({ left, behavior: reducedMotion ? "auto" : "smooth" });
  }
}

/**
 * Progressive enhancement for server-rendered AI-agent teaching blocks. The
 * lesson owns the copy and markup; this component adds one delegated listener
 * only on lessons that contain an agent concept lab.
 */
export function AgentConceptLabEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const maps = Array.from(
      root.querySelectorAll<HTMLElement>("[data-agent-system-map]")
    );
    const loops = Array.from(
      root.querySelectorAll<HTMLElement>("[data-agent-loop]")
    );
    const coreMaps = Array.from(
      root.querySelectorAll<HTMLElement>("[data-agent-core-map]")
    );
    const modelLabs = Array.from(
      root.querySelectorAll<HTMLElement>("[data-agent-model-lab]")
    );
    if (
      maps.length === 0 &&
      loops.length === 0 &&
      coreMaps.length === 0 &&
      modelLabs.length === 0
    ) {
      return;
    }

    maps.forEach((map) => {
      showSystem(map, parsedIndex(map.dataset.activeSystem) ?? 0);
      map.dataset.enhanced = "true";
    });
    loops.forEach((loop) => {
      showLoopStep(loop, parsedIndex(loop.dataset.activeStep) ?? 0);
      loop.dataset.enhanced = "true";
    });
    coreMaps.forEach((map) => {
      showCore(map, parsedIndex(map.dataset.activeCore) ?? 0);
      map.dataset.enhanced = "true";
    });
    modelLabs.forEach((lab) => {
      showModelScenario(lab, parsedIndex(lab.dataset.activeScenario) ?? 0);
      lab.dataset.enhanced = "true";
    });

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const systemChoice = target.closest<HTMLButtonElement>(
        "[data-agent-system-choice]"
      );
      if (systemChoice && root.contains(systemChoice)) {
        const map = systemChoice.closest<HTMLElement>("[data-agent-system-map]");
        const index = parsedIndex(systemChoice.dataset.agentSystemChoice);
        if (map && index !== null) showSystem(map, index);
        return;
      }

      const coreChoice = target.closest<HTMLButtonElement>(
        "[data-agent-core-choice]"
      );
      if (coreChoice && root.contains(coreChoice)) {
        const map = coreChoice.closest<HTMLElement>("[data-agent-core-map]");
        const index = parsedIndex(coreChoice.dataset.agentCoreChoice);
        if (map && index !== null) showCore(map, index);
        return;
      }

      const modelChoice = target.closest<HTMLButtonElement>(
        "[data-agent-model-choice]"
      );
      if (modelChoice && root.contains(modelChoice)) {
        const lab = modelChoice.closest<HTMLElement>("[data-agent-model-lab]");
        const index = parsedIndex(modelChoice.dataset.agentModelChoice);
        if (lab && index !== null) showModelScenario(lab, index);
        return;
      }

      const stepChoice = target.closest<HTMLButtonElement>(
        "[data-agent-loop-step]"
      );
      if (stepChoice && root.contains(stepChoice)) {
        const loop = stepChoice.closest<HTMLElement>("[data-agent-loop]");
        const index = parsedIndex(stepChoice.dataset.agentLoopStep);
        if (loop && index !== null) showLoopStep(loop, index);
        return;
      }

      const action = target.closest<HTMLButtonElement>(
        "[data-agent-loop-action]"
      );
      if (!action || !root.contains(action)) return;

      const loop = action.closest<HTMLElement>("[data-agent-loop]");
      if (!loop) return;

      if (action.dataset.agentLoopAction === "reset") {
        showLoopStep(loop, 0);
        return;
      }

      const count = loop.querySelectorAll("[data-agent-loop-step]").length;
      const current = parsedIndex(loop.dataset.activeStep) ?? 0;
      showLoopStep(loop, current >= count - 1 ? 0 : current + 1);
    };

    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, []);

  return null;
}
