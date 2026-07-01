export type SpeechTextToken = {
  end: number;
  isWord: boolean;
  start: number;
  value: string;
};

export type SpeakGermanController = {
  cancel(): void;
};

export type SpeakGermanOptions = {
  lang?: string;
  onBoundary?: (boundary: { charIndex: number; name: string }) => void;
  onEnd?: () => void;
  onError?: () => void;
  onStart?: () => void;
  rate?: number;
};

const SPACE_RE = /\s+/g;
const COMBINING_MARK_RE = /[\u0300-\u036f]/g;
const NON_SPEECH_RE = /[^a-z0-9]+/g;
const SPEECH_WORD_CHAR_RE = /[A-Za-z0-9\u00c0-\u024f]/;
const GERMAN_MARK_RE = /[\u00c4\u00d6\u00dc\u00e4\u00f6\u00fc\u00df]/;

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

const COMMON_GERMAN_WORDS = new Set([
  "aber",
  "acht",
  "achtzig",
  "auf",
  "aus",
  "bitte",
  "das",
  "der",
  "die",
  "drei",
  "dreissig",
  "du",
  "ein",
  "eine",
  "einhundert",
  "eins",
  "elf",
  "fuenf",
  "fuenfzig",
  "fuer",
  "guten",
  "hallo",
  "hundert",
  "ich",
  "ist",
  "ja",
  "kein",
  "langsam",
  "mein",
  "nein",
  "neun",
  "neunzig",
  "nicht",
  "null",
  "sechs",
  "sechzehn",
  "sechzig",
  "sieben",
  "siebzehn",
  "siebzig",
  "sie",
  "tausend",
  "und",
  "vier",
  "vierzig",
  "wie",
  "zehn",
  "zwei",
  "zwanzig",
  "zwoelf",
]);

export function canUseSpeechSynthesis() {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

export function speakGermanText(
  text: string,
  options: SpeakGermanOptions = {}
): SpeakGermanController | null {
  if (!canUseSpeechSynthesis()) return null;

  const trimmed = text.trim();
  if (!trimmed) return null;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(trimmed);
  utterance.lang = options.lang ?? "de-DE";
  utterance.rate = options.rate ?? 0.88;
  utterance.pitch = 1;
  utterance.volume = 1;

  const voice = chooseGermanVoice(window.speechSynthesis.getVoices());
  if (voice) utterance.voice = voice;

  utterance.onstart = () => options.onStart?.();
  utterance.onboundary = (event) => {
    options.onBoundary?.({
      charIndex: event.charIndex,
      name: event.name,
    });
  };
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onError?.();

  window.speechSynthesis.speak(utterance);

  return {
    cancel() {
      window.speechSynthesis.cancel();
    },
  };
}

export function normalizeSpeech(value: string) {
  return value
    .toLowerCase()
    .replace(/\u00df/g, "ss")
    .replace(/\u00e4/g, "ae")
    .replace(/\u00f6/g, "oe")
    .replace(/\u00fc/g, "ue")
    .normalize("NFKD")
    .replace(COMBINING_MARK_RE, "")
    .replace(NON_SPEECH_RE, " ")
    .trim();
}

export function speechSimilarity(target: string, heard: string) {
  const targetCompact = normalizeSpeech(target).replace(SPACE_RE, "");
  const heardCompact = normalizeSpeech(heard).replace(SPACE_RE, "");

  if (!targetCompact || !heardCompact) return 0;
  if (targetCompact === heardCompact) return 1;
  if (heardCompact.includes(targetCompact) && targetCompact.length >= 4) {
    return 0.96;
  }

  const distance = levenshtein(targetCompact, heardCompact);
  return 1 - distance / Math.max(targetCompact.length, heardCompact.length);
}

export function splitSpeechText(text: string): SpeechTextToken[] {
  const tokens: SpeechTextToken[] = [];
  let index = 0;

  while (index < text.length) {
    const start = index;
    const isWord = SPEECH_WORD_CHAR_RE.test(text[index]);

    while (
      index < text.length &&
      SPEECH_WORD_CHAR_RE.test(text[index]) === isWord
    ) {
      index += 1;
    }

    tokens.push({ end: index, isWord, start, value: text.slice(start, index) });
  }

  return tokens;
}

export function speechWords(text: string) {
  return splitSpeechText(text)
    .filter((token) => token.isWord)
    .map((token) => token.value);
}

export function isLikelyGermanText(text: string) {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 80) return false;
  if (GERMAN_MARK_RE.test(trimmed)) return true;

  const words = speechWords(trimmed).map((word) => normalizeSpeech(word));
  if (words.length === 0) return false;

  if (words.some((word) => COMMON_GERMAN_WORDS.has(word))) return true;

  return words.some(
    (word) =>
      word.endsWith("zig") ||
      word.endsWith("zehn") ||
      word.includes("und") ||
      word.includes("sch")
  );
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
