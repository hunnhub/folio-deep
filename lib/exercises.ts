import fs from "node:fs";
import path from "node:path";
import { isCourseVisible, type CourseVisibilityOptions } from "./courses";
import { EXAM_TOOLS } from "./exercise-types";
import type {
  ExamRoomConfig,
  ExerciseOption,
  ExerciseGlossaryTerm,
  ExerciseQuestion,
  ExerciseVariant,
  FillBlankQuestion,
  LessonExercise,
  LessonExerciseSummary,
  MatchingPair,
  MatchingQuestion,
  MultiChoiceQuestion,
  SingleChoiceQuestion,
  SortBucket,
  SortItem,
  SortQuestion,
} from "./exercise-types";

const COURSES_DIR = path.join(process.cwd(), "content", "courses");

function isSafeSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-]*$/i.test(slug);
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map((item) => String(item).trim()).filter(Boolean)
    : [];
}

function normalizeOptions(value: unknown): ExerciseOption[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((option) => {
      if (!option || typeof option !== "object") return null;
      const raw = option as Record<string, unknown>;
      const id = asString(raw.id);
      const text = asString(raw.text);
      if (!id || !text) return null;
      const feedback = asString(raw.feedback);
      return feedback ? { id, text, feedback } : { id, text };
    })
    .filter((option): option is ExerciseOption => option !== null);
}

function normalizePairs(value: unknown): MatchingPair[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((pair) => {
      if (!pair || typeof pair !== "object") return null;
      const raw = pair as Record<string, unknown>;
      const id = asString(raw.id);
      const left = asString(raw.left);
      const right = asString(raw.right);
      if (!id || !left || !right) return null;
      const explanation = asString(raw.explanation);
      return explanation
        ? { id, left, right, explanation }
        : { id, left, right };
    })
    .filter((pair): pair is MatchingPair => pair !== null);
}

function normalizeBuckets(value: unknown): SortBucket[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((bucket) => {
      if (!bucket || typeof bucket !== "object") return null;
      const raw = bucket as Record<string, unknown>;
      const id = asString(raw.id);
      const label = asString(raw.label);
      if (!id || !label) return null;
      return { id, label };
    })
    .filter((bucket): bucket is SortBucket => bucket !== null);
}

function normalizeItems(value: unknown, bucketIds: Set<string>): SortItem[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const raw = item as Record<string, unknown>;
      const id = asString(raw.id);
      const text = asString(raw.text);
      const bucketId = asString(raw.bucketId);
      // An item pointing at a missing bucket is a data error, so drop it rather
      // than let it grade as always wrong.
      if (!id || !text || !bucketId || !bucketIds.has(bucketId)) return null;
      const note = asString(raw.note);
      return note ? { id, text, bucketId, note } : { id, text, bucketId };
    })
    .filter((item): item is SortItem => item !== null);
}

function normalizeGlossary(value: unknown): ExerciseGlossaryTerm[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const raw = item as Record<string, unknown>;
      const term = asString(raw.term);
      const meaning = asString(raw.meaning);
      if (!term || !meaning) return null;
      const note = asString(raw.note);
      return note ? { term, meaning, note } : { term, meaning };
    })
    .filter((item): item is ExerciseGlossaryTerm => item !== null);
}

function normalizeVariants(value: unknown): ExerciseVariant[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const raw = item as Record<string, unknown>;
      const id = asString(raw.id);
      const title = asString(raw.title);
      const questions = Array.isArray(raw.questions)
        ? raw.questions
            .map(normalizeQuestion)
            .filter((q): q is ExerciseQuestion => q !== null)
        : [];
      if (!id || !title || questions.length === 0) return null;

      const description = asString(raw.description);
      const estimatedMinutes = asNumber(raw.estimatedMinutes);
      const timeLimitMinutes = asNumber(raw.timeLimitMinutes);

      return {
        id,
        title,
        ...(description ? { description } : {}),
        ...(estimatedMinutes ? { estimatedMinutes } : {}),
        ...(timeLimitMinutes ? { timeLimitMinutes } : {}),
        questions,
      };
    })
    .filter((item): item is ExerciseVariant => item !== null);
}

