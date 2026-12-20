"use client";

import { useEffect } from "react";

/**
 * Progressive enhancement for the three Tokenizers-section labs. Every panel is
 * already in the HTML the server sent, so this only swaps which one is visible
 * and keeps the live region honest for screen readers.
 */

const PIPELINE_STAGE_COUNT = 5;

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

/* --------------------------------------------------------------- pipeline */

function showPipelineStep(lab: HTMLElement, sampleId: string, stageIndex: number) {
  const panels = Array.from(
    lab.querySelectorAll<HTMLElement>("[data-tok-pipe-panel]")
  );
  const selected = panels.find(
    (panel) =>
      panel.dataset.sampleId === sampleId &&
      panel.dataset.stageIndex === String(stageIndex)
  );
  if (!selected) return;

  lab.dataset.activeSample = sampleId;
  lab.dataset.activeStage = String(stageIndex);
  panels.forEach((panel) => {
    panel.hidden = panel !== selected;
  });

  const sampleButtons = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-tok-pipe-sample]")
  );
  press(sampleButtons, (button) => button.dataset.tokPipeSample === sampleId);

  const railButtons = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-tok-pipe-stage]")
  );
  press(
    railButtons,
    (button) => button.dataset.tokPipeStage === String(stageIndex)
  );
  railButtons.forEach((button, index) => {
    button.dataset.state =
      index < stageIndex ? "done" : index === stageIndex ? "active" : "ahead";
  });

  // The rail is horizontally scrollable on narrow screens; keep the active
  // step in view without scrolling the page itself.
  railButtons[stageIndex]?.parentElement?.scrollIntoView({
    block: "nearest",
    inline: "nearest",
  });

  const activeSample = sampleButtons.find(
    (button) => button.dataset.tokPipeSample === sampleId
  );
  const summary = lab.querySelector<HTMLElement>(".tok-pipe__sample-summary");
  if (summary && activeSample?.dataset.summary) {
    summary.textContent = activeSample.dataset.summary;
  }

  lab
    .querySelectorAll<HTMLButtonElement>("[data-tok-pipe-nav]")
    .forEach((button) => {
      const isPrev = button.dataset.tokPipeNav === "prev";
      button.disabled = isPrev
        ? stageIndex === 0
        : stageIndex === PIPELINE_STAGE_COUNT - 1;
    });

  const sampleName =
    activeSample?.querySelector<HTMLElement>(".tok-pipe__sample-name")
      ?.textContent ?? "Selected input";
  const stageName =
    railButtons[stageIndex]?.querySelector<HTMLElement>(".tok-pipe__rail-name")
      ?.textContent ?? "stage";
  setStatus(
    lab,
    `${sampleName}. Stage ${stageIndex + 1} of ${PIPELINE_STAGE_COUNT}: ${stageName}.`
  );
}

function currentPipelineState(lab: HTMLElement): [string, number] {
  return [
    lab.dataset.activeSample ?? "",
    parsedIndex(lab.dataset.activeStage) ?? 0,
  ];
}

function handlePipelineClick(target: Element): boolean {
  const sampleButton = target.closest<HTMLButtonElement>(
    "[data-tok-pipe-sample]"
  );
  if (sampleButton) {
    const lab = sampleButton.closest<HTMLElement>("[data-tokenizer-pipeline]");
    if (lab) {
      // A new input restarts the walk, which is what a reader expects.
      showPipelineStep(lab, sampleButton.dataset.tokPipeSample ?? "", 0);
    }
    return true;
  }

  const railButton = target.closest<HTMLButtonElement>("[data-tok-pipe-stage]");
  if (railButton) {
    const lab = railButton.closest<HTMLElement>("[data-tokenizer-pipeline]");
    const index = parsedIndex(railButton.dataset.tokPipeStage);
    if (lab && index !== null) {
      showPipelineStep(lab, currentPipelineState(lab)[0], index);
    }
    return true;
  }

  const navButton = target.closest<HTMLButtonElement>("[data-tok-pipe-nav]");
  if (navButton) {
    const lab = navButton.closest<HTMLElement>("[data-tokenizer-pipeline]");
    if (lab) {
      const [sampleId, stageIndex] = currentPipelineState(lab);
      const step = navButton.dataset.tokPipeNav === "prev" ? -1 : 1;
      const next = Math.min(
        Math.max(stageIndex + step, 0),
        PIPELINE_STAGE_COUNT - 1
      );
      showPipelineStep(lab, sampleId, next);
    }
    return true;
  }

  return false;
}

function handlePipelineKey(event: KeyboardEvent, target: HTMLButtonElement) {
  if (!target.matches("[data-tok-pipe-stage]")) return;

  const lab = target.closest<HTMLElement>("[data-tokenizer-pipeline]");
  if (!lab) return;

  const buttons = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-tok-pipe-stage]")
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

  showPipelineStep(lab, currentPipelineState(lab)[0], next);
  buttons[next]?.focus();
}

