export type ExerciseMode = "practice" | "timed";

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
  type: "single-choice" | "multi-choice" | "fill-blank" | "matching";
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

export type ExerciseQuestion =
  | SingleChoiceQuestion
  | MultiChoiceQuestion
  | FillBlankQuestion
  | MatchingQuestion;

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
  | { type: "matching"; pairs: Record<string, string> };

export type ExerciseAnswers = Record<string, ExerciseAnswer>;
