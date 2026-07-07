"use client";

import { useEffect } from "react";
import {
  canUseSpeechSynthesis,
  expandGermanNumberTokens,
  loadGermanSpeechVoices,
  normalizeSpeech,
  speechSimilarity,
  speechWords,
  speakGermanText,
  splitSpeechText,
  type SpeakGermanController,
} from "@/lib/german-speech";
import type { ExerciseGlossaryTerm } from "@/lib/exercise-types";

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
type GlossaryLookup = Map<string, ExerciseGlossaryTerm>;
type SpeechControls = {
  clearActive(controller: SpeakGermanController): void;
  setActive(controller: SpeakGermanController, cleanup: () => void): void;
};

const SUCCESS_THRESHOLD = 0.8;
const HIDDEN_STORAGE_PREFIX = "learn:voice-practice:hidden";
const NORMAL_SPEECH_RATE = 0.9;
const SLOW_SPEECH_RATE = 0.5;
const TOKEN_SPEECH_RATE = 0.76;
const COMMON_VOICE_HINTS = new Map<string, string>([
  ["aber", "but"],
  ["bitte", "please"],
  ["das", "this; that; the"],
  ["dein", "your"],
  ["deine", "your"],
  ["der", "the"],
  ["die", "the"],
  ["du", "you"],
  ["ein", "a; an"],
  ["eine", "a; an"],
  ["guten", "good"],
  ["hallo", "hello"],
  ["herr", "Mr."],
  ["hier", "here"],
  ["ich", "I"],
  ["ist", "is"],
  ["mein", "my"],
  ["meine", "my"],
  ["nicht", "not"],
  ["sie", "she; they; you formal"],
  ["sind", "are"],
  ["und", "and"],
  ["wir", "we"],
]);

export function PronunciationPracticeEnhancer({
  glossary = [],
}: {
  glossary?: ExerciseGlossaryTerm[];
}) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    let disposed = false;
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
      if (
        activeSpeechCard?.dataset.voiceState === "speaking" ||
        activeSpeechCard?.dataset.voiceState === "loading"
      ) {
        activeSpeechCard.dataset.voiceState = "idle";
        setActiveButton(activeSpeechCard, null);
      }
      activeSpeech = null;
      activeSpeechCard = null;
      activeSpeechCleanup = null;
    };

    prepareCards(root, buildGlossaryLookup(glossary), () => disposed);

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const tokenSpeaker = target.closest<HTMLButtonElement>(
        ".voice-practice [data-voice-token-speak]"
      );
      if (tokenSpeaker && root.contains(tokenSpeaker)) {
        const card = tokenSpeaker.closest<HTMLElement>(".voice-practice");
        const term = tokenSpeaker.closest<HTMLElement>(".voice-practice__term");
        const trigger = term?.querySelector<HTMLButtonElement>(
          ".voice-practice__term-trigger"
        );
        const text = tokenSpeaker.dataset.voiceTokenSpeak?.trim();
        if (!card || !trigger || !text) return;

        stopActiveRecognition();
        stopActiveSpeech();
        playToken(card, trigger, text, {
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
        return;
      }

      const termTrigger = target.closest<HTMLButtonElement>(
        ".voice-practice__term-trigger"
      );
      if (termTrigger && root.contains(termTrigger)) {
        const card = termTrigger.closest<HTMLElement>(".voice-practice");
        if (!card) return;
        showTermHint(card, termTrigger);
        return;
      }

      const button = target.closest<HTMLButtonElement>(
        ".voice-practice [data-voice-action]"
      );
      if (!button || !root.contains(button) || button.disabled) {
        closeTermHints(root);
        return;
      }

      const action = button.dataset.voiceAction as VoiceAction | undefined;
      const card = button.closest<HTMLElement>(".voice-practice");
      if (!action || !card) return;

      closeTermHints(card);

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
      playCard(card, action === "slow" ? SLOW_SPEECH_RATE : NORMAL_SPEECH_RATE, {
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
      disposed = true;
      root.removeEventListener("click", onClick);
      stopActiveRecognition();
      stopActiveSpeech();
    };
  }, [glossary]);

  return null;
}

