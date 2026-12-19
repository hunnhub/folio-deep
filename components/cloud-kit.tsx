"use client";

import { useEffect } from "react";
import { recordMisses } from "@/components/review/study-store";
import { lessonQuestionId } from "@/lib/question-ids";

/**
 * Progressive enhancement for the cloud kit (lib/lesson-blocks/cloud-kit).
 * Everything is already rendered on the server; this grades exam-style
 * questions, turns the cards of a question deck, and switches the capacity
 * lab's strategy. Renders nothing and attaches one delegated listener.
 */

const WORDS = ["", "one", "two", "three"];

/** Set while a lesson of a guide with a mistake bank is open. */
let study: { course: string; lesson: string } | null = null;

/** A first answer that is wrong goes to the mistake bank, with a word to say so. */
function bankFirstAnswer(question: HTMLElement, right: boolean) {
  if (question.hasAttribute("data-ck-tried")) return;
  question.setAttribute("data-ck-tried", "");
  const hash = question.dataset.ckQid;
  if (right || !study || !hash) return;
  recordMisses(study.course, [
    { id: lessonQuestionId(study.lesson, hash), lesson: study.lesson, from: "lesson" },
  ]);
  const status = question.querySelector<HTMLElement>(".ck-q__status");
  if (status) {
    const note = document.createElement("span");
    note.className = "ck-q__banked";
    note.textContent = " Saved to your mistake bank for tomorrow.";
    status.append(note);
  }
}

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
  bankFirstAnswer(question, right);
  deckAnswered(question);
}