function normalizeQuestion(value: unknown): ExerciseQuestion | null {
  if (!value || typeof value !== "object") return null;

  const raw = value as Record<string, unknown>;
  const id = asString(raw.id);
  const prompt = asString(raw.prompt);
  const explanation = asString(raw.explanation);
  const type = asString(raw.type);

  if (!id || !prompt || !explanation) return null;

  const base = {
    id,
    prompt,
    explanation,
    title: asString(raw.title),
    context: asString(raw.context),
    skill: asString(raw.skill),
    points: asNumber(raw.points),
  };

  if (type === "single-choice") {
    const options = normalizeOptions(raw.options);
    const correctOptionId = asString(raw.correctOptionId);
    if (!correctOptionId || !options.some((o) => o.id === correctOptionId)) {
      return null;
    }
    return {
      ...base,
      type,
      options,
      correctOptionId,
    } satisfies SingleChoiceQuestion;
  }

  if (type === "multi-choice") {
    const options = normalizeOptions(raw.options);
    const optionIds = new Set(options.map((option) => option.id));
    const correctOptionIds = asStringArray(raw.correctOptionIds).filter((id) =>
      optionIds.has(id)
    );
    if (correctOptionIds.length === 0) return null;
    return {
      ...base,
      type,
      options,
      correctOptionIds,
    } satisfies MultiChoiceQuestion;
  }

  if (type === "fill-blank") {
    const acceptedAnswers = asStringArray(raw.acceptedAnswers);
    if (acceptedAnswers.length === 0) return null;
    const speech = asString(raw.speech);
    const tokens = asStringArray(raw.tokens);
    return {
      ...base,
      type,
      acceptedAnswers,
      placeholder: asString(raw.placeholder),
      ...(speech ? { speech } : {}),
      ...(raw.dictation === true ? { dictation: true } : {}),
      ...(raw.builder === true ? { builder: true } : {}),
      ...(tokens.length > 0 ? { tokens } : {}),
    } satisfies FillBlankQuestion;
  }

  if (type === "matching") {
    const pairs = normalizePairs(raw.pairs);
    if (pairs.length < 2) return null;
    return {
      ...base,
      type,
      pairs,
    } satisfies MatchingQuestion;
  }

  if (type === "sort") {
    const buckets = normalizeBuckets(raw.buckets);
    if (buckets.length < 2) return null;
    const items = normalizeItems(
      raw.items,
      new Set(buckets.map((bucket) => bucket.id))
    );
    if (items.length < 2) return null;
    return {
      ...base,
      type,
      buckets,
      items,
    } satisfies SortQuestion;
  }

  return null;
}

/**
 * The course-wide exam room settings from meta.json, or undefined when the
 * course keeps the classic practice and timed runner.
 */
export function readExamRoom(courseSlug: string): ExamRoomConfig | undefined {
  if (!isSafeSlug(courseSlug)) return undefined;
  const file = path.join(COURSES_DIR, courseSlug, "meta.json");
  if (!fs.existsSync(file)) return undefined;
  try {
    const meta = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>;
    const raw = meta.examRoom;
    if (!raw || typeof raw !== "object") return undefined;
    const room = raw as Record<string, unknown>;
    const examName = asString(room.examName);
    if (!examName) return undefined;
    const domains = Array.isArray(room.domains)
      ? room.domains
          .map((item) => {
            if (!item || typeof item !== "object") return null;
            const d = item as Record<string, unknown>;
            const code = asString(String(d.code ?? ""));
            const title = asString(d.title);
            const weight = asNumber(d.weight);
            return code && title ? { code, title, ...(weight ? { weight } : {}) } : null;
          })
          .filter((d): d is { code: string; title: string; weight?: number } => d !== null)
      : [];
    const pace =
      room.pace && typeof room.pace === "object"
        ? (room.pace as Record<string, unknown>)
        : null;
    const paceQuestions = asNumber(pace?.questions);
    const paceMinutes = asNumber(pace?.minutes);
    const passPercent = asNumber(room.passPercent);
    const screen =
      room.realScreen && typeof room.realScreen === "object"
        ? (room.realScreen as Record<string, unknown>)
        : {};
    const realScreen = Object.fromEntries(
      EXAM_TOOLS.flatMap((tool) => {
        const text = asString(screen[tool]);
        return text ? [[tool, text]] : [];
      })
    ) as ExamRoomConfig["realScreen"];
    const examDay = asStringArray(room.examDay);
    return {
      examName,
      sectionLabel: asString(room.sectionLabel) ?? "Section",
      domains,
      ...(passPercent ? { passPercent } : {}),
      ...(paceQuestions && paceMinutes
        ? { pace: { questions: paceQuestions, minutes: paceMinutes } }
        : {}),
      ...(realScreen && Object.keys(realScreen).length > 0 ? { realScreen } : {}),
      ...(examDay && examDay.length > 0 ? { examDay } : {}),
    };
  } catch {
    return undefined;
  }
}

