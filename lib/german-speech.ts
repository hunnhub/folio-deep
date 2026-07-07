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
  pitch?: number;
  rate?: number;
  volume?: number;
};

const SPACE_RE = /\s+/g;
const COMBINING_MARK_RE = /[\u0300-\u036f]/g;
const NON_SPEECH_RE = /[^a-z0-9]+/g;
const NUMBER_TOKEN_RE = /\d+/g;
const SPEECH_WORD_CHAR_RE = /[A-Za-z0-9\u00c0-\u024f]/;
const GERMAN_MARK_RE = /[\u00c4\u00d6\u00dc\u00e4\u00f6\u00fc\u00df]/;
const MAX_SPEECH_VARIANTS = 48;

const GERMAN_DIGIT_WORDS = [
  "null",
  "eins",
  "zwei",
  "drei",
  "vier",
  "f\u00fcnf",
  "sechs",
  "sieben",
  "acht",
  "neun",
];

const GERMAN_NUMBER_WORDS = new Map<number, string>([
  [0, "null"],
  [1, "eins"],
  [2, "zwei"],
  [3, "drei"],
  [4, "vier"],
  [5, "f\u00fcnf"],
  [6, "sechs"],
  [7, "sieben"],
  [8, "acht"],
  [9, "neun"],
  [10, "zehn"],
  [11, "elf"],
  [12, "zw\u00f6lf"],
  [13, "dreizehn"],
  [14, "vierzehn"],
  [15, "f\u00fcnfzehn"],
  [16, "sechzehn"],
  [17, "siebzehn"],
  [18, "achtzehn"],
  [19, "neunzehn"],
  [20, "zwanzig"],
  [30, "drei\u00dfig"],
  [40, "vierzig"],
  [50, "f\u00fcnfzig"],
  [60, "sechzig"],
  [70, "siebzig"],
  [80, "achtzig"],
  [90, "neunzig"],
]);