function reset(question: HTMLElement, focus = true) {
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
  if (focus) options(question)[0]?.focus();
  deckAnswered(question);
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

/* ── The deck: a run of questions shown one card at a time ─────────────── */

const LEAVE_MS = 380;

function deckParts(deck: HTMLElement) {
  const stage = deck.querySelector<HTMLElement>(".ck-deck__stage");
  const cards = Array.from(
    deck.querySelectorAll<HTMLElement>(".ck-deck__stage > [data-ck-card]")
  );
  const end = deck.querySelector<HTMLElement>(".ck-deck__stage > [data-ck-end]");
  return { stage, cards, end };
}

/** Index of the card on top, or -1 when the score card is showing. */
function deckAt(deck: HTMLElement): number {
  const at = deck.dataset.ckAt ?? "0";
  return at === "end" ? -1 : Number.parseInt(at, 10) || 0;
}

/** Unlock and label everything that depends on which cards are answered. */
function deckSync(deck: HTMLElement) {
  const { cards } = deckParts(deck);
  const at = deckAt(deck);
  const total = cards.length;
  const done = (card?: HTMLElement) => card?.dataset.ckState === "done";
  // A card is reachable once every card before it has been answered.
  let reach = 0;
  while (reach < total - 1 && done(cards[reach])) reach += 1;
  const allDone = cards.every((card) => done(card));

  deck.querySelectorAll<HTMLButtonElement>(".ck-deck__dot").forEach((dot, i) => {
    dot.disabled = i > reach && !allDone;
    const card = cards[i];
    if (done(card)) dot.dataset.ckResult = card.dataset.ckResult ?? "";
    else delete dot.dataset.ckResult;
    if (i === at) dot.setAttribute("aria-current", "step");
    else dot.removeAttribute("aria-current");
  });

  const n = deck.querySelector<HTMLElement>("[data-ck-deck-n]");
  if (n) n.textContent = at < 0 ? String(total) : String(at + 1);
  deck.toggleAttribute("data-ck-finished", at < 0);

  const prev = deck.querySelector<HTMLButtonElement>("[data-ck-deck-prev]");
  const next = deck.querySelector<HTMLButtonElement>("[data-ck-deck-next]");
  if (prev) prev.disabled = at === 0;
  if (next) {
    const current = at >= 0 ? cards[at] : undefined;
    next.disabled = at < 0 || !done(current);
    next.textContent = at === total - 1 ? "See your score" : "Next question";
  }
  deck.toggleAttribute("data-ck-ready", at >= 0 && done(cards[at]));
  deck.dataset.ckLeft = String(at < 0 ? 0 : Math.min(2, total - 1 - at));
}

function deckScore(deck: HTMLElement) {
  const { cards } = deckParts(deck);
  const right = cards.filter((card) => card.dataset.ckResult === "right").length;
  const score = deck.querySelector<HTMLElement>("[data-ck-deck-score]");
  if (score) score.textContent = String(right);
  const line = deck.querySelector<HTMLElement>("[data-ck-deck-line]");
  if (line) {
    line.textContent =
      right === cards.length
        ? "All right. You can move on."
        : right === 0
          ? "Read each explanation again, then go through them once more."
          : "Open the ones you missed and read why the answer is right.";
  }
  cards.forEach((card, i) => {
    const mark = deck.querySelector<HTMLElement>(`[data-ck-deck-mark="${i}"]`);
    if (mark) mark.dataset.ckResult = card.dataset.ckResult ?? "";
  });
  deck.dataset.ckScore = right === cards.length ? "all" : "some";
}

/** Swap the card on top, animating the stage height and both cards. */
function deckShow(deck: HTMLElement, to: number | "end", dir: "next" | "prev") {
  const { stage, cards, end } = deckParts(deck);
  if (!stage) return;
  const at = deckAt(deck);
  const from = at < 0 ? end : cards[at];
  const target = to === "end" ? end : cards[to];
  if (!target || target === from) return;
  if (to === "end") deckScore(deck);

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const startHeight = stage.getBoundingClientRect().height;

  if (from) {
    from.removeAttribute("data-ck-entering");
    from.setAttribute("data-ck-leaving", dir);
  }
  target.removeAttribute("data-ck-off");
  target.removeAttribute("data-ck-leaving");
  target.setAttribute("data-ck-entering", dir);
  deck.dataset.ckAt = to === "end" ? "end" : String(to);
  deckSync(deck);

  if (!reduce) {
    stage.style.height = "";
    const endHeight = stage.getBoundingClientRect().height;
    stage.style.height = `${startHeight}px`;
    void stage.offsetHeight;
    stage.style.height = `${endHeight}px`;
  }

  window.setTimeout(
    () => {
      if (from && deck.dataset.ckAt !== from.dataset.ckCard) {
        from.setAttribute("data-ck-off", "");
        from.removeAttribute("data-ck-leaving");
      }
      target.removeAttribute("data-ck-entering");
      stage.style.height = "";
    },
    reduce ? 0 : LEAVE_MS
  );

  target.focus({ preventScroll: true });
  const top = deck.getBoundingClientRect().top;
  if (top < 0 || top > window.innerHeight * 0.6) {
    deck.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
}

/** Called whenever a question is graded or reset. */
function deckAnswered(question: HTMLElement) {
  const deck = question.closest<HTMLElement>("[data-ck='deck']");
  if (deck) deckSync(deck);
}

function deckClick(deck: HTMLElement, target: HTMLElement): boolean {
  const total = deckParts(deck).cards.length;
  const at = deckAt(deck);
  if (target.closest("[data-ck-deck-next]")) {
    deckShow(deck, at >= total - 1 ? "end" : at + 1, "next");
    return true;
  }
  if (target.closest("[data-ck-deck-prev]")) {
    deckShow(deck, at < 0 ? total - 1 : at - 1, "prev");
    return true;
  }
  const go = target.closest<HTMLElement>("[data-ck-deck-go]");
  if (go && !(go as HTMLButtonElement).disabled) {
    const i = Number(go.dataset.ckDeckGo ?? 0);
    deckShow(deck, i, at < 0 || i < at ? "prev" : "next");
    return true;
  }
  if (target.closest("[data-ck-deck-restart]")) {
    deckParts(deck).cards.forEach((card) => reset(card, false));
    deckShow(deck, 0, "prev");
    return true;
  }
  return false;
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

export function CloudKitEnhancer({
  bank = null,
}: {
  /** Where missed questions are saved; null for guides without a mistake bank. */
  bank?: { course: string; lesson: string } | null;
} = {}) {
  const course = bank?.course;
  const lesson = bank?.lesson;
  useEffect(() => {
    study = course && lesson ? { course, lesson } : null;
    return () => {
      study = null;
    };
  }, [course, lesson]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const deck = target.closest<HTMLElement>("[data-ck='deck']");
      if (deck && deckClick(deck, target)) return;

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
