"use client";

import { useEffect } from "react";
import {
  canUseSpeechSynthesis,
  expandGermanNumberTokens,
  normalizeSpeech,
  speechSimilarity,
  speechWords,
  speakGermanText,
  splitSpeechText,
  type SpeakGermanController,
} from "@/lib/german-speech";

type RecognitionAlternativeLike = {
  transcript?: string;
};

type RecognitionResultLike = {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: RecognitionAlternativeLike | undefined;
};

type RecognitionResultListLike = {
  readonly length: number;
  [index: number]: RecognitionResultLike | undefined;
};

type RecognitionEventLike = {
  results: RecognitionResultListLike;
};

type RecognitionErrorEventLike = {
  error: string;
};

type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onend: (() => void) | null;
  onerror: ((event: RecognitionErrorEventLike) => void) | null;
  onresult: ((event: RecognitionEventLike) => void) | null;
  abort(): void;
  start(): void;
  stop(): void;
};

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

type VoiceAction = "speak" | "slow" | "dictate" | "hide" | "show";

const SUCCESS_THRESHOLD = 0.8;
const HIDDEN_STORAGE_PREFIX = "learn:voice-practice:hidden";

export function PronunciationPracticeEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    let activeRecognition: BrowserSpeechRecognition | null = null;
    let activeRecognitionCard: HTMLElement | null = null;
    let activeSpeech: SpeakGermanController | null = null;
    let activeSpeechCard: HTMLElement | null = null;
    let activeSpeechCleanup: (() => void) | null = null;

    const stopActiveRecognition = () => {
      activeRecognition?.abort();
      if (activeRecognitionCard?.dataset.voiceState === "listening") {
        activeRecognitionCard.dataset.voiceState = "idle";
        setActiveButton(activeRecognitionCard, null);
      }
      activeRecognition = null;
      activeRecognitionCard = null;
    };

    const stopActiveSpeech = () => {
      activeSpeech?.cancel();
      activeSpeechCleanup?.();
      if (activeSpeechCard?.dataset.voiceState === "speaking") {
        activeSpeechCard.dataset.voiceState = "idle";
        setActiveButton(activeSpeechCard, null);
      }
      activeSpeech = null;
      activeSpeechCard = null;
      activeSpeechCleanup = null;
    };

    prepareCards(root);

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const button = target.closest<HTMLButtonElement>(
        ".voice-practice [data-voice-action]"
      );
      if (!button || !root.contains(button) || button.disabled) return;

      const action = button.dataset.voiceAction as VoiceAction | undefined;
      const card = button.closest<HTMLElement>(".voice-practice");
      if (!action || !card) return;

      if (action === "hide") {
        stopActiveRecognition();
        stopActiveSpeech();
        setCardHidden(card, true);
        return;
      }

      if (action === "show") {
        setCardHidden(card, false);
        return;
      }

      if (action === "dictate") {
        stopActiveSpeech();
        startDictation(card, {
          setActive(recognition) {
            activeRecognition = recognition;
            activeRecognitionCard = card;
          },
          stopActiveRecognition,
        });
        return;
      }

      stopActiveRecognition();
      stopActiveSpeech();
      playCard(card, action === "slow" ? 0.68 : 0.88, {
        setActive(controller, cleanup) {
          activeSpeech = controller;
          activeSpeechCard = card;
          activeSpeechCleanup = cleanup;
        },
        clearActive(controller) {
          if (activeSpeech !== controller) return;
          activeSpeech = null;
          activeSpeechCard = null;
          activeSpeechCleanup = null;
        },
      });
    };

    root.addEventListener("click", onClick);

    return () => {
      root.removeEventListener("click", onClick);
      stopActiveRecognition();
      stopActiveSpeech();
    };
  }, []);

  return null;
}

function prepareCards(root: HTMLElement) {
  const cards = [...root.querySelectorAll<HTMLElement>(".voice-practice")];

  if (!canUseSpeechSynthesis()) {
    cards.forEach((card) => card.remove());
    return;
  }

  const canDictate = Boolean(getRecognitionConstructor());

  cards.forEach((card) => {
    wrapTargetText(card);
    card.dataset.voiceReady = "true";
    card.dataset.voiceSpeechSupported = "true";
    card.dataset.voiceDictationSupported = String(canDictate);
    setCardHidden(card, readCardHidden(card));
    clearFeedback(card);
    clearHeard(card);

    if (canDictate) {
      setStatus(card, "Ready for listening and speaking practice.");
    } else {
      removeAction(card, "dictate");
      setStatus(card, "Ready for listening practice.");
    }
  });
}

function removeAction(card: HTMLElement, action: VoiceAction) {
  card
    .querySelector<HTMLButtonElement>(
      `.voice-practice__button[data-voice-action="${action}"]`
    )
    ?.remove();
}