/* ---------------------------------------------------------- normalization */

function showNormalizationPreset(lab: HTMLElement, presetId: string) {
  const panels = Array.from(
    lab.querySelectorAll<HTMLElement>("[data-norm-panel]")
  );
  const selected = panels.find((panel) => panel.dataset.presetId === presetId);
  if (!selected) return;

  lab.dataset.activePreset = presetId;
  panels.forEach((panel) => {
    panel.hidden = panel !== selected;
  });

  const buttons = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-norm-preset]")
  );
  press(buttons, (button) => button.dataset.normPreset === presetId);

  const title =
    selected.querySelector<HTMLElement>(".norm-lab__preset-title")
      ?.textContent ?? "selected normalizer";
  const rows = selected.querySelectorAll(".norm-lab__row").length;
  const lost = selected.querySelectorAll(
    '.norm-lab__row[data-verdict="destroyed"]'
  ).length;
  const unified = selected.querySelectorAll(
    '.norm-lab__row[data-verdict="unified"]'
  ).length;
  const many = (count: number) =>
    count === 1 ? `1 of ${rows} inputs` : `${count} of ${rows} inputs`;
  const outcome =
    lost > 0
      ? `${many(lost)} ${lost === 1 ? "loses" : "lose"} information.`
      : unified > 0
        ? `${many(unified)} ${unified === 1 ? "is" : "are"} rewritten, none destructively.`
        : `All ${rows} inputs pass through unchanged.`;
  setStatus(lab, `Normalizer: ${title}. ${outcome}`);
}

/* -------------------------------------------------------- token boundary */

function showBoundaryVariant(lab: HTMLElement, variantId: string) {
  const panels = Array.from(
    lab.querySelectorAll<HTMLElement>("[data-bound-panel]")
  );
  const selected = panels.find((panel) => panel.dataset.variantId === variantId);
  if (!selected) return;

  lab.dataset.activeVariant = variantId;
  lab.dataset.activeFrequency = selected.dataset.frequency ?? "common";
  panels.forEach((panel) => {
    panel.hidden = panel !== selected;
  });

  const buttons = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-bound-variant]")
  );
  press(buttons, (button) => button.dataset.boundVariant === variantId);

  const spoken =
    selected.querySelector<HTMLElement>(".bound-lab__spoken")?.textContent ??
    "selected input";
  const verdict =
    selected.querySelector<HTMLElement>(".bound-lab__verdict")?.textContent ??
    "";
  setStatus(lab, `${spoken}. ${verdict}.`);
}

/* ----------------------------------------------------------------- mount */

export function TokenizerAnatomyLabsEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const pipelines = Array.from(
      root.querySelectorAll<HTMLElement>("[data-tokenizer-pipeline]")
    );
    const normalizers = Array.from(
      root.querySelectorAll<HTMLElement>("[data-normalization-lab]")
    );
    const boundaries = Array.from(
      root.querySelectorAll<HTMLElement>("[data-token-boundary-lab]")
    );
    if (
      pipelines.length === 0 &&
      normalizers.length === 0 &&
      boundaries.length === 0
    ) {
      return;
    }

    pipelines.forEach((lab) => {
      lab.dataset.enhanced = "true";
      const [sampleId, stageIndex] = currentPipelineState(lab);
      showPipelineStep(lab, sampleId, stageIndex);
    });
    normalizers.forEach((lab) => {
      lab.dataset.enhanced = "true";
      showNormalizationPreset(lab, lab.dataset.activePreset ?? "");
    });
    boundaries.forEach((lab) => {
      lab.dataset.enhanced = "true";
      showBoundaryVariant(lab, lab.dataset.activeVariant ?? "");
    });

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !root.contains(target)) return;

      if (handlePipelineClick(target)) return;

      const presetButton = target.closest<HTMLButtonElement>(
        "[data-norm-preset]"
      );
      if (presetButton) {
        const lab = presetButton.closest<HTMLElement>("[data-normalization-lab]");
        if (lab) {
          showNormalizationPreset(lab, presetButton.dataset.normPreset ?? "");
        }
        return;
      }

      const variantButton = target.closest<HTMLButtonElement>(
        "[data-bound-variant]"
      );
      if (!variantButton) return;
      const lab = variantButton.closest<HTMLElement>("[data-token-boundary-lab]");
      if (lab) showBoundaryVariant(lab, variantButton.dataset.boundVariant ?? "");
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
        return;
      }
      const target = event.target;
      if (!(target instanceof HTMLButtonElement)) return;
      handlePipelineKey(event, target);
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
