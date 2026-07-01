"use client";

import { useEffect } from "react";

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

type VoiceAction = "speak" | "slow" | "dictate";

const SUCCESS_THRESHOLD = 0.8;
const GERMAN_VOICE_HINTS = [
  "google deutsch",
  "google german",
  "microsoft katja",
  "microsoft conrad",
  "microsoft amalie",
  "marlene",
  "anna",
  "markus",
];

export function PronunciationPracticeEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    let activeRecognition: BrowserSpeechRecognition | null = null;
    let activeCard: HTMLElement | null = null;

    const stopActiveRecognition = () => {
      activeRecognition?.abort();
      if (activeCard?.dataset.voiceState === "listening") {
        activeCard.dataset.voiceState = "idle";
      }
      activeRecognition = null;
      activeCard = null;
    };

    prepareCards(root);

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const button = target.closest<HTMLButtonElement>(
        ".voice-practice__button"
      );
      if (!button || !root.contains(button) || button.disabled) return;

      const action = button.dataset.voiceAction as VoiceAction | undefined;
      const card = button.closest<HTMLElement>(".voice-practice");
      if (!action || !card) return;

      if (action === "dictate") {
        startDictation(card, {
          setActive(recognition) {
            activeRecognition = recognition;
            activeCard = card;
          },
          stopActiveRecognition,
        });
        return;
      }

      stopActiveRecognition();
      speak(card, action === "slow" ? 0.68 : 0.88);
    };

    root.addEventListener("click", onClick);

    return () => {
      root.removeEventListener("click", onClick);
      stopActiveRecognition();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return null;
}

function prepareCards(root: HTMLElement) {
  const cards = root.querySelectorAll<HTMLElement>(".voice-practice");
  const canSpeak =
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined";
  const canDictate = Boolean(getRecognitionConstructor());

  cards.forEach((card) => {
    card.dataset.voiceSpeechSupported = String(canSpeak);
    card.dataset.voiceDictationSupported = String(canDictate);

    setActionDisabled(card, "speak", !canSpeak);
    setActionDisabled(card, "slow", !canSpeak);
    setActionDisabled(card, "dictate", !canDictate);

    if (!canSpeak && !canDictate) {
      setStatus(card, "Voice practice is not available in this browser.");
    } else if (!canDictate) {
      setStatus(
        card,
        "Pronunciation playback is ready. Dictation needs Chrome or Edge speech support."
      );
    }
  });
}

function setActionDisabled(
  card: HTMLElement,
  action: VoiceAction,
  disabled: boolean
) {
  const button = card.querySelector<HTMLButtonElement>(
    `.voice-practice__button[data-voice-action="${action}"]`
  );
  if (!button) return;

  button.disabled = disabled;
  button.setAttribute("aria-disabled", String(disabled));
}

function speak(card: HTMLElement, rate: number) {
  if (
    !("speechSynthesis" in window) ||
    typeof window.SpeechSynthesisUtterance === "undefined"
  ) {
    setStatus(card, "Pronunciation playback is not available here.");
    return;
  }

  const text = card.dataset.voiceText?.trim();
  if (!text) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = card.dataset.voiceLang || "de-DE";
  utterance.rate = rate;
  utterance.pitch = 1;
  utterance.volume = 1;

  const voice = chooseGermanVoice(window.speechSynthesis.getVoices());
  if (voice) utterance.voice = voice;

  card.dataset.voiceState = "speaking";
  delete card.dataset.voiceResult;
  setActiveButton(card, rate < 0.8 ? "slow" : "speak");
  setStatus(card, rate < 0.8 ? "Playing slowly..." : "Playing German voice...");

  utterance.onend = () => {
    card.dataset.voiceState = "idle";
    setActiveButton(card, null);
    setStatus(card, "Now try saying it aloud.");
  };
  utterance.onerror = () => {
    card.dataset.voiceState = "idle";
    setActiveButton(card, null);
    setStatus(card, "The browser could not play this pronunciation.");
  };

  window.speechSynthesis.speak(utterance);
}

function chooseGermanVoice(voices: SpeechSynthesisVoice[]) {
  const germanVoices = voices.filter((voice) =>
    voice.lang.toLowerCase().startsWith("de")
  );
  if (germanVoices.length === 0) return null;

  return germanVoices
    .map((voice) => ({ voice, score: voiceScore(voice) }))
    .sort((a, b) => b.score - a.score)[0].voice;
}

function voiceScore(voice: SpeechSynthesisVoice) {
  const name = voice.name.toLowerCase();
  const lang = voice.lang.toLowerCase();
  const hinted = GERMAN_VOICE_HINTS.some((hint) => name.includes(hint));

  return (
    (lang === "de-de" ? 40 : 0) +
    (hinted ? 20 : 0) +
    (voice.localService ? 8 : 0) +
    (voice.default ? 5 : 0)
  );
}

function startDictation(
  card: HTMLElement,
  controls: {
    setActive(recognition: BrowserSpeechRecognition): void;
    stopActiveRecognition(): void;
  }
) {
  const Recognition = getRecognitionConstructor();
  if (!Recognition) {
    setStatus(card, "Dictation is not available in this browser.");
    return;
  }

  controls.stopActiveRecognition();
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  const recognition = new Recognition();
  recognition.lang = card.dataset.voiceLang || "de-DE";
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  let lastHeard = "";
  let matched = false;

  recognition.onresult = (event) => {
    const heard = transcriptFromResults(event.results);
    if (!heard) return;

    lastHeard = heard;
    setHeard(card, heard);

    const score = bestScoreForCard(card, heard);
    card.dataset.voiceScore = String(Math.round(score * 100));

    if (score >= SUCCESS_THRESHOLD) {
      matched = true;
      card.dataset.voiceResult = "success";
      setStatus(card, "Good match. Your pronunciation was understood.");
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
      window.setTimeout(() => {
        if (card.dataset.voiceState === "success") {
          card.dataset.voiceState = "idle";
        }
      }, 1300);
    } else if (lastHeard) {
      card.dataset.voiceResult = "retry";
      setStatus(card, "Try once more after listening again.");
    } else {
      setStatus(card, "No speech heard. Try again.");
    }
  };

  clearHeard(card);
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
  const accepted = acceptedAnswers(card);
  return accepted.reduce(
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

function speechSimilarity(target: string, heard: string) {
  const targetCompact = normalizeSpeech(target).replace(/\s+/g, "");
  const heardCompact = normalizeSpeech(heard).replace(/\s+/g, "");

  if (!targetCompact || !heardCompact) return 0;
  if (targetCompact === heardCompact) return 1;
  if (heardCompact.includes(targetCompact) && targetCompact.length >= 4) {
    return 0.96;
  }

  const distance = levenshtein(targetCompact, heardCompact);
  return 1 - distance / Math.max(targetCompact.length, heardCompact.length);
}

function normalizeSpeech(value: string) {
  return value
    .toLowerCase()
    .replace(/\u00df/g, "ss")
    .replace(/\u00e4/g, "ae")
    .replace(/\u00f6/g, "oe")
    .replace(/\u00fc/g, "ue")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function levenshtein(left: string, right: string) {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  const current = Array.from({ length: right.length + 1 }, () => 0);

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    current[0] = leftIndex;

    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const cost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + cost
      );
    }

    for (let index = 0; index < previous.length; index += 1) {
      previous[index] = current[index];
    }
  }

  return previous[right.length];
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
