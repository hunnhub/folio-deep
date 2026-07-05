import type {
  ExerciseQuestion,
  FillBlankQuestion,
  SingleChoiceQuestion,
} from "./exercise-types";
import { isLikelyGermanText } from "./german-speech";

/**
 * How a question is presented in a run.
 *
 * - "choose" is the authored form (pick an option, fill an authored blank).
 * - "type" turns a gap question into productive recall: the learner types the
 *   missing word instead of choosing it (cloze in context).
 * - "dictation" hides the sentence and speaks it aloud; the learner types what
 *   they hear (Diktat).
 * - "order" speaks the sentence and offers its words as tiles to arrange: a
 *   sentence builder anchored by the audio, so the target word order is never
 *   ambiguous.
 *
 * Every drill is built from the SAME hand-authored questions, so no German is
 * ever machine generated. The spoken drills (dictation, order) are guarded with
 * isLikelyGermanText so a non-German prompt is never read aloud in a German
 * voice.
 */
export type ExerciseDrill = "choose" | "type" | "dictation" | "order";

/** A blank is written as a run of underscores, e.g. "Ich ___ Deutsch." */
const GAP = /_{2,}/;

/** A single terminal sentence mark, used to accept a missing full stop. */
const TERMINAL_PUNCTUATION = /[.!?]+$/;

function hasGap(prompt: string): boolean {
  return GAP.test(prompt);
}

function correctOptionText(question: SingleChoiceQuestion): string | undefined {
  return question.options.find((option) => option.id === question.correctOptionId)
    ?.text;
}

/** True when the text is a short filler word, not a whole sentence. */
function isFillerWord(text: string): boolean {
  return !/[.!?]/.test(text);
}

/**
 * Rebuild the full sentence a learner reads or hears by dropping the answer
 * into the gap, tidying spaces, and capitalising the first letter.
 */
function fillGap(prompt: string, answer: string): string {
  const filled = prompt.replace(GAP, answer).replace(/\s+/g, " ").trim();
  if (!filled) return filled;
  return filled.charAt(0).toLocaleUpperCase("de-DE") + filled.slice(1);
}

/**
 * Accept the sentence with or without its final full stop so a learner is not
 * marked wrong for a missing period. The grader still catches real spelling and
 * word errors, and flags umlaut slips as "close".
 */
function sentenceAnswers(sentence: string): string[] {
  const withStop = sentence.trim();
  const withoutStop = withStop.replace(TERMINAL_PUNCTUATION, "").trim();
  return withoutStop && withoutStop !== withStop
    ? [withStop, withoutStop]
    : [withStop];
}

/** Fields every derived blank keeps from its source question. */
function carryOver(question: ExerciseQuestion) {
  return {
    id: question.id,
    explanation: question.explanation,
    ...(question.skill ? { skill: question.skill } : {}),
    ...(typeof question.points === "number" ? { points: question.points } : {}),
  };
}

/**
 * The "type it" (cloze) form of a question: type the missing word instead of
 * picking it. Returns null when a question has nothing to type.
 */
export function toTypedQuestion(
  question: ExerciseQuestion
): FillBlankQuestion | null {
  // Authored blanks are already productive recall.
  if (question.type === "fill-blank") return question;

  // Only a single-choice question with a gap has one clear missing word.
  if (question.type !== "single-choice" || !hasGap(question.prompt)) return null;

  const answer = correctOptionText(question);
  if (!answer || !isFillerWord(answer)) return null;

  return {
    ...carryOver(question),
    type: "fill-blank",
    ...(question.title ? { title: question.title } : {}),
    ...(question.context ? { context: question.context } : {}),
    prompt: question.prompt,
    acceptedAnswers: [answer],
    placeholder: "Type the missing word",
  };
}

/**
 * Recover the full German sentence behind a question: an authored `speech`
 * override, a gap sentence with its answer dropped in, or a single-choice gap
 * with its correct option. Returns undefined when there is no whole sentence to
 * speak. Callers still guard with isLikelyGermanText before speaking it.
 */
function recoverSentence(question: ExerciseQuestion): string | undefined {
  if (question.type === "fill-blank") {
    if (question.speech) return question.speech;
    if (hasGap(question.prompt) && question.acceptedAnswers[0]) {
      return fillGap(question.prompt, question.acceptedAnswers[0]);
    }
    return undefined;
  }
  if (question.type === "single-choice" && hasGap(question.prompt)) {
    const answer = correctOptionText(question);
    if (answer && isFillerWord(answer)) return fillGap(question.prompt, answer);
  }
  return undefined;
}

/**
 * The dictation (Diktat) form of a question: hear a German sentence, type what
 * you heard. Returns null unless a full German sentence can be recovered.
 */
export function toDictationQuestion(
  question: ExerciseQuestion
): FillBlankQuestion | null {
  const sentence = recoverSentence(question);

  // Never speak text we cannot confirm is German.
  if (!sentence || !isLikelyGermanText(sentence)) return null;

  return {
    ...carryOver(question),
    type: "fill-blank",
    title: "Listen and write",
    prompt: "Type the sentence you hear.",
    acceptedAnswers: sentenceAnswers(sentence),
    placeholder: "Type what you hear",
    speech: sentence,
    dictation: true,
  };
}

// A builder needs enough words to be worth ordering, but a very long sentence
// turns into a tedious tile puzzle rather than word-order practice.
const MIN_BUILDER_WORDS = 3;
const MAX_BUILDER_WORDS = 9;

/** Shuffle the tiles, retrying so the puzzle never starts already solved. */
function shuffleWords(words: string[]): string[] {
  if (words.length < 2) return [...words];
  const original = words.join("");

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const shuffled = [...words];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
    }
    if (shuffled.join("") !== original) return shuffled;
  }

  return [...words].reverse();
}

/**
 * The sentence-builder form of a question: hear a German sentence, then arrange
 * its words into the order you heard. The audio anchors the target order, so a
 * different (even valid) ordering is genuinely "not what was said", and the
 * assembled sentence grades through the same fill-blank checker. Returns null
 * unless a short German sentence can be recovered.
 */
export function toBuilderQuestion(
  question: ExerciseQuestion
): FillBlankQuestion | null {
  const sentence = recoverSentence(question);
  if (!sentence || !isLikelyGermanText(sentence)) return null;

  const words = sentence.trim().split(/\s+/).filter(Boolean);
  if (words.length < MIN_BUILDER_WORDS || words.length > MAX_BUILDER_WORDS) {
    return null;
  }

  return {
    ...carryOver(question),
    type: "fill-blank",
    title: "Build the sentence",
    prompt: "Put the words in the order you hear.",
    acceptedAnswers: sentenceAnswers(sentence),
    placeholder: "Tap the words in order",
    speech: sentence,
    builder: true,
    tokens: shuffleWords(words),
  };
}

/** Present a set of questions in the given drill, dropping any that do not fit. */
export function buildDrillQuestions(
  questions: ExerciseQuestion[],
  drill: ExerciseDrill
): ExerciseQuestion[] {
  if (drill === "choose") return questions;

  const transform =
    drill === "type"
      ? toTypedQuestion
      : drill === "dictation"
        ? toDictationQuestion
        : toBuilderQuestion;
  return questions
    .map((question) => transform(question))
    .filter((question): question is FillBlankQuestion => question !== null);
}

/** How many questions a drill would present. Used to gate the mode buttons. */
export function countDrillQuestions(
  questions: ExerciseQuestion[],
  drill: ExerciseDrill
): number {
  return buildDrillQuestions(questions, drill).length;
}
