import type {
  ExerciseAnswer,
  ExerciseAnswers,
  ExerciseQuestion,
  FillBlankQuestion,
  LessonExercise,
  MatchingQuestion,
  MultiChoiceQuestion,
  SingleChoiceQuestion,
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
  return { type: "matching", pairs: {} };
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
    return answer.value.trim().length > 0;
  }
  if (question.type === "matching" && answer.type === "matching") {
    return question.pairs.every((pair) => Boolean(answer.pairs[pair.id]));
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

export function feedbackFor(
  question: ExerciseQuestion,
  answer: ExerciseAnswer | undefined
): string {
  if (question.type === "single-choice") {
    return choiceFeedback(question, answer);
  }
  if (question.type === "multi-choice") {
    return multiChoiceFeedback(question, answer);
  }
  if (question.type === "fill-blank") {
    return fillFeedback(question, answer);
  }
  return matchingFeedback(question, answer);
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
        return `${pair.left} -> ${selected?.right ?? "not chosen"}`;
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
    return question.acceptedAnswers.join(" / ");
  }

  return question.pairs
    .map((pair) => `${pair.left} -> ${pair.right}`)
    .join("; ");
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

  if (answer?.type !== "matching") return false;
  return question.pairs.every((pair) => answer.pairs[pair.id] === pair.id);
}

function normalizeText(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase("de-DE")
    .replace(/\s+/g, " ");
}

function choiceFeedback(
  question: SingleChoiceQuestion,
  answer: ExerciseAnswer | undefined
): string {
  if (answer?.type !== "single-choice" || !answer.optionId) {
    return question.explanation;
  }

  const selected = question.options.find((option) => option.id === answer.optionId);
  return selected?.feedback
    ? `${selected.feedback} ${question.explanation}`
    : question.explanation;
}

function multiChoiceFeedback(
  question: MultiChoiceQuestion,
  answer: ExerciseAnswer | undefined
): string {
  if (answer?.type !== "multi-choice" || answer.optionIds.length === 0) {
    return question.explanation;
  }

  const selectedFeedback = question.options
    .filter((option) => answer.optionIds.includes(option.id))
    .map((option) => option.feedback)
    .filter(Boolean)
    .join(" ");

  return selectedFeedback
    ? `${selectedFeedback} ${question.explanation}`
    : question.explanation;
}

function fillFeedback(
  question: FillBlankQuestion,
  answer: ExerciseAnswer | undefined
): string {
  const accepted = question.acceptedAnswers.join(" / ");
  if (answer?.type !== "fill-blank" || !answer.value.trim()) {
    return `Accepted answer: ${accepted}. ${question.explanation}`;
  }
  return `Your answer: ${answer.value.trim()}. Accepted answer: ${accepted}. ${question.explanation}`;
}

function matchingFeedback(
  question: MatchingQuestion,
  answer: ExerciseAnswer | undefined
): string {
  if (answer?.type !== "matching") return question.explanation;

  const missed = question.pairs
    .filter((pair) => answer.pairs[pair.id] !== pair.id)
    .map((pair) => `${pair.left} -> ${pair.right}`);

  if (missed.length === 0) return question.explanation;
  return `Review these pairs: ${missed.join(", ")}. ${question.explanation}`;
}
