export type ExerciseMode = "practice" | "timed" | "exam";

/**
 * A course whose meta.json has an `examRoom` block runs every practice set as
 * a simulation of the real test (components/exam-room) instead of offering
 * practice and timed modes. Questions are grouped for the score report by the
 * first number in their `skill` ("Task 1.4" belongs to domain "1").
 */
export type ExamRoomDomain = {
  code: string;
  title: string;
  /** Share of the real exam in percent, for the readiness meter. */
  weight?: number;
};

export type ExamRoomConfig = {
  /** The real exam's name, shown in the exam room's top bar. */
  examName: string;
  /** What the report calls a group of questions, e.g. "Domain". */
  sectionLabel: string;
  domains: ExamRoomDomain[];
  /** Rough share of correct answers needed to pass; the readiness meter's line. Default 70. */
  passPercent?: number;
  /** The real exam's pace, for the start page: e.g. 65 questions in 90 minutes. */
  pace?: { questions: number; minutes: number };
  /**
   * What the real test screen has, tool by tool, so the start page can say
   * which parts of this room are the real thing and which are only a study
   * aid. Tools left out are not compared.
   */
  realScreen?: Partial<Record<ExamTool, string>>;
  /** Shown before the clock of a full-length mock starts: what exam day is like. */
  examDay?: string[];
};

export const EXAM_TOOLS = [
  "clock",
  "flag",
  "move",
  "review",
  "board",
  "display",
  "aids",
] as const;
export type ExamTool = (typeof EXAM_TOOLS)[number];

export type ExerciseOption = {
  id: string;
  text: string;
  feedback?: string;
};

export type ExerciseGlossaryTerm = {
  term: string;
  meaning: string;
  note?: string;
};

export type ExerciseQuestionBase = {
  id: string;
  type: "single-choice" | "multi-choice" | "fill-blank" | "matching" | "sort";
  title?: string;
  prompt: string;
  context?: string;
  skill?: string;
  points?: number;
  explanation: string;
};

export type SingleChoiceQuestion = ExerciseQuestionBase & {
  type: "single-choice";
  options: ExerciseOption[];
  correctOptionId: string;
};

export type MultiChoiceQuestion = ExerciseQuestionBase & {
  type: "multi-choice";
  options: ExerciseOption[];
  correctOptionIds: string[];
};

export type FillBlankQuestion = ExerciseQuestionBase & {
  type: "fill-blank";
  acceptedAnswers: string[];
  placeholder?: string;
  /**
   * German text spoken aloud when this blank is run as dictation (Diktat).
   * Optional authoring override; the drill layer can also derive it from a
   * gap sentence. See lib/exercise-drills.ts.
   */
  speech?: string;
  /** Marks this blank as a listen-and-type dictation prompt. */
  dictation?: boolean;
  /**
   * Marks this blank as a sentence builder: the learner arranges the words in
   * `tokens` into the sentence instead of typing it. The assembled sentence is
   * still graded against `acceptedAnswers`. See lib/exercise-drills.ts.
   */
  builder?: boolean;
  /** The word tiles offered for a builder blank, already shuffled. */
  tokens?: string[];
};

export type MatchingPair = {
  id: string;
  left: string;
  right: string;
  explanation?: string;
};

export type MatchingQuestion = ExerciseQuestionBase & {
  type: "matching";
  pairs: MatchingPair[];
};

export type SortBucket = {
  id: string;
  label: string;
};

export type SortItem = {
  id: string;
  text: string;
  /** The id of the bucket this item belongs in. */
  bucketId: string;
  note?: string;
};

/**
 * Sort each item into its correct bucket (e.g. nouns into der / die / das).
 * Unlike matching, several items can share a bucket, so it needs its own
 * many-to-one grader rather than the bijective matching one.
 */
export type SortQuestion = ExerciseQuestionBase & {
  type: "sort";
  buckets: SortBucket[];
  items: SortItem[];
};

export type ExerciseQuestion =
  | SingleChoiceQuestion
  | MultiChoiceQuestion
  | FillBlankQuestion
  | MatchingQuestion
  | SortQuestion;

export type LessonExercise = {
  courseSlug: string;
  lessonSlug: string;
  title: string;
  description: string;
  level: string;
  estimatedMinutes: number;
  timeLimitMinutes?: number;
  passingScorePercent: number;
  sourceBasis?: string[];
  glossary?: ExerciseGlossaryTerm[];
  questions: ExerciseQuestion[];
  variants?: ExerciseVariant[];
  /** Set from the course's meta.json; see ExamRoomConfig. */
  examRoom?: ExamRoomConfig;
};

export type ExerciseVariant = {
  id: string;
  title: string;
  description?: string;
  estimatedMinutes?: number;
  timeLimitMinutes?: number;
  questions: ExerciseQuestion[];
};

export type LessonExerciseSummary = Omit<LessonExercise, "questions"> & {
  questionCount: number;
  totalPoints: number;
  variantCount: number;
};

export type ExerciseAnswer =
  | { type: "single-choice"; optionId?: string }
  | { type: "multi-choice"; optionIds: string[] }
  | { type: "fill-blank"; value: string }
  | { type: "matching"; pairs: Record<string, string> }
  | { type: "sort"; placements: Record<string, string> };

export type ExerciseAnswers = Record<string, ExerciseAnswer>;
