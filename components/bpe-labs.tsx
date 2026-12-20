"use client";

import { useEffect } from "react";

/**
 * Progressive enhancement for the three Byte Pair Encoding labs. Every panel is
 * already in the HTML the server sent, so this only decides which one is
 * visible and keeps the live region honest for screen readers.
 */

function parsedIndex(value: string | undefined): number | null {
  if (value === undefined) return null;
  const index = Number.parseInt(value, 10);
  return Number.isInteger(index) && index >= 0 ? index : null;
}

function setStatus(lab: HTMLElement, copy: string) {
  const status = lab.querySelector<HTMLElement>(".tok-lab__status");
  if (status) status.textContent = copy;
}

function press(buttons: HTMLButtonElement[], match: (button: HTMLButtonElement) => boolean) {
  buttons.forEach((button) => {
    button.setAttribute("aria-pressed", String(match(button)));
  });
}

function textOf(scope: ParentNode, selector: string, fallback: string): string {
  return scope.querySelector<HTMLElement>(selector)?.textContent?.trim() || fallback;
}

/* ---------------------------------------------------------------- trainer */

function showTrainerStep(lab: HTMLElement, stepIndex: number) {
  const panels = Array.from(
    lab.querySelectorAll<HTMLElement>("[data-bpe-train-panel]")
  );
  const selected = panels.find(
    (panel) => panel.dataset.stepIndex === String(stepIndex)
  );
  if (!selected) return;

  lab.dataset.activeStep = String(stepIndex);
  panels.forEach((panel) => {
    panel.hidden = panel !== selected;
  });

  const railButtons = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-bpe-train-step]")
  );
  press(railButtons, (button) => button.dataset.bpeTrainStep === String(stepIndex));
  railButtons.forEach((button, index) => {
    button.dataset.state =
      index < stepIndex ? "done" : index === stepIndex ? "active" : "ahead";
  });

  // The rail scrolls sideways on narrow screens; keep the active step in view
  // without scrolling the page itself.
  railButtons[stepIndex]?.parentElement?.scrollIntoView({
    block: "nearest",
    inline: "nearest",
  });

  const last = railButtons.length - 1;
  lab
    .querySelectorAll<HTMLButtonElement>("[data-bpe-train-nav]")
    .forEach((button) => {
      const isPrev = button.dataset.bpeTrainNav === "prev";
      button.disabled = isPrev ? stepIndex === 0 : stepIndex === last;
    });

  const stage = textOf(selected, ".tok-lab__eyebrow", "Step");
  const headline = textOf(selected, ".bpe-train__headline", "");
  setStatus(lab, `${stage}. ${headline}.`);
}

function handleTrainerClick(target: Element): boolean {
  const railButton = target.closest<HTMLButtonElement>("[data-bpe-train-step]");
  if (railButton) {
    const lab = railButton.closest<HTMLElement>("[data-bpe-trainer]");
    const index = parsedIndex(railButton.dataset.bpeTrainStep);
    if (lab && index !== null) showTrainerStep(lab, index);
    return true;
  }

  const navButton = target.closest<HTMLButtonElement>("[data-bpe-train-nav]");
  if (navButton) {
    const lab = navButton.closest<HTMLElement>("[data-bpe-trainer]");
    if (lab) {
      const count = parsedIndex(lab.dataset.stepCount) ?? 1;
      const current = parsedIndex(lab.dataset.activeStep) ?? 0;
      const step = navButton.dataset.bpeTrainNav === "prev" ? -1 : 1;
      showTrainerStep(lab, Math.min(Math.max(current + step, 0), count - 1));
    }
    return true;
  }

  return false;
}

function handleTrainerKey(event: KeyboardEvent, target: HTMLButtonElement) {
  if (!target.matches("[data-bpe-train-step]")) return;

  const lab = target.closest<HTMLElement>("[data-bpe-trainer]");
  if (!lab) return;

  const buttons = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-bpe-train-step]")
  );
  const current = buttons.indexOf(target);
  if (current < 0) return;

  event.preventDefault();
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? buttons.length - 1
        : event.key === "ArrowRight"
          ? (current + 1) % buttons.length
          : (current - 1 + buttons.length) % buttons.length;

  showTrainerStep(lab, next);
  buttons[next]?.focus();
}