const GERMAN_VOICE_HINTS = [
  "natural",
  "neural",
  "premium",
  "online",
  "google deutsch",
  "google german",
  "microsoft hedda",
  "microsoft katja",
  "microsoft conrad",
  "microsoft amalie",
  "microsoft stefan",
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

export function loadGermanSpeechVoices(timeoutMs = 1400) {
  if (!canUseSpeechSynthesis()) return Promise.resolve([]);

  const synth = window.speechSynthesis;
  const current = synth.getVoices();
  if (current.length > 0) return Promise.resolve(current);

  return new Promise<SpeechSynthesisVoice[]>((resolve) => {
    let settled = false;
    let timeout: number | null = null;

    const finish = () => {
      if (settled) return;
      settled = true;
      if (timeout !== null) window.clearTimeout(timeout);
      synth.removeEventListener("voiceschanged", finish);
      resolve(synth.getVoices());
    };

    synth.addEventListener("voiceschanged", finish);
    timeout = window.setTimeout(finish, timeoutMs);
    synth.getVoices();
  });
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
  utterance.pitch = options.pitch ?? 0.98;
  utterance.volume = options.volume ?? 1;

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
  return normalizeExpandedSpeech(expandGermanNumberTokens(value));
}

export function expandGermanNumberTokens(value: string) {
  return value.replace(NUMBER_TOKEN_RE, (token) => {
    return primaryGermanNumberToken(token) ?? token;
  });
}

function normalizeExpandedSpeech(value: string) {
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
  const targetVariants = speechNormalizationVariants(target).map((variant) =>
    variant.replace(SPACE_RE, "")
  );
  const heardVariants = speechNormalizationVariants(heard).map((variant) =>
    variant.replace(SPACE_RE, "")
  );

  let best = 0;
  targetVariants.forEach((targetCompact) => {
    heardVariants.forEach((heardCompact) => {
      best = Math.max(best, compactSpeechSimilarity(targetCompact, heardCompact));
    });
  });

  return best;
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
    .sort((a, b) => b.score - a.score || a.voice.name.localeCompare(b.voice.name))[0].voice;
}

function compactSpeechSimilarity(targetCompact: string, heardCompact: string) {
  if (!targetCompact || !heardCompact) return 0;
  if (targetCompact === heardCompact) return 1;
  if (heardCompact.includes(targetCompact) && targetCompact.length >= 4) {
    return 0.96;
  }

  const distance = levenshtein(targetCompact, heardCompact);
  return 1 - distance / Math.max(targetCompact.length, heardCompact.length);
}

function speechNormalizationVariants(value: string) {
  const normalized = new Set<string>();

  expandGermanNumberTokenVariants(value).forEach((variant) => {
    const clean = normalizeExpandedSpeech(variant);
    if (clean) normalized.add(clean);
  });

  return normalized.size > 0 ? [...normalized] : [normalizeSpeech(value)];
}

function expandGermanNumberTokenVariants(value: string) {
  const variants = [""];
  let lastIndex = 0;

  for (const match of value.matchAll(NUMBER_TOKEN_RE)) {
    const token = match[0];
    const index = match.index ?? 0;
    const before = value.slice(lastIndex, index);
    const replacements = germanNumberTokenVariants(token);
    const next: string[] = [];

    variants.forEach((prefix) => {
      replacements.forEach((replacement) => {
        if (next.length < MAX_SPEECH_VARIANTS) {
          next.push(`${prefix}${before}${replacement}`);
        }
      });
    });

    variants.splice(0, variants.length, ...next);
    lastIndex = index + token.length;
  }

  return variants.map((variant) => `${variant}${value.slice(lastIndex)}`);
}

function germanNumberTokenVariants(token: string) {
  const variants = new Set<string>();
  const digitSequence = digitsAsGermanWords(token);
  const numberWord = numberToGermanWord(Number(token));
  const primary = primaryGermanNumberToken(token);

  if (primary) variants.add(primary);
  if (numberWord) variants.add(numberWord);
  if (digitSequence) variants.add(digitSequence);

  return variants.size > 0 ? [...variants] : [token];
}

function primaryGermanNumberToken(token: string) {
  if (!/^\d+$/.test(token)) return null;
  if (token.length > 1 && token.startsWith("0")) {
    return digitsAsGermanWords(token);
  }

  return numberToGermanWord(Number(token)) ?? digitsAsGermanWords(token);
}

function digitsAsGermanWords(token: string) {
  const words = [...token]
    .map((digit) => GERMAN_DIGIT_WORDS[Number(digit)])
    .filter(Boolean);

  return words.length > 0 ? words.join(" ") : null;
}

function numberToGermanWord(value: number): string | null {
  if (!Number.isSafeInteger(value) || value < 0 || value > 9999) return null;

  if (value < 100) return numberUnder100ToGerman(value);

  if (value < 1000) {
    const hundreds = Math.floor(value / 100);
    const remainder = value % 100;
    const prefix =
      hundreds === 1 ? "einhundert" : `${GERMAN_DIGIT_WORDS[hundreds]}hundert`;
    const suffix = remainder > 0 ? numberUnder100ToGerman(remainder) : "";
    return suffix ? `${prefix}${suffix}` : prefix;
  }

  const thousands = Math.floor(value / 1000);
  const remainder = value % 1000;
  const prefix =
    thousands === 1
      ? "eintausend"
      : `${numberUnder100ToGerman(thousands)}tausend`;
  const suffix = remainder > 0 ? numberToGermanWord(remainder) : "";
  return suffix ? `${prefix}${suffix}` : prefix;
}

function numberUnder100ToGerman(value: number): string | null {
  const direct = GERMAN_NUMBER_WORDS.get(value);
  if (direct) return direct;
  if (value < 21 || value > 99) return null;

  const ones = value % 10;
  const tens = value - ones;
  const onesWord = ones === 1 ? "ein" : GERMAN_NUMBER_WORDS.get(ones);
  const tensWord = GERMAN_NUMBER_WORDS.get(tens);

  return onesWord && tensWord ? `${onesWord}und${tensWord}` : null;
}

function voiceScore(voice: SpeechSynthesisVoice) {
  const name = voice.name.toLowerCase();
  const lang = voice.lang.toLowerCase();
  const hinted = GERMAN_VOICE_HINTS.some((hint) => name.includes(hint));
  const exactLocale = lang === "de-de";
  const regionalGerman = /^de[-_]/.test(lang);

  return (
    (exactLocale ? 60 : 0) +
    (regionalGerman && !exactLocale ? 34 : 0) +
    (hinted ? 42 : 0) +
    (voice.default ? 4 : 0) +
    (voice.localService ? 1 : 0)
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
