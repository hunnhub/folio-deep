import type {
  ExerciseAnswer,
  ExerciseAnswers,
  ExerciseQuestion,
  FillBlankQuestion,
  LessonExercise,
  MatchingQuestion,
  MultiChoiceQuestion,
  SingleChoiceQuestion,
  SortQuestion,
} from "@/lib/exercise-types";

export type QuestionScore = {
  correct: boolean;
  earned: number;
  possible: number;
};

export type ExerciseScore = {
  earned: number;
  possible: number;
  percent: number;
  correctCount: number;
};

export function pointsFor(question: ExerciseQuestion): number {
  return question.points ?? 1;
}

export function emptyAnswerFor(question: ExerciseQuestion): ExerciseAnswer {
  if (question.type === "single-choice") {
    return { type: "single-choice", optionId: undefined };
  }
  if (question.type === "multi-choice") {
    return { type: "multi-choice", optionIds: [] };
  }
  if (question.type === "fill-blank") {
    return { type: "fill-blank", value: "" };
  }
  if (question.type === "matching") {
    return { type: "matching", pairs: {} };
  }
  return { type: "sort", placements: {} };
}

export function answerIsReady(
  question: ExerciseQuestion,
  answer: ExerciseAnswer | undefined
): boolean {
  if (!answer) return false;
  if (question.type === "single-choice" && answer.type === "single-choice") {
    return Boolean(answer.optionId);
  }
  if (question.type === "multi-choice" && answer.type === "multi-choice") {
    return answer.optionIds.length > 0;
  }
  if (question.type === "fill-blank" && answer.type === "fill-blank") {
    const typed = answer.value.trim();
    // A builder is only ready once every tile has been placed, not after the
    // first one, so the learner is not told to check a half-built sentence.
    if (question.builder && question.tokens) {
      const placed = typed ? typed.split(/\s+/).filter(Boolean).length : 0;
      return placed === question.tokens.length;
    }
    return typed.length > 0;
  }
  if (question.type === "matching" && answer.type === "matching") {
    return question.pairs.every((pair) => Boolean(answer.pairs[pair.id]));
  }
  if (question.type === "sort" && answer.type === "sort") {
    return question.items.every((item) => Boolean(answer.placements[item.id]));
  }
  return false;
}

export function scoreQuestion(
  question: ExerciseQuestion,
  answer: ExerciseAnswer | undefined
): QuestionScore {
  const possible = pointsFor(question);
  const correct = isCorrect(question, answer);
  return { correct, earned: correct ? possible : 0, possible };
}

export function scoreExercise(
  exercise: LessonExercise,
  answers: ExerciseAnswers
): ExerciseScore {
  const scores = exercise.questions.map((question) =>
    scoreQuestion(question, answers[question.id])
  );
  const earned = scores.reduce((sum, score) => sum + score.earned, 0);
  const possible = scores.reduce((sum, score) => sum + score.possible, 0);
  const correctCount = scores.filter((score) => score.correct).length;
  const percent = possible > 0 ? Math.round((earned / possible) * 100) : 0;
  return { earned, possible, percent, correctCount };
}

export type FeedbackTone = "correct" | "close" | "incorrect" | "unanswered";

export type QuestionFeedback = {
  tone: FeedbackTone;
  headline: string;
  detail?: string;
  explanation: string;
};

export function questionFeedback(
  question: ExerciseQuestion,
  answer: ExerciseAnswer | undefined
): QuestionFeedback {
  if (!answerIsReady(question, answer)) {
    const label = correctAnswerLabel(question);
    return {
      tone: "unanswered",
      headline: "You left this one blank.",
      detail: `The correct answer: ${label}${/[.!?]$/.test(label) ? "" : "."}`,
      explanation: question.explanation,
    };
  }
  if (question.type === "single-choice") {
    return singleChoiceFeedback(question, answer);
  }
  if (question.type === "multi-choice") {
    return multiChoiceFeedback(question, answer);
  }
  if (question.type === "fill-blank") {
    return fillBlankFeedback(question, answer);
  }
  if (question.type === "matching") {
    return matchingFeedback(question, answer);
  }
  return sortFeedback(question, answer);
}

