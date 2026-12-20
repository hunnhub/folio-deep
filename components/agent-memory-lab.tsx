"use client";

import { useEffect } from "react";

function parsedIndex(value: string | undefined): number | null {
  if (value === undefined) return null;
  const index = Number.parseInt(value, 10);
  return Number.isInteger(index) && index >= 0 ? index : null;
}

function centerStep(button: HTMLButtonElement) {
  const rail = button.closest<HTMLElement>(".agent-memory-lab__step-rail");
  if (!rail || rail.scrollWidth <= rail.clientWidth) return;

  const railRect = rail.getBoundingClientRect();
  const buttonRect = button.getBoundingClientRect();
  const delta =
    buttonRect.left -
    railRect.left -
    (rail.clientWidth - buttonRect.width) / 2;
  const left = Math.max(
    0,
    Math.min(rail.scrollLeft + delta, rail.scrollWidth - rail.clientWidth)
  );
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  rail.scrollTo({ left, behavior: reducedMotion ? "auto" : "smooth" });
}

function updateStatus(
  lab: HTMLElement,
  scenario: HTMLElement,
  panel: HTMLElement,
  index: number,
  count: number
) {
  const scenarioTitle = scenario.querySelector<HTMLElement>(
    ".agent-memory-lab__scenario-title"
  )?.textContent;
  const stepTitle = panel.querySelector<HTMLElement>(
    ".agent-memory-lab__step-title"
  )?.textContent;
  const kind = panel.querySelector<HTMLElement>(
    ".agent-memory-lab__kind-label"
  )?.textContent;
  const status = lab.querySelector<HTMLElement>(".agent-memory-lab__status");
  if (!status) return;

  status.textContent = [
    scenarioTitle,
    `Step ${index + 1} of ${count}: ${stepTitle ?? "Memory step"}`,
    kind,
  ]
    .filter(Boolean)
    .join(". ");
}

function showStep(scenario: HTMLElement, index: number) {
  const buttons = Array.from(
    scenario.querySelectorAll<HTMLButtonElement>("[data-agent-memory-step]")
  );
  const panels = Array.from(
    scenario.querySelectorAll<HTMLElement>("[data-agent-memory-step-panel]")
  );
  const button = buttons.find(
    (candidate) => parsedIndex(candidate.dataset.agentMemoryStep) === index
  );
  const panel = panels.find(
    (candidate) =>
      parsedIndex(candidate.dataset.agentMemoryStepPanel) === index
  );
  if (!button || !panel) return;

  scenario.dataset.activeStep = String(index);
  buttons.forEach((candidate) => {
    if (candidate === button) candidate.setAttribute("aria-current", "step");
    else candidate.removeAttribute("aria-current");
  });
  panels.forEach((candidate) => {
    candidate.hidden = candidate !== panel;
  });

  const lab = scenario.closest<HTMLElement>("[data-agent-memory-lab]");
  if (lab) updateStatus(lab, scenario, panel, index, buttons.length);
  centerStep(button);
}

function showScenario(lab: HTMLElement, nextScenario: string) {
  const buttons = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-agent-memory-scenario]")
  );
  const scenarios = Array.from(
    lab.querySelectorAll<HTMLElement>("[data-agent-memory-scenario-panel]")
  );
  const selected = scenarios.find(
    (scenario) =>
      scenario.dataset.agentMemoryScenarioPanel === nextScenario
  );
  if (!selected) return;

  lab.dataset.activeScenario = nextScenario;
  buttons.forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.agentMemoryScenario === nextScenario)
    );
  });
  scenarios.forEach((scenario) => {
    scenario.hidden = scenario !== selected;
  });

  showStep(selected, parsedIndex(selected.dataset.activeStep) ?? 0);
}

/** Progressive enhancement for server-rendered agent-memory journey labs. */
export function AgentMemoryLabEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const labs = Array.from(
      root.querySelectorAll<HTMLElement>("[data-agent-memory-lab]")
    );
    if (labs.length === 0) return;

    labs.forEach((lab) => {
      showScenario(lab, lab.dataset.activeScenario ?? "");
      lab.dataset.enhanced = "true";
    });

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const scenarioButton = target.closest<HTMLButtonElement>(
        "[data-agent-memory-scenario]"
      );
      if (scenarioButton && root.contains(scenarioButton)) {
        const lab = scenarioButton.closest<HTMLElement>(
          "[data-agent-memory-lab]"
        );
        if (lab) {
          showScenario(
            lab,
            scenarioButton.dataset.agentMemoryScenario ?? ""
          );
        }
        return;
      }

      const stepButton = target.closest<HTMLButtonElement>(
        "[data-agent-memory-step]"
      );
      if (!stepButton || !root.contains(stepButton)) return;

      const scenario = stepButton.closest<HTMLElement>(
        "[data-agent-memory-scenario-panel]"
      );
      const index = parsedIndex(stepButton.dataset.agentMemoryStep);
      if (scenario && index !== null) showStep(scenario, index);
    };

    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, []);

  return null;
}
