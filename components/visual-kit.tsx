"use client";

import { useEffect } from "react";

/**
 * Progressive enhancement for every visual-kit block (lib/lesson-blocks/
 * visual-kit). The server already rendered each step, so this only decides
 * what is visible: it toggles step panels, marks the running code line,
 * picks the heap layout that fits, switches tabs and grades predict cards.
 * Renders nothing; one delegated listener on the lesson body.
 */

function stepCount(figure: HTMLElement): number {
  return Number.parseInt(figure.dataset.vkSteps ?? "1", 10) || 1;
}

function activeStep(figure: HTMLElement): number {
  return Number.parseInt(figure.dataset.vkActive ?? "0", 10) || 0;
}

function ownedBy(figure: HTMLElement, selector: string): HTMLElement[] {
  return Array.from(figure.querySelectorAll<HTMLElement>(selector)).filter(
    (node) => node.closest("figure[data-vk]") === figure
  );
}

function markCodeLine(figure: HTMLElement, line: number | null) {
  ownedBy(figure, "[data-vk-code] [data-line], .vk-heap__code [data-line]").forEach(
    (node, index) => {
      if (line !== null && index === line - 1) {
        node.setAttribute("data-vk-current", "");
      } else {
        node.removeAttribute("data-vk-current");
      }
    }
  );
}

function captionText(figure: HTMLElement, step: number): string {
  const panel =
    ownedBy(figure, `.vk__caption[data-vk-step="${step}"]`)[0] ??
    ownedBy(figure, `[data-vk-panel][data-vk-step="${step}"] .vk__caption`)[0];
  if (!panel) return "";
  return Array.from(panel.children)
    .filter((child) => !child.classList.contains("vk__step-no"))
    .map((child) => child.textContent?.trim() ?? "")
    .filter(Boolean)
    .join(". ");
}

function show(figure: HTMLElement, requested: number, byReader = false) {
  // Change animations only play once the reader starts stepping, never on load.
  if (byReader) figure.setAttribute("data-vk-touched", "");
  const total = stepCount(figure);
  const step = Math.min(Math.max(requested, 0), total - 1);
  figure.dataset.vkActive = String(step);

  // Panels share one grid cell and are only made invisible, never removed
  // from layout, so the figure keeps its height and the controls stay put.
  const panels = ownedBy(figure, "[data-vk-panel]");
  panels.forEach((panel) => {
    panel.toggleAttribute("data-vk-off", panel.dataset.vkStep !== String(step));
    panel.removeAttribute("data-vk-play");
  });
  if (byReader) {
    // Re-adding the attribute after a reflow restarts this step's change
    // animations, even when the reader comes back to a step seen before.
    const active = panels.filter((panel) => panel.dataset.vkStep === String(step));
    if (active.length > 0) void active[0].offsetWidth;
    active.forEach((panel) => panel.setAttribute("data-vk-play", ""));
  }

  // Single-diagram visuals: elements appear from a step and light up on some.
  ownedBy(figure, "[data-vk-from]").forEach((node) => {
    const from = Number.parseInt(node.dataset.vkFrom ?? "0", 10);
    node.setAttribute(
      "data-vk-state",
      step < from ? "future" : step === from ? "current" : "past"
    );
  });
  ownedBy(figure, "[data-vk-on]").forEach((node) => {
    const on = (node.dataset.vkOn ?? "").split(" ").includes(String(step));
    if (on) node.setAttribute("data-vk-lit", "");
    else node.removeAttribute("data-vk-lit");
  });

  const activePanel = ownedBy(figure, `[data-vk-panel][data-vk-step="${step}"]`)[0];
  const line = activePanel?.dataset.vkLine;
  markCodeLine(figure, line ? Number.parseInt(line, 10) : null);

  ownedBy(figure, "[data-vk-go]").forEach((dot) => {
    dot.setAttribute("aria-pressed", String(dot.dataset.vkGo === String(step)));
  });
  ownedBy(figure, "[data-vk-nav]").forEach((button) => {
    (button as HTMLButtonElement).disabled =
      button.dataset.vkNav === "prev" ? step === 0 : step === total - 1;
  });
  const count = ownedBy(figure, ".vk__count")[0];
  if (count) count.textContent = `${step + 1} / ${total}`;
  const status = ownedBy(figure, ".vk__status")[0];
  if (status) {
    status.textContent = `Step ${step + 1} of ${total}. ${captionText(figure, step)}`;
  }
}

