import fs from "fs";
import path from "path";
import { getLessonExercise } from "./exercises";
import type { ExerciseQuestion } from "./exercise-types";
import { parseQuestion } from "./lesson-blocks/cloud-kit/exam-question";
import {
  examQuestionId,
  lessonQuestionId,
  stemHash,
  taskOfSkill,
} from "./question-ids";

/**
 * Every exam-style question of a lesson, in one plain shape, so the review
 * page can ask again the ones the reader missed: the questions written inline
 * in the lesson (```exam-question fences) and every set of its exam
 * simulation. Server only: reads the course files.
 */

export type BankOption = {
  id: string;
  text: string;
  correct: boolean;
  why?: string;
};

export type BankQuestion = {
  id: string;
  lesson: string;
  lessonTitle: string;
  from: "lesson" | "exam";
  /** Where it was first met: "In the lesson", or the simulation's name and set. */
  source: string;
  prompt: string;
  context?: string;
  /** How many options are correct: 1 for single answer, 2 or more for "Select TWO". */
  choose: number;
  options: BankOption[];
  rule: string;
  task?: string;
};

const COURSES_DIR = path.join(process.cwd(), "content", "courses");
const FENCE = /^```exam-question[^\n]*\n([\s\S]*?)^```[ \t]*$/gm;
const LETTERS = "abcdefgh";

function inlineQuestions(
  courseSlug: string,
  lessonSlug: string,
  lessonTitle: string,
): BankQuestion[] {
  const file = path.join(COURSES_DIR, courseSlug, `${lessonSlug}.md`);
  if (!fs.existsSync(file)) return [];
  const markdown = fs.readFileSync(file, "utf8");
  const out: BankQuestion[] = [];
  for (const match of markdown.matchAll(FENCE)) {
    try {
      const spec = parseQuestion(match[1]);
      out.push({
        id: lessonQuestionId(lessonSlug, stemHash(spec.stem)),
        lesson: lessonSlug,
        lessonTitle,
        from: "lesson",
        source: "In the lesson",
        prompt: spec.stem,
        choose: spec.choose,
        options: spec.options.map((option, i) => ({
          id: LETTERS[i],
          text: option.text,
          correct: option.correct,
          why: option.why,
        })),
        rule: spec.rule ?? "",
        ...(spec.task ? { task: spec.task } : {}),
      });
    } catch {
      // An invalid block already fails the lesson page; nothing to serve here.
    }
  }
  return out;
}

function fromExercise(
  question: ExerciseQuestion,
  id: string,
  lessonSlug: string,
  lessonTitle: string,
  source: string,
): BankQuestion | null {
  if (question.type !== "single-choice" && question.type !== "multi-choice")
    return null;
  const correct =
    question.type === "single-choice"
      ? [question.correctOptionId]
      : question.correctOptionIds;
  const task = taskOfSkill(question.skill)?.task;
  return {
    id,
    lesson: lessonSlug,
    lessonTitle,
    from: "exam",
    source,
    prompt: question.prompt,
    ...(question.context ? { context: question.context } : {}),
    choose: correct.length,
    options: question.options.map((option) => ({
      id: option.id,
      text: option.text,
      correct: correct.includes(option.id),
      ...(option.feedback ? { why: option.feedback } : {}),
    })),
    rule: question.explanation,
    ...(task ? { task } : {}),
  };
}

function simulationQuestions(
  courseSlug: string,
  lessonSlug: string,
  lessonTitle: string,
): BankQuestion[] {
  const exercise = getLessonExercise(courseSlug, lessonSlug);
  if (!exercise) return [];
  // The same sets, with the same ids, as the exam room's examVariants().
  const names = [
    "first set",
    "second set",
    "third set",
    "fourth set",
    "fifth set",
  ];
  const sets = [
    { id: "version-1", title: names[0], questions: exercise.questions },
    ...(exercise.variants ?? []).map((variant, i) => ({
      id: variant.id,
      title: /^version\s*\d+$/i.test(variant.title)
        ? (names[i + 1] ?? `set ${i + 2}`)
        : variant.title,
      questions: variant.questions,
    })),
  ];
  const several = sets.length > 1;
  return sets.flatMap((set) =>
    set.questions
      .map((question) =>
        fromExercise(
          question,
          examQuestionId(lessonSlug, set.id, question.id),
          lessonSlug,
          lessonTitle,
          several ? `Exam simulation, ${set.title}` : "Exam simulation",
        ),
      )
      .filter((q): q is BankQuestion => q !== null),
  );
}

export function getLessonQuestions(
  courseSlug: string,
  lessonSlug: string,
  lessonTitle: string,
): BankQuestion[] {
  return [
    ...inlineQuestions(courseSlug, lessonSlug, lessonTitle),
    ...simulationQuestions(courseSlug, lessonSlug, lessonTitle),
  ];
}