export function answerLabel(
  question: ExerciseQuestion,
  answer: ExerciseAnswer | undefined
): string {
  if (!answerIsReady(question, answer)) return "Not answered";

  if (question.type === "single-choice" && answer?.type === "single-choice") {
    return (
      question.options.find((option) => option.id === answer.optionId)?.text ??
      "Not answered"
    );
  }

  if (question.type === "multi-choice" && answer?.type === "multi-choice") {
    return question.options
      .filter((option) => answer.optionIds.includes(option.id))
      .map((option) => option.text)
      .join(", ");
  }

  if (question.type === "fill-blank" && answer?.type === "fill-blank") {
    return answer.value.trim();
  }

  if (question.type === "matching" && answer?.type === "matching") {
    return question.pairs
      .map((pair) => {
        const selected = question.pairs.find(
          (option) => option.id === answer.pairs[pair.id]
        );
        return `${pair.left} → ${selected?.right ?? "not chosen"}`;
      })
      .join("; ");
  }

  if (question.type === "sort" && answer?.type === "sort") {
    return question.items
      .map((item) => {
        const bucket = question.buckets.find(
          (option) => option.id === answer.placements[item.id]
        );
        return `${item.text} → ${bucket?.label ?? "not sorted"}`;
      })
      .join("; ");
  }

  return "Not answered";
}

export function correctAnswerLabel(question: ExerciseQuestion): string {
  if (question.type === "single-choice") {
    return (
      question.options.find((option) => option.id === question.correctOptionId)
        ?.text ?? ""
    );
  }

  if (question.type === "multi-choice") {
    return question.options
      .filter((option) => question.correctOptionIds.includes(option.id))
      .map((option) => option.text)
      .join(", ");
  }

  if (question.type === "fill-blank") {
    // Collapse the with-stop / without-stop pair a dictation or builder blank
    // keeps for grading, so the reader sees one spelling.
    return distinctAcceptedAnswers(question.acceptedAnswers).join(" / ");
  }

  if (question.type === "matching") {
    return question.pairs
      .map((pair) => `${pair.left} → ${pair.right}`)
      .join("; ");
  }

  return question.items
    .map((item) => {
      const bucket = question.buckets.find(
        (option) => option.id === item.bucketId
      );
      return `${item.text} → ${bucket?.label ?? item.bucketId}`;
    })
    .join("; ");
}

/**
 * Accepted spellings for display, collapsing entries that differ only by
 * trailing punctuation. Dictation blanks keep a with-stop and without-stop pair
 * so a missing full stop still counts, but a reader should see one spelling.
 */
export function distinctAcceptedAnswers(answers: string[]): string[] {
  const seen = new Set<string>();
  const distinct: string[] = [];
  for (const answer of answers) {
    const key = stripPunctuation(normalizeText(answer));
    if (seen.has(key)) continue;
    seen.add(key);
    distinct.push(answer);
  }
  return distinct;
}

function isCorrect(
  question: ExerciseQuestion,
  answer: ExerciseAnswer | undefined
): boolean {
  if (question.type === "single-choice") {
    return (
      answer?.type === "single-choice" &&
      answer.optionId === question.correctOptionId
    );
  }

  if (question.type === "multi-choice") {
    if (answer?.type !== "multi-choice") return false;
    const expected = new Set(question.correctOptionIds);
    return (
      answer.optionIds.length === expected.size &&
      answer.optionIds.every((id) => expected.has(id))
    );
  }

  if (question.type === "fill-blank") {
    return (
      answer?.type === "fill-blank" &&
      question.acceptedAnswers.some(
        (accepted) => normalizeText(accepted) === normalizeText(answer.value)
      )
    );
  }

  if (question.type === "matching") {
    if (answer?.type !== "matching") return false;
    return question.pairs.every((pair) => answer.pairs[pair.id] === pair.id);
  }

  if (answer?.type !== "sort") return false;
  return question.items.every(
    (item) => answer.placements[item.id] === item.bucketId
  );
}

function normalizeText(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase("de-DE")
    .replace(/\s+/g, " ");
}

function withoutCorrectPrefix(text?: string): string | undefined {
  if (!text) return undefined;
  const trimmed = text.replace(/^(correct|right|genau|richtig)[.!,]\s*/i, "").trim();
  return trimmed || undefined;
}