/** Wide diagrams ship a narrow twin; use the wide one while it still fits. */
function fit(box: HTMLElement) {
  const natural = Number.parseInt(box.dataset.vkWide ?? "0", 10);
  const style = getComputedStyle(box);
  const room =
    box.clientWidth -
    Number.parseFloat(style.paddingLeft) -
    Number.parseFloat(style.paddingRight);
  if (!natural || room <= 0) return;
  const layout = room >= natural * 0.86 ? "wide" : "narrow";
  if (box.dataset.vkLayout !== layout) box.dataset.vkLayout = layout;
}

function selectTab(button: HTMLElement) {
  const group = button.closest<HTMLElement>("[data-vk-tabs]");
  if (!group) return;
  const target = button.dataset.vkTab;
  group.querySelectorAll<HTMLElement>("[data-vk-tab]").forEach((tab) => {
    const selected = tab.dataset.vkTab === target;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  group.querySelectorAll<HTMLElement>("[data-vk-pane]").forEach((pane) => {
    pane.toggleAttribute("data-vk-shown", pane.dataset.vkPane === target);
  });
}

function answer(option: HTMLButtonElement) {
  const card = option.closest<HTMLElement>("[data-vk-predict]");
  if (!card || card.dataset.vkAnswered === "true") return;
  card.dataset.vkAnswered = "true";
  const correct = option.dataset.vkOption === card.dataset.vkAnswer;
  card.dataset.vkResult = correct ? "right" : "wrong";
  card.querySelectorAll<HTMLButtonElement>("[data-vk-option]").forEach((button) => {
    const isAnswer = button.dataset.vkOption === card.dataset.vkAnswer;
    if (isAnswer) button.dataset.vkMark = "answer";
    else if (button === option) button.dataset.vkMark = "chosen";
    button.setAttribute("aria-pressed", String(button === option));
  });
  const reveal = card.querySelector<HTMLDetailsElement>("details");
  if (reveal) reveal.open = true;
  const verdict = card.querySelector<HTMLElement>("[data-vk-verdict]");
  if (verdict) {
    verdict.textContent = correct ? "Right." : "Not quite.";
  }
}

export function VisualKitEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const figures = Array.from(root.querySelectorAll<HTMLElement>("figure[data-vk]"));
    figures.forEach((figure) => {
      if (stepCount(figure) > 1) show(figure, activeStep(figure));
    });

    const fits = Array.from(root.querySelectorAll<HTMLElement>("[data-vk-fit]"));
    fits.forEach(fit);
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver((entries) => {
            entries.forEach((entry) => fit(entry.target as HTMLElement));
          });
    fits.forEach((box) => observer?.observe(box));

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const nav = target.closest<HTMLElement>("[data-vk-nav]");
      if (nav) {
        const figure = nav.closest<HTMLElement>("figure[data-vk]");
        if (figure) show(figure, activeStep(figure) + (nav.dataset.vkNav === "prev" ? -1 : 1), true);
        return;
      }
      const dot = target.closest<HTMLElement>("[data-vk-go]");
      if (dot) {
        const figure = dot.closest<HTMLElement>("figure[data-vk]");
        if (figure) show(figure, Number.parseInt(dot.dataset.vkGo ?? "0", 10), true);
        return;
      }
      const tab = target.closest<HTMLElement>("[data-vk-tab]");
      if (tab) {
        selectTab(tab);
        return;
      }
      const option = target.closest<HTMLButtonElement>("[data-vk-option]");
      if (option) answer(option);
    };

    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;

      if (target.matches("[data-vk-tab]")) {
        const tabs = Array.from(
          target.closest("[data-vk-tabs]")?.querySelectorAll<HTMLElement>("[data-vk-tab]") ?? []
        );
        const at = tabs.indexOf(target);
        const move = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (move && at >= 0) {
          event.preventDefault();
          const next = tabs[(at + move + tabs.length) % tabs.length];
          selectTab(next);
          next.focus();
        }
        return;
      }

      if (!target.closest(".vk__controls")) return;
      const figure = target.closest<HTMLElement>("figure[data-vk]");
      if (!figure) return;
      const current = activeStep(figure);
      const next =
        event.key === "ArrowRight"
          ? current + 1
          : event.key === "ArrowLeft"
            ? current - 1
            : event.key === "Home"
              ? 0
              : event.key === "End"
                ? stepCount(figure) - 1
                : null;
      if (next === null) return;
      event.preventDefault();
      show(figure, next, true);
    };

    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKey);
    return () => {
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKey);
      observer?.disconnect();
    };
  }, []);

  return null;
}