function readCardHidden(card: HTMLElement) {
  const key = cardStorageKey(card);
  if (!key) return false;

  try {
    return window.localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

function setCardHidden(card: HTMLElement, hidden: boolean) {
  const panel = card.querySelector<HTMLElement>(".voice-practice__hidden");
  const hideButton = card.querySelector<HTMLButtonElement>(
    '.voice-practice__hide[data-voice-action="hide"]'
  );

  if (hidden) {
    card.dataset.voiceHidden = "true";
    card.dataset.voiceState = "idle";
    setActiveButton(card, null);
    resetWordHighlight(card);
  } else {
    delete card.dataset.voiceHidden;
  }

  if (panel) panel.hidden = !hidden;
  hideButton?.setAttribute("aria-expanded", String(!hidden));
  storeCardHidden(card, hidden);
}

function storeCardHidden(card: HTMLElement, hidden: boolean) {
  const key = cardStorageKey(card);
  if (!key) return;

  try {
    if (hidden) {
      window.localStorage.setItem(key, "true");
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    /* Visibility still works for this page load without storage. */
  }
}

function cardStorageKey(card: HTMLElement) {
  const id = card.dataset.voiceId;
  if (!id) return null;

  return `${HIDDEN_STORAGE_PREFIX}:${window.location.pathname}:${id}`;
}

function wrapTargetText(card: HTMLElement) {
  const target = card.querySelector<HTMLElement>(".voice-practice__target");
  if (!target || target.dataset.voiceWrapped === "true") return;

  const source = target.textContent ?? "";
  const fragment = document.createDocumentFragment();

  splitSpeechText(source).forEach((token) => {
    const span = document.createElement("span");
    span.textContent = token.value;
    span.className = token.isWord
      ? "voice-practice__word"
      : "voice-practice__punctuation";
    span.dataset.voiceStart = String(token.start);
    span.dataset.voiceEnd = String(token.end);
    fragment.append(span);
  });

  target.replaceChildren(fragment);
  target.dataset.voiceWrapped = "true";
}

function playCard(
  card: HTMLElement,
  rate: number,
  controls: {
    clearActive(controller: SpeakGermanController): void;
    setActive(controller: SpeakGermanController, cleanup: () => void): void;
  }
) {
  const text = card.dataset.voiceText?.trim();
  if (!text) return;

  clearFeedback(card);
  resetWordHighlight(card);
  card.dataset.voiceState = "speaking";
  delete card.dataset.voiceResult;
  setActiveButton(card, rate < 0.8 ? "slow" : "speak");
  setStatus(card, rate < 0.8 ? "Playing slowly..." : "Playing German voice...");

  let cleanupHighlight: (() => void) | null = startTimedWordHighlight(
    card,
    text,
    rate
  );
  let controller: SpeakGermanController | null = null;

  controller = speakGermanText(text, {
    lang: card.dataset.voiceLang || "de-DE",
    rate,
    onBoundary(boundary) {
      if (boundary.charIndex < 0) return;
      cleanupHighlight?.();
      cleanupHighlight = null;
      highlightWordAt(card, boundary.charIndex);
    },
    onEnd() {
      cleanupHighlight?.();
      cleanupHighlight = null;
      markAllWordsSpoken(card);
      card.dataset.voiceState = "idle";
      setActiveButton(card, null);
      setStatus(card, "Now try saying it aloud.");
      if (controller) controls.clearActive(controller);
    },
    onError() {
      cleanupHighlight?.();
      cleanupHighlight = null;
      resetWordHighlight(card);
      card.dataset.voiceState = "idle";
      setActiveButton(card, null);
      setStatus(card, "The browser could not play this pronunciation.");
      if (controller) controls.clearActive(controller);
    },
  });

  if (!controller) {
    cleanupHighlight?.();
    resetWordHighlight(card);
    card.dataset.voiceState = "idle";
    setActiveButton(card, null);
    return;
  }

  controls.setActive(controller, () => {
    cleanupHighlight?.();
    resetWordHighlight(card);
  });
}

function startDictation(
  card: HTMLElement,
  controls: {
    setActive(recognition: BrowserSpeechRecognition): void;
    stopActiveRecognition(): void;
  }
) {
  const Recognition = getRecognitionConstructor();
  if (!Recognition) return;

  controls.stopActiveRecognition();

  const recognition = new Recognition();
  recognition.lang = card.dataset.voiceLang || "de-DE";
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  let lastHeard = "";
  let lastScore = 0;
  let matched = false;

  recognition.onresult = (event) => {
    const heard = transcriptFromResults(event.results);
    if (!heard) return;

    lastHeard = heard;
    lastScore = bestScoreForCard(card, heard);
    setHeard(card, heard);
    card.dataset.voiceScore = String(Math.round(lastScore * 100));

    if (lastScore >= SUCCESS_THRESHOLD) {
      matched = true;
      card.dataset.voiceResult = "success";
      setStatus(card, "Good match. Your pronunciation was understood.");
      showSpeechFeedback(card, heard, lastScore, true);
      if (hasFinalResult(event.results)) recognition.stop();
      return;
    }

    card.dataset.voiceResult = "listening";
    setStatus(card, "Listening...");
  };

  recognition.onerror = (event) => {
    card.dataset.voiceState = "idle";
    setActiveButton(card, null);
    setStatus(card, recognitionErrorMessage(event.error));
  };

  recognition.onend = () => {
    card.dataset.voiceState = matched ? "success" : "idle";
    setActiveButton(card, null);

    if (matched) {
      showSpeechFeedback(card, lastHeard, lastScore, true);
      window.setTimeout(() => {
        if (card.dataset.voiceState === "success") {
          card.dataset.voiceState = "idle";
        }
      }, 1300);
    } else if (lastHeard) {
      card.dataset.voiceResult = "retry";
      setStatus(card, "Try once more after listening again.");
      showSpeechFeedback(card, lastHeard, lastScore, false);
    } else {
      setStatus(card, "No speech heard. Try again.");
      clearFeedback(card);
    }
  };

  clearHeard(card);
  clearFeedback(card);
  resetWordHighlight(card);
  card.dataset.voiceState = "listening";
  delete card.dataset.voiceResult;
  setActiveButton(card, "dictate");
  setStatus(card, "Listening...");

  try {
    controls.setActive(recognition);
    recognition.start();
  } catch {
    card.dataset.voiceState = "idle";
    setActiveButton(card, null);
    setStatus(card, "The browser could not start dictation.");
  }
}

function getRecognitionConstructor(): BrowserSpeechRecognitionConstructor | null {
  const win = window as Window & {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  };

  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function transcriptFromResults(results: RecognitionResultListLike) {
  const parts: string[] = [];

  for (let index = 0; index < results.length; index += 1) {
    const result = results[index];
    const transcript = result?.[0]?.transcript?.trim();
    if (transcript) parts.push(transcript);
  }

  return parts.join(" ").replace(/\s+/g, " ").trim();
}

function hasFinalResult(results: RecognitionResultListLike) {
  for (let index = 0; index < results.length; index += 1) {
    if (results[index]?.isFinal) return true;
  }

  return false;
}

function bestScoreForCard(card: HTMLElement, heard: string) {
  return acceptedAnswers(card).reduce(
    (best, answer) => Math.max(best, speechSimilarity(answer, heard)),
    0
  );
}

function acceptedAnswers(card: HTMLElement) {
  const answers = new Set<string>();
  const target = card.dataset.voiceText?.trim();
  if (target) answers.add(target);

  try {
    const parsed = JSON.parse(card.dataset.voiceAccepted || "[]");
    if (Array.isArray(parsed)) {
      parsed.forEach((item) => {
        if (typeof item === "string" && item.trim()) answers.add(item.trim());
      });
    }
  } catch {
    /* invalid data falls back to the target text */
  }

  return [...answers];
}

function showSpeechFeedback(
  card: HTMLElement,
  heard: string,
  score: number,
  matched: boolean
) {
  const feedback = card.querySelector<HTMLElement>(
    ".voice-practice__feedback"
  );
  if (!feedback) return;

  const title = feedback.querySelector<HTMLElement>(
    ".voice-practice__feedback-title"
  );
  const body = feedback.querySelector<HTMLElement>(
    ".voice-practice__feedback-body"
  );
  const expected = feedback.querySelector<HTMLElement>(
    ".voice-practice__feedback-expected"
  );
  const heardContainer = feedback.querySelector<HTMLElement>(
    ".voice-practice__feedback-heard"
  );

  const percent = Math.round(score * 100);
  const target = card.dataset.voiceText ?? "";

  if (title) title.textContent = matched ? "Understood" : "Needs another try";
  if (body) {
    body.textContent = matched
      ? `Score ${percent}%. The browser understood the target phrase.`
      : `Score ${percent}%. Compare the target with what the browser heard.`;
  }

  if (expected) renderExpectedChips(expected, target, heard, matched);
  if (heardContainer) renderHeardChips(heardContainer, target, heard, matched);

  feedback.hidden = false;
}

function renderExpectedChips(
  container: HTMLElement,
  target: string,
  heard: string,
  matched: boolean
) {
  const heardCompact = normalizeSpeech(heard).replace(/\s+/g, "");
  container.replaceChildren(
    ...speechWords(target).map((word) => {
      const chip = document.createElement("span");
      const normalized = normalizeSpeech(word).replace(/\s+/g, "");
      chip.className = "voice-practice__feedback-chip";
      chip.dataset.match = String(
        matched || (normalized ? heardCompact.includes(normalized) : false)
      );
      chip.textContent = word;
      return chip;
    })
  );
}

function renderHeardChips(
  container: HTMLElement,
  target: string,
  heard: string,
  matched: boolean
) {
  const targetCompact = normalizeSpeech(target).replace(/\s+/g, "");
  const words = speechWords(expandGermanNumberTokens(heard));

  container.replaceChildren(
    ...(words.length > 0 ? words : ["No clear words"]).map((word) => {
      const chip = document.createElement("span");
      const normalized = normalizeSpeech(word).replace(/\s+/g, "");
      chip.className = "voice-practice__feedback-chip";
      chip.dataset.match = String(
        matched || (normalized ? targetCompact.includes(normalized) : false)
      );
      chip.textContent = word;
      return chip;
    })
  );
}

function clearFeedback(card: HTMLElement) {
  const feedback = card.querySelector<HTMLElement>(
    ".voice-practice__feedback"
  );
  if (!feedback) return;

  feedback.hidden = true;
  feedback
    .querySelectorAll<HTMLElement>(".voice-practice__feedback-chips")
    .forEach((node) => node.replaceChildren());
}

function targetWordSpans(card: HTMLElement) {
  return [
    ...card.querySelectorAll<HTMLElement>(".voice-practice__word"),
  ];
}

function highlightWordAt(card: HTMLElement, charIndex: number) {
  const words = targetWordSpans(card);
  let activeIndex = words.findIndex((word) => {
    const start = Number(word.dataset.voiceStart ?? "0");
    const end = Number(word.dataset.voiceEnd ?? "0");
    return charIndex >= start && charIndex < end;
  });

  if (activeIndex < 0) {
    activeIndex = words.findIndex(
      (word) => Number(word.dataset.voiceStart ?? "0") >= charIndex
    );
  }

  markActiveWord(words, activeIndex >= 0 ? activeIndex : words.length - 1);
}

function markActiveWord(words: HTMLElement[], activeIndex: number) {
  words.forEach((word, index) => {
    word.dataset.voiceActive = String(index === activeIndex);
    word.dataset.voiceSpoken = String(index < activeIndex);
  });
}

function markAllWordsSpoken(card: HTMLElement) {
  targetWordSpans(card).forEach((word) => {
    delete word.dataset.voiceActive;
    word.dataset.voiceSpoken = "true";
  });
}

function resetWordHighlight(card: HTMLElement) {
  targetWordSpans(card).forEach((word) => {
    delete word.dataset.voiceActive;
    delete word.dataset.voiceSpoken;
  });
}

function startTimedWordHighlight(card: HTMLElement, text: string, rate: number) {
  const words = targetWordSpans(card);
  if (words.length === 0) return null;

  let index = 0;
  markActiveWord(words, index);

  const duration = Math.max(900, text.length * (rate < 0.8 ? 105 : 72));
  const step = Math.max(180, duration / words.length);
  const interval = window.setInterval(() => {
    index += 1;
    if (index >= words.length) {
      window.clearInterval(interval);
      markAllWordsSpoken(card);
      return;
    }
    markActiveWord(words, index);
  }, step);

  return () => window.clearInterval(interval);
}

function setStatus(card: HTMLElement, message: string) {
  const status = card.querySelector<HTMLElement>(".voice-practice__status");
  if (status) status.textContent = message;
}

function setHeard(card: HTMLElement, heard: string) {
  const wrapper = card.querySelector<HTMLElement>(".voice-practice__heard");
  const text = card.querySelector<HTMLElement>(".voice-practice__heard-text");
  if (!wrapper || !text) return;

  text.textContent = heard;
  wrapper.hidden = false;
}

function clearHeard(card: HTMLElement) {
  const wrapper = card.querySelector<HTMLElement>(".voice-practice__heard");
  const text = card.querySelector<HTMLElement>(".voice-practice__heard-text");
  if (text) text.textContent = "";
  if (wrapper) wrapper.hidden = true;
}

function setActiveButton(card: HTMLElement, activeAction: VoiceAction | null) {
  card
    .querySelectorAll<HTMLButtonElement>(".voice-practice__button")
    .forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.voiceAction === activeAction)
      );
    });
}

function recognitionErrorMessage(error: string) {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access was blocked.";
    case "no-speech":
      return "No speech heard. Try again.";
    case "audio-capture":
      return "No microphone was found.";
    case "language-not-supported":
      return "German dictation is not supported in this browser.";
    default:
      return "Dictation stopped. Try once more.";
  }
}