/* ---------------------------------------------------------------- encoder */

function showEncoderWord(lab: HTMLElement, wordId: string) {
  const panels = Array.from(
    lab.querySelectorAll<HTMLElement>("[data-bpe-run-panel]")
  );
  const selected = panels.find((panel) => panel.dataset.wordId === wordId);
  if (!selected) return;

  lab.dataset.activeWord = wordId;
  panels.forEach((panel) => {
    panel.hidden = panel !== selected;
  });

  const buttons = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-bpe-run-word]")
  );
  press(buttons, (button) => button.dataset.bpeRunWord === wordId);

  const spoken = textOf(selected, ".bpe-run__spoken", "Selected word");
  const fired = selected.querySelectorAll(
    '.bpe-run__row[data-fired="true"]'
  ).length;
  const tokens = selected.querySelectorAll(
    ".bpe-run__result .bpe-pieces > li"
  ).length;
  const rules =
    fired === 0
      ? "No rule applies"
      : fired === 1
        ? "1 rule applies"
        : `${fired} rules apply`;
  const ends = tokens === 1 ? "1 token" : `${tokens} tokens`;
  setStatus(lab, `${spoken}. ${rules}, and it ends as ${ends}.`);
}

/* ------------------------------------------------------------------ bytes */

function showByteSample(lab: HTMLElement, sampleId: string) {
  const panels = Array.from(
    lab.querySelectorAll<HTMLElement>("[data-bpe-bytes-panel]")
  );
  const selected = panels.find((panel) => panel.dataset.sampleId === sampleId);
  if (!selected) return;

  lab.dataset.activeSample = sampleId;
  panels.forEach((panel) => {
    panel.hidden = panel !== selected;
  });

  const buttons = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-bpe-bytes-sample]")
  );
  press(buttons, (button) => button.dataset.bpeBytesSample === sampleId);

  const spoken = textOf(selected, ".bpe-bytes__spoken", "Selected input");
  const tally = textOf(selected, ".bpe-bytes__tally", "");
  setStatus(lab, `${spoken}. ${tally}.`);
}

/* ------------------------------------------------------------------ mount */

export function BpeLabsEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const trainers = Array.from(
      root.querySelectorAll<HTMLElement>("[data-bpe-trainer]")
    );
    const encoders = Array.from(
      root.querySelectorAll<HTMLElement>("[data-bpe-encoder]")
    );
    const byteLabs = Array.from(
      root.querySelectorAll<HTMLElement>("[data-bpe-bytes]")
    );
    if (
      trainers.length === 0 &&
      encoders.length === 0 &&
      byteLabs.length === 0
    ) {
      return;
    }

    trainers.forEach((lab) => {
      lab.dataset.enhanced = "true";
      showTrainerStep(lab, parsedIndex(lab.dataset.activeStep) ?? 0);
    });
    encoders.forEach((lab) => {
      lab.dataset.enhanced = "true";
      showEncoderWord(lab, lab.dataset.activeWord ?? "");
    });
    byteLabs.forEach((lab) => {
      lab.dataset.enhanced = "true";
      showByteSample(lab, lab.dataset.activeSample ?? "");
    });

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !root.contains(target)) return;

      if (handleTrainerClick(target)) return;

      const wordButton = target.closest<HTMLButtonElement>("[data-bpe-run-word]");
      if (wordButton) {
        const lab = wordButton.closest<HTMLElement>("[data-bpe-encoder]");
        if (lab) showEncoderWord(lab, wordButton.dataset.bpeRunWord ?? "");
        return;
      }

      const sampleButton = target.closest<HTMLButtonElement>(
        "[data-bpe-bytes-sample]"
      );
      if (!sampleButton) return;
      const lab = sampleButton.closest<HTMLElement>("[data-bpe-bytes]");
      if (lab) showByteSample(lab, sampleButton.dataset.bpeBytesSample ?? "");
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
        return;
      }
      const target = event.target;
      if (!(target instanceof HTMLButtonElement)) return;
      handleTrainerKey(event, target);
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