function exercisePath(courseSlug: string, lessonSlug: string): string | null {
  if (!isSafeSlug(courseSlug) || !isSafeSlug(lessonSlug)) return null;
  return path.join(COURSES_DIR, courseSlug, "exercises", `${lessonSlug}.json`);
}

function normalizeExercise(
  courseSlug: string,
  lessonSlug: string,
  value: unknown
): LessonExercise | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;

  const title = asString(raw.title);
  const description = asString(raw.description);
  const level = asString(raw.level) ?? "A1";
  const estimatedMinutes = asNumber(raw.estimatedMinutes) ?? 10;
  const passingScorePercent = asNumber(raw.passingScorePercent) ?? 70;
  const questions = Array.isArray(raw.questions)
    ? raw.questions
        .map(normalizeQuestion)
        .filter((q): q is ExerciseQuestion => q !== null)
    : [];
  const variants = normalizeVariants(raw.variants);

  if (!title || !description || questions.length === 0) return null;
  const examRoom = readExamRoom(courseSlug);

  return {
    courseSlug,
    lessonSlug,
    title,
    description,
    level,
    estimatedMinutes,
    ...(asNumber(raw.timeLimitMinutes)
      ? { timeLimitMinutes: asNumber(raw.timeLimitMinutes) }
      : {}),
    passingScorePercent,
    sourceBasis: asStringArray(raw.sourceBasis),
    glossary: normalizeGlossary(raw.glossary),
    questions,
    ...(variants.length > 0 ? { variants } : {}),
    ...(examRoom ? { examRoom } : {}),
  };
}

export function getLessonExercise(
  courseSlug: string,
  lessonSlug: string
): LessonExercise | null {
  const file = exercisePath(courseSlug, lessonSlug);
  if (!file || !fs.existsSync(file)) return null;

  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    return normalizeExercise(courseSlug, lessonSlug, raw);
  } catch {
    return null;
  }
}

export function getLessonExerciseSummary(
  courseSlug: string,
  lessonSlug: string
): LessonExerciseSummary | null {
  const exercise = getLessonExercise(courseSlug, lessonSlug);
  if (!exercise) return null;

  const { questions, ...summary } = exercise;
  return {
    ...summary,
    questionCount: questions.length,
    totalPoints: questions.reduce((sum, q) => sum + (q.points ?? 1), 0),
    variantCount: 1 + (exercise.variants?.length ?? 0),
  };
}

export function getAllExerciseParams(
  options: CourseVisibilityOptions = {}
): {
  course: string;
  lesson: string;
}[] {
  if (!fs.existsSync(COURSES_DIR)) return [];

  return fs
    .readdirSync(COURSES_DIR, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        isSafeSlug(entry.name) &&
        isCourseVisible(entry.name, options)
    )
    .flatMap((entry) => {
      const exercisesDir = path.join(COURSES_DIR, entry.name, "exercises");
      if (!fs.existsSync(exercisesDir)) return [];

      return fs
        .readdirSync(exercisesDir)
        .filter((file) => file.endsWith(".json"))
        .map((file) => file.replace(/\.json$/, ""))
        .filter(isSafeSlug)
        .map((lesson) => ({ course: entry.name, lesson }));
    });
}

export function exerciseHref(courseSlug: string, lessonSlug: string): string {
  return `/learn/${courseSlug}/${lessonSlug}/exercise`;
}