async function prepareCards(
  root: HTMLElement,
  glossary: GlossaryLookup,
  isDisposed: () => boolean
) {
  const cards = [...root.querySelectorAll<HTMLElement>(".voice-practice")];

  if (!canUseSpeechSynthesis()) {
    cards.forEach((card) => card.remove());
    return;
  }

  const canDictate = Boolean(getRecognitionConstructor());

  cards.forEach((card) => {
    wrapTargetText(card, glossary);
    setStatus(card, "Loading German voice...");
  });

  await loadGermanSpeechVoices();

  if (isDisposed()) return;

  cards.forEach((card) => {
    if (!root.contains(card)) return;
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

function buildGlossaryLookup(glossary: ExerciseGlossaryTerm[]) {
  const lookup: GlossaryLookup = new Map();

  glossary.forEach((entry) => {
    const key = normalizeSpeech(entry.term);
    if (key && !lookup.has(key)) lookup.set(key, entry);
  });

  return lookup;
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

  closeTermHints(card);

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

function wrapTargetText(card: HTMLElement, glossary: GlossaryLookup) {
  const target = card.querySelector<HTMLElement>(".voice-practice__target");
  if (!target || target.dataset.voiceWrapped === "true") return;

  const source = target.textContent ?? "";
  const phraseMeaning = card
    .querySelector<HTMLElement>(".voice-practice__meaning")
    ?.textContent?.trim();
  const fragment = document.createDocumentFragment();

  splitSpeechText(source).forEach((token) => {
    if (!token.isWord) {
      const span = document.createElement("span");
      span.textContent = token.value;
      span.className = "voice-practice__punctuation";
      fragment.append(span);
      return;
    }

    const wrapper = document.createElement("span");
    const trigger = document.createElement("button");
    const termHint = termHintForToken(token.value, glossary, phraseMeaning);

    wrapper.className = "voice-practice__term";
    trigger.type = "button";
    trigger.textContent = token.value;
    trigger.className = "voice-practice__word voice-practice__term-trigger";
    trigger.dataset.voiceStart = String(token.start);
    trigger.dataset.voiceEnd = String(token.end);
    trigger.dataset.voiceToken = token.value;
    trigger.dataset.voiceMeaning = termHint.meaning;
    trigger.dataset.voiceMeaningSource = termHint.source;
    if (termHint.note) trigger.dataset.voiceMeaningNote = termHint.note;
    trigger.setAttribute(
      "aria-label",
      `Show meaning and pronunciation for ${token.value}`
    );
    trigger.setAttribute("aria-expanded", "false");

    wrapper.append(trigger);
    fragment.append(wrapper);
  });

  target.replaceChildren(fragment);
  target.dataset.voiceWrapped = "true";
}

function termHintForToken(
  token: string,
  glossary: GlossaryLookup,
  phraseMeaning?: string
) {
  const entry = glossary.get(normalizeSpeech(token));
  if (entry) {
    return {
      meaning: entry.meaning,
      note: entry.note,
      source: "glossary",
    };
  }

  const commonMeaning = COMMON_VOICE_HINTS.get(normalizeSpeech(token));
  if (commonMeaning) {
    return {
      meaning: commonMeaning,
      source: "common",
    };
  }

  if (phraseMeaning) {
    return {
      meaning: phraseMeaning,
      source: "phrase",
    };
  }

  return {
    meaning: "Hear this German part aloud.",
    source: "pronunciation",
  };
}

function showTermHint(card: HTMLElement, trigger: HTMLButtonElement) {
  const alreadyOpen = trigger.getAttribute("aria-expanded") === "true";
  closeTermHints(card);
  if (alreadyOpen) return;

  const wrapper = trigger.closest<HTMLElement>(".voice-practice__term");
  const token = trigger.dataset.voiceToken?.trim() || trigger.textContent?.trim();
  const meaning = trigger.dataset.voiceMeaning?.trim();
  if (!wrapper || !token || !meaning) return;

  const popover = document.createElement("span");
  const label = document.createElement("span");
  const meaningText = document.createElement("span");
  const speakButton = document.createElement("button");
  const popoverId = `voice-term-${safeDomId(
    card.dataset.voiceId ?? "card"
  )}-${trigger.dataset.voiceStart ?? "0"}`;

  popover.id = popoverId;
  popover.className = "voice-practice__term-popover";
  popover.setAttribute("role", "tooltip");

  label.className = "voice-practice__term-label";
  label.textContent =
    trigger.dataset.voiceMeaningSource === "phrase" ? "Phrase meaning" : token;

  meaningText.className = "voice-practice__term-meaning";
  meaningText.textContent = meaning;

  speakButton.type = "button";
  speakButton.className = "voice-practice__term-speak";
  speakButton.dataset.voiceTokenSpeak = token;
  speakButton.setAttribute("aria-label", `Play pronunciation for ${token}`);
  speakButton.append(createSpeakerIcon());

  popover.append(label, meaningText);
  if (trigger.dataset.voiceMeaningNote) {
    const note = document.createElement("span");
    note.className = "voice-practice__term-note";
    note.textContent = trigger.dataset.voiceMeaningNote;
    popover.append(note);
  }
  popover.append(speakButton);

  wrapper.append(popover);
  trigger.setAttribute("aria-expanded", "true");
  trigger.setAttribute("aria-describedby", popoverId);
}

function closeTermHints(root: HTMLElement) {
  root
    .querySelectorAll<HTMLButtonElement>(".voice-practice__term-trigger")
    .forEach((trigger) => {
      trigger.setAttribute("aria-expanded", "false");
      trigger.removeAttribute("aria-describedby");
    });
  root
    .querySelectorAll<HTMLElement>(".voice-practice__term-popover")
    .forEach((popover) => popover.remove());
}

function createSpeakerIcon() {
  const namespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(namespace, "svg");
  const speaker = document.createElementNS(namespace, "path");
  const wave = document.createElementNS(namespace, "path");

  svg.setAttribute("class", "voice-practice__term-speak-icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");

  speaker.setAttribute("d", "M5 9v6h4l5 4V5L9 9H5Z");
  wave.setAttribute("d", "M16 9.5c1 .8 1.5 1.6 1.5 2.5S17 13.7 16 14.5");

  [speaker, wave].forEach((path) => {
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.8");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
  });

  svg.append(speaker, wave);
  return svg;
}

function safeDomId(value: string) {
  return value.replace(/[^a-z0-9_-]+/gi, "-");
}

function playCard(
  card: HTMLElement,
  rate: number,
  controls: SpeechControls
) {
  const text = card.dataset.voiceText?.trim();
  if (!text) return;

  let cancelled = false;
  clearFeedback(card);
  resetWordHighlight(card);
  card.dataset.voiceState = "loading";
  delete card.dataset.voiceResult;
  setActiveButton(card, rate < 0.8 ? "slow" : "speak");
  setStatus(card, "Loading German voice...");

  let cleanupHighlight: (() => void) | null = null;
  let controller: SpeakGermanController | null = null;
  const activeController: SpeakGermanController = {
    cancel() {
      cancelled = true;
      controller?.cancel();
    },
  };

  const cleanup = () => {
    cancelled = true;
    cleanupHighlight?.();
    cleanupHighlight = null;
    resetWordHighlight(card);
  };

  controls.setActive(activeController, cleanup);

  void loadGermanSpeechVoices().then(() => {
    if (cancelled) return;

    controller = speakGermanText(text, {
      lang: card.dataset.voiceLang || "de-DE",
      rate,
      onStart() {
        if (cancelled) return;
        card.dataset.voiceState = "speaking";
        setStatus(
          card,
          rate < 0.8 ? "Playing slowly..." : "Playing German voice..."
        );
        cleanupHighlight = startTimedWordHighlight(card, text, rate);
      },
      onBoundary(boundary) {
        if (cancelled || boundary.charIndex < 0) return;
        cleanupHighlight?.();
        cleanupHighlight = null;
        highlightWordAt(card, boundary.charIndex);
      },
      onEnd() {
        if (cancelled) return;
        cleanupHighlight?.();
        cleanupHighlight = null;
        markAllWordsSpoken(card);
        card.dataset.voiceState = "idle";
        setActiveButton(card, null);
        setStatus(card, "Now try saying it aloud.");
        controls.clearActive(activeController);
      },
      onError() {
        if (cancelled) return;
        cleanupHighlight?.();
        cleanupHighlight = null;
        resetWordHighlight(card);
        card.dataset.voiceState = "idle";
        setActiveButton(card, null);
        setStatus(card, "The browser could not play this pronunciation.");
        controls.clearActive(activeController);
      },
    });

    if (!controller) {
      cleanupHighlight?.();
      resetWordHighlight(card);
      card.dataset.voiceState = "idle";
      setActiveButton(card, null);
      setStatus(card, "The browser could not play this pronunciation.");
      controls.clearActive(activeController);
    }
  });
}

function playToken(
  card: HTMLElement,
  trigger: HTMLElement,
  text: string,
  controls: SpeechControls
) {
  let controller: SpeakGermanController | null = null;
  let cancelled = false;
  const activeController: SpeakGermanController = {
    cancel() {
      cancelled = true;
      controller?.cancel();
    },
  };

  const cleanup = () => {
    cancelled = true;
    resetWordHighlight(card);
  };

  resetWordHighlight(card);
  trigger.dataset.voiceActive = "true";
  card.dataset.voiceState = "loading";
  setActiveButton(card, null);
  setStatus(card, "Loading German voice...");
  controls.setActive(activeController, cleanup);

  void loadGermanSpeechVoices().then(() => {
    if (cancelled) return;

    controller = speakGermanText(text, {
      lang: card.dataset.voiceLang || "de-DE",
      rate: TOKEN_SPEECH_RATE,
      onStart() {
        if (cancelled) return;
        card.dataset.voiceState = "speaking";
        setStatus(card, `Playing ${text}...`);
      },
      onEnd() {
        if (cancelled) return;
        resetWordHighlight(card);
        card.dataset.voiceState = "idle";
        setStatus(card, "Ready for listening and speaking practice.");
        controls.clearActive(activeController);
      },
      onError() {
        if (cancelled) return;
        resetWordHighlight(card);
        card.dataset.voiceState = "idle";
        setStatus(card, "The browser could not play this word.");
        controls.clearActive(activeController);
      },
    });

    if (!controller) {
      resetWordHighlight(card);
      card.dataset.voiceState = "idle";
      setStatus(card, "The browser could not play this word.");
      controls.clearActive(activeController);
    }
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
