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
 *
 * Both typed drills are built from the SAME hand-authored questions, so no
 * German is ever machine generated. The dictation source is guarded with
 * isLikelyGermanText so a non-German prompt is never read aloud in a German
 * voice.
 */
export type ExerciseDrill = "choose" | "type" | "dictation";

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
 * The dictation (Diktat) form of a question: hear a German sentence, type what
 * you heard. Returns null unless a full German sentence can be recovered.
 */
export function toDictationQuestion(
  question: ExerciseQuestion
): FillBlankQuestion | null {
  let sentence: string | undefined;

  if (question.type === "fill-blank") {
    if (question.speech) {
      sentence = question.speech;
    } else if (hasGap(question.prompt) && question.acceptedAnswers[0]) {
      sentence = fillGap(question.prompt, question.acceptedAnswers[0]);
    }
  } else if (question.type === "single-choice" && hasGap(question.prompt)) {
    const answer = correctOptionText(question);
    if (answer && isFillerWord(answer)) {
      sentence = fillGap(question.prompt, answer);
    }
  }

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

/** Present a set of questions in the given drill, dropping any that do not fit. */
export function buildDrillQuestions(
  questions: ExerciseQuestion[],
  drill: ExerciseDrill
): ExerciseQuestion[] {
  if (drill === "choose") return questions;

  const transform = drill === "type" ? toTypedQuestion : toDictationQuestion;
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
