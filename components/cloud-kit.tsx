"use client";

import { useEffect } from "react";

/**
 * Progressive enhancement for the cloud kit (lib/lesson-blocks/cloud-kit).
 * Everything is already rendered on the server; this grades exam-style
 * questions and switches the capacity lab's strategy. Renders nothing and
 * attaches one delegated listener.
 */

const WORDS = ["", "one", "two", "three"];

function options(question: HTMLElement): HTMLButtonElement[] {
  return Array.from(question.querySelectorAll<HTMLButtonElement>("[data-ck-option]"));
}

function choose(question: HTMLElement): number {
  return Number.parseInt(question.dataset.ckChoose ?? "1", 10) || 1;
}

function letter(button: HTMLButtonElement): string {
  return String.fromCharCode(65 + Number(button.dataset.ckOption ?? 0));
}

function setStatus(question: HTMLElement, message: string) {
  const status = question.querySelector<HTMLElement>(".ck-q__status");
  if (status) status.textContent = message;
}

function grade(question: HTMLElement) {
  const all = options(question);
  const picked = all.filter((b) => b.getAttribute("aria-pressed") === "true");
  const correct = all.filter((b) => b.dataset.ckCorrect === "true");
  const right =
    picked.length === correct.length &&
    picked.every((b) => b.dataset.ckCorrect === "true");

  question.dataset.ckState = "done";
  question.dataset.ckResult = right ? "right" : "wrong";
  all.forEach((b) => b.setAttribute("aria-disabled", "true"));
  const check = question.querySelector<HTMLButtonElement>("[data-ck-check]");
  if (check) check.disabled = true;

  const answer = correct.map(letter).join(" and ");
  if (right) {
    setStatus(question, correct.length > 1 ? `Correct: ${answer}.` : "Correct.");
  } else if (correct.length > 1) {
    setStatus(
      question,
      `Not quite. The answer is ${answer}. Multiple-response questions give no partial credit.`
    );
  } else {
    setStatus(question, `Not quite. The answer is ${answer}.`);
  }

  if (right) {
    question.removeAttribute("data-ck-pop");
    void question.offsetWidth;
    question.setAttribute("data-ck-pop", "");
  }
}

function reset(question: HTMLElement) {
  question.dataset.ckState = "open";
  delete question.dataset.ckResult;
  question.removeAttribute("data-ck-pop");
  options(question).forEach((b) => {
    b.setAttribute("aria-pressed", "false");
    b.removeAttribute("aria-disabled");
  });
  const check = question.querySelector<HTMLButtonElement>("[data-ck-check]");
  if (check) {
    check.disabled = true;
    check.textContent = `Select ${WORDS[choose(question)] ?? choose(question)}`;
  }
  setStatus(question, "");
  options(question)[0]?.focus();
}

function pickOption(question: HTMLElement, button: HTMLButtonElement) {
  if (question.dataset.ckState === "done") return;
  const need = choose(question);

  if (need === 1) {
    button.setAttribute("aria-pressed", "true");
    grade(question);
    return;
  }

  const pressed = button.getAttribute("aria-pressed") === "true";
  const count = options(question).filter(
    (b) => b.getAttribute("aria-pressed") === "true"
  ).length;
  if (!pressed && count >= need) {
    setStatus(question, `You can pick ${WORDS[need]}. Unselect one first.`);
    return;
  }
  button.setAttribute("aria-pressed", pressed ? "false" : "true");
  const now = count + (pressed ? -1 : 1);
  const check = question.querySelector<HTMLButtonElement>("[data-ck-check]");
  if (check) {
    check.disabled = now !== need;
    check.textContent =
      now === need ? "Check answer" : `Select ${WORDS[need - now] ?? need - now} more`;
  }
  setStatus(question, "");
}

function pickStrategy(lab: HTMLElement, k: number) {
  lab.dataset.ckActive = String(k);
  lab.querySelectorAll<HTMLButtonElement>("[data-ck-pick]").forEach((b) => {
    b.setAttribute("aria-pressed", b.dataset.ckPick === String(k) ? "true" : "false");
  });
  lab.querySelectorAll<HTMLElement>("li[data-ck-v]").forEach((col) => {
    const values = (col.dataset.ckV ?? "").split("|")[k];
    if (!values) return;
    const [s, i, u, c] = values.split(",");
    col.style.setProperty("--s", s);
    col.style.setProperty("--i", i);
    col.style.setProperty("--u", u);
    col.style.setProperty("--c", c);
  });
  lab.querySelectorAll<HTMLElement>("[data-ck-strategy]").forEach((note) => {
    note.toggleAttribute("data-ck-off", note.dataset.ckStrategy !== String(k));
  });
  lab.querySelectorAll<HTMLElement>("tr[data-ck-row]").forEach((row) => {
    if (row.dataset.ckRow === String(k)) row.setAttribute("aria-current", "true");
    else row.removeAttribute("aria-current");
  });
  const chart = lab.querySelector<HTMLElement>("[data-ck-labels]");
  const label = chart?.dataset.ckLabels?.split("|")[k];
  if (chart && label) {
    const base = chart.getAttribute("aria-label")?.split(". ")[0] ?? "";
    chart.setAttribute("aria-label", `${base}. ${label}`);
  }
}

export function CloudKitEnhancer() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const option = target.closest<HTMLButtonElement>("[data-ck-option]");
      if (option) {
        const question = option.closest<HTMLElement>("[data-ck='exam-question']");
        if (question) pickOption(question, option);
        return;
      }
      const check = target.closest<HTMLButtonElement>("[data-ck-check]");
      if (check) {
        const question = check.closest<HTMLElement>("[data-ck='exam-question']");
        if (question && !check.disabled) grade(question);
        return;
      }
      const retry = target.closest<HTMLButtonElement>("[data-ck-retry]");
      if (retry) {
        const question = retry.closest<HTMLElement>("[data-ck='exam-question']");
        if (question) reset(question);
        return;
      }
      const pick = target.closest<HTMLButtonElement>("[data-ck-pick]");
      if (pick) {
        const lab = pick.closest<HTMLElement>("[data-ck='capacity-lab']");
        if (lab) pickStrategy(lab, Number(pick.dataset.ckPick ?? 0));
      }
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
    };
  }, []);

  return null;
}