function singleChoiceFeedback(
  question: SingleChoiceQuestion,
  answer: ExerciseAnswer | undefined
): QuestionFeedback {
  const selectedId = answer?.type === "single-choice" ? answer.optionId : undefined;
  const selected = question.options.find((option) => option.id === selectedId);
  const correctOption = question.options.find(
    (option) => option.id === question.correctOptionId
  );

  if (selected && selected.id === question.correctOptionId) {
    return {
      tone: "correct",
      headline: `"${selected.text}" is right.`,
      detail: withoutCorrectPrefix(selected.feedback),
      explanation: question.explanation,
    };
  }

  return {
    tone: "incorrect",
    headline: `The right answer is "${correctOption?.text ?? ""}", not "${selected?.text ?? ""}".`,
    detail: selected?.feedback,
    explanation: question.explanation,
  };
}

function multiChoiceFeedback(
  question: MultiChoiceQuestion,
  answer: ExerciseAnswer | undefined
): QuestionFeedback {
  const selectedIds =
    answer?.type === "multi-choice" ? new Set(answer.optionIds) : new Set<string>();
  const correctIds = new Set(question.correctOptionIds);
  const missed = question.options.filter(
    (option) => correctIds.has(option.id) && !selectedIds.has(option.id)
  );
  const wrongPicks = question.options.filter(
    (option) => selectedIds.has(option.id) && !correctIds.has(option.id)
  );
  const rightPicks = question.options.filter(
    (option) => selectedIds.has(option.id) && correctIds.has(option.id)
  );

  if (missed.length === 0 && wrongPicks.length === 0) {
    const detail = rightPicks
      .map((option) => withoutCorrectPrefix(option.feedback))
      .filter(Boolean)
      .join(" ");
    return {
      tone: "correct",
      headline:
        correctIds.size === 1
          ? "You picked exactly the right answer."
          : `You found all ${correctIds.size} right answers.`,
      detail: detail || undefined,
      explanation: question.explanation,
    };
  }

  const parts: string[] = [];
  if (missed.length > 0) {
    parts.push(
      `You missed: ${missed.map((option) => `"${option.text}"`).join(", ")}.`
    );
  }
  for (const option of wrongPicks) {
    parts.push(option.feedback ?? `"${option.text}" does not belong here.`);
  }

  return {
    tone: rightPicks.length > 0 ? "close" : "incorrect",
    headline: `You found ${rightPicks.length} of ${correctIds.size} right answers.`,
    detail: parts.join(" "),
    explanation: question.explanation,
  };
}

function stripLetterVariants(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss");
}

