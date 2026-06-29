"use client";

import { useEffect } from "react";

const CONFETTI_COLORS = [
  "#e0875c",
  "#2f7e63",
  "#f2c14e",
  "#6c8ebf",
  "#b85c7a",
];

export function LessonCheckEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const button = target.closest<HTMLButtonElement>(
        ".lesson-check__option"
      );
      if (!button || !root.contains(button)) return;

      const check = button.closest<HTMLElement>(".lesson-check");
      if (!check) return;

      const selected = button.dataset.optionId;
      const correct = check.dataset.correctOptionId;
      const isCorrect = selected === correct;

      check.dataset.answered = "true";
      check.dataset.correct = String(isCorrect);

      check
        .querySelectorAll<HTMLButtonElement>(".lesson-check__option")
        .forEach((option) => {
          const selectedOption = option === button;
          const correctOption = option.dataset.optionId === correct;
          option.dataset.selected = String(selectedOption);
          option.dataset.correct = String(correctOption);
          option.setAttribute("aria-pressed", String(selectedOption));
        });

      showFeedback(check, button, isCorrect);
      if (isCorrect) blowConfetti(check);
    };

    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, []);

  return null;
}

function showFeedback(
  check: HTMLElement,
  button: HTMLButtonElement,
  correct: boolean
) {
  const feedback = check.querySelector<HTMLElement>(
    ".lesson-check__feedback"
  );
  if (!feedback) return;

  const title = feedback.querySelector<HTMLElement>(
    ".lesson-check__feedback-title"
  );
  const body = feedback.querySelector<HTMLElement>(
    ".lesson-check__feedback-body"
  );

  const selectedFeedback = button.dataset.feedback?.trim();
  const explanation = check.dataset.explanation?.trim();
  const success = check.dataset.success?.trim();

  if (title) title.textContent = correct ? "Correct" : "Not quite yet";
  if (body) {
    body.textContent = correct
      ? success || "Correct. You have the pattern."
      : [selectedFeedback, explanation]
          .filter((part): part is string => Boolean(part))
          .join(" ");
  }

  feedback.hidden = false;
}

function blowConfetti(check: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const burst = check.querySelector<HTMLElement>(".lesson-check__confetti");
  if (!burst) return;

  const fragment = document.createDocumentFragment();

  for (let index = 0; index < 18; index += 1) {
    const piece = document.createElement("span");
    const angle = (Math.PI * 2 * index) / 18;
    const distance = 42 + Math.random() * 54;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance - 24;

    piece.style.setProperty("--x", `${x.toFixed(1)}px`);
    piece.style.setProperty("--y", `${y.toFixed(1)}px`);
    piece.style.setProperty("--r", `${Math.round(Math.random() * 260)}deg`);
    piece.style.setProperty("--delay", `${index * 8}ms`);
    piece.style.setProperty(
      "--color",
      CONFETTI_COLORS[index % CONFETTI_COLORS.length]
    );
    fragment.append(piece);
  }

  burst.replaceChildren(fragment);
  check.dataset.celebrating = "true";

  window.setTimeout(() => {
    burst.replaceChildren();
    delete check.dataset.celebrating;
  }, 900);
}