function stripPunctuation(value: string): string {
  return value.replace(/[.,!?;:'"„“”]/g, "").replace(/\s+/g, " ").trim();
}

function fillBlankFeedback(
  question: FillBlankQuestion,
  answer: ExerciseAnswer | undefined
): QuestionFeedback {
  const value = answer?.type === "fill-blank" ? answer.value.trim() : "";
  const normalized = normalizeText(value);
  const primary = question.acceptedAnswers[0] ?? "";
  const primaryKey = stripPunctuation(normalizeText(primary));
  // Other accepted spellings worth naming, dropping ones that differ from the
  // primary only by trailing punctuation (a dictation blank keeps such a pair
  // for grading, but they read as the same spelling).
  const others = question.acceptedAnswers
    .slice(1)
    .filter((accepted) => stripPunctuation(normalizeText(accepted)) !== primaryKey);

  const exact = question.acceptedAnswers.find(
    (accepted) => normalizeText(accepted) === normalized
  );
  if (exact) {
    const typedKey = stripPunctuation(normalized);
    const alsoText = question.acceptedAnswers
      .filter((accepted) => stripPunctuation(normalizeText(accepted)) !== typedKey)
      .join(", ");
    return {
      tone: "correct",
      headline: `"${value}" is right.`,
      detail:
        alsoText.length > 0
          ? `Also accepted: ${alsoText}${/[.!?]$/.test(alsoText) ? "" : "."}`
          : undefined,
      explanation: question.explanation,
    };
  }

  const umlautMatch = question.acceptedAnswers.find(
    (accepted) =>
      stripLetterVariants(normalizeText(accepted)) === stripLetterVariants(normalized)
  );
  if (umlautMatch) {
    return {
      tone: "close",
      headline: "So close. Check the special letters.",
      detail: `You wrote "${value}", but the accepted spelling is "${umlautMatch}". Watch the umlauts (ä, ö, ü) and ß.`,
      explanation: question.explanation,
    };
  }

  const punctuationMatch = question.acceptedAnswers.find(
    (accepted) =>
      normalizeText(stripPunctuation(accepted)) === normalizeText(stripPunctuation(value))
  );
  if (punctuationMatch) {
    return {
      tone: "close",
      headline: "Nearly there. Check the punctuation.",
      detail: `You wrote "${value}". The accepted answer is "${punctuationMatch}".`,
      explanation: question.explanation,
    };
  }

  const extraWordsMatch = question.acceptedAnswers.find((accepted) => {
    const acceptedNorm = normalizeText(accepted);
    return acceptedNorm.length > 0 && normalized.includes(acceptedNorm);
  });
  if (extraWordsMatch) {
    return {
      tone: "close",
      headline: "You wrote more than needed.",
      detail: `"${extraWordsMatch}" on its own is the answer. You wrote "${value}".`,
      explanation: question.explanation,
    };
  }

  const partialMatch = question.acceptedAnswers.find((accepted) => {
    const acceptedNorm = normalizeText(accepted);
    return normalized.length > 1 && acceptedNorm.includes(normalized);
  });
  if (partialMatch) {
    return {
      tone: "close",
      headline: "You have part of it.",
      detail: `You wrote "${value}", but the full answer is "${partialMatch}".`,
      explanation: question.explanation,
    };
  }

  return {
    tone: "incorrect",
    headline: `The accepted answer is "${primary}".`,
    detail: `You wrote "${value}".${
      others.length > 0 ? ` Also accepted: ${others.join(", ")}.` : ""
    }`,
    explanation: question.explanation,
  };
}

function matchingFeedback(
  question: MatchingQuestion,
  answer: ExerciseAnswer | undefined
): QuestionFeedback {
  const chosen = answer?.type === "matching" ? answer.pairs : {};
  const wrong = question.pairs.filter((pair) => chosen[pair.id] !== pair.id);

  if (wrong.length === 0) {
    return {
      tone: "correct",
      headline: `All ${question.pairs.length} pairs matched.`,
      explanation: question.explanation,
    };
  }

  const corrections = wrong.map((pair) => {
    const picked = question.pairs.find((option) => option.id === chosen[pair.id]);
    const base = `"${pair.left}" goes with "${pair.right}"${
      picked ? `, you chose "${picked.right}"` : ""
    }.`;
    return pair.explanation ? `${base} ${pair.explanation}` : base;
  });

  return {
    tone: wrong.length < question.pairs.length ? "close" : "incorrect",
    headline: `${question.pairs.length - wrong.length} of ${question.pairs.length} pairs are right.`,
    detail: corrections.join(" "),
    explanation: question.explanation,
  };
}

function sortFeedback(
  question: SortQuestion,
  answer: ExerciseAnswer | undefined
): QuestionFeedback {
  const placements = answer?.type === "sort" ? answer.placements : {};
  const wrong = question.items.filter(
    (item) => placements[item.id] !== item.bucketId
  );
  const total = question.items.length;

  if (wrong.length === 0) {
    return {
      tone: "correct",
      headline: `All ${total} words are in the right place.`,
      explanation: question.explanation,
    };
  }

  const labelFor = (bucketId: string | undefined) =>
    question.buckets.find((bucket) => bucket.id === bucketId)?.label;

  const corrections = wrong.map((item) => {
    const chosen = labelFor(placements[item.id]);
    const right = labelFor(item.bucketId) ?? item.bucketId;
    const base = chosen
      ? `"${item.text}" goes under ${right}, not ${chosen}.`
      : `"${item.text}" goes under ${right}.`;
    return item.note ? `${base} ${item.note}` : base;
  });

  return {
    tone: wrong.length < total ? "close" : "incorrect",
    headline: `${total - wrong.length} of ${total} words are in the right place.`,
    detail: corrections.join(" "),
    explanation: question.explanation,
  };
}
