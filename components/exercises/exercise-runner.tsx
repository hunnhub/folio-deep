"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useCallback, useMemo, useState, useEffect } from "react";
import type {
  ExerciseAnswer,
  ExerciseAnswers,
  ExerciseMode,
  ExerciseVariant,
  LessonExercise,
} from "@/lib/exercise-types";
import {
  buildDrillQuestions,
  countDrillQuestions,
  type ExerciseDrill,
} from "@/lib/exercise-drills";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  FlagIcon,
  HeadphonesIcon,
  HistoryIcon,
  InfoIcon,
  KeyboardIcon,
  LayersIcon,
  ListIcon,
  PencilIcon,
  SparklesIcon,
  TargetIcon,
  TilesIcon,
  TimerIcon,
  XCircleIcon,
} from "@/components/learn-icons";
import { ExerciseQuestionCard } from "./exercise-question-card";
import { ExerciseResults } from "./exercise-results";
import {
  answerIsReady,
  scoreExercise,
  scoreQuestion,
} from "./exercise-utils";
import { useExerciseAttempts } from "./use-exercise-attempts";

type ExerciseStage = "setup" | "active" | "results";

type RunnerSettings = {
  mode: ExerciseMode;
  feedback: "manual" | "after-submit";
  timed: boolean;
  drill: ExerciseDrill;
};

type ActiveExercise = LessonExercise & {
  activeVariantId: string;
  activeVariantTitle: string;
};

const SET_NAMES = [
  "First set",
  "Second set",
  "Third set",
  "Fourth set",
  "Fifth set",
  "Sixth set",
  "Seventh set",
  "Eighth set",
];

function setNameFor(index: number): string {
  return SET_NAMES[index] ?? `Set ${index + 1}`;
}

/** Turns legacy "Version N" titles (stored data and old attempts) into natural set names. */
function naturalSetTitle(rawTitle: string, index: number): string {
  return /^version\s*\d+$/i.test(rawTitle.trim()) ? setNameFor(index) : rawTitle;
}

function naturalAttemptTitle(rawTitle: string): string {
  const match = rawTitle.trim().match(/^version\s*(\d+)$/i);
  if (!match) return rawTitle;
  return setNameFor(Number.parseInt(match[1], 10) - 1);
}

export function ExerciseRunner({
  backHref,
  courseTitle,
  exercise,
  lessonTitle,
}: {
  backHref: string;
  courseTitle: string;
  exercise: LessonExercise;
  lessonTitle: string;
}) {
  const variants = useMemo(() => exerciseVariants(exercise), [exercise]);
  const [stage, setStage] = useState<ExerciseStage>("setup");
  const [settings, setSettings] = useState<RunnerSettings | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState(variants[0].id);
  const [activeVariantId, setActiveVariantId] = useState(variants[0].id);
  const [activeDrill, setActiveDrill] = useState<ExerciseDrill>("choose");
  const [answers, setAnswers] = useState<ExerciseAnswers>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [flagged, setFlagged] = useState<Set<string>>(() => new Set());
  const [checkedQuestions, setCheckedQuestions] = useState<Set<string>>(
    () => new Set()
  );
  const [reviewing, setReviewing] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number | null>(null);
  const [attemptSaved, setAttemptSaved] = useState(false);
  const { attempts, hydrated, recordAttempt } = useExerciseAttempts(
    exercise.courseSlug,
    exercise.lessonSlug
  );

  const selectedVariant =
    variants.find((variant) => variant.id === selectedVariantId) ?? variants[0];
  const activeVariant =
    variants.find((variant) => variant.id === activeVariantId) ?? selectedVariant;
  const activeExercise = useMemo<ActiveExercise>(
    () => ({
      ...exercise,
      questions: buildDrillQuestions(activeVariant.questions, activeDrill),
      estimatedMinutes: activeVariant.estimatedMinutes ?? exercise.estimatedMinutes,
      timeLimitMinutes:
        activeVariant.timeLimitMinutes ?? exercise.timeLimitMinutes,
      activeVariantId: activeVariant.id,
      activeVariantTitle: activeVariant.title,
    }),
    [activeDrill, activeVariant, exercise]
  );
  // Typed drills only make sense for a language course; the counts also gate the
  // buttons so a set with nothing to type or hear never offers an empty run.
  const german = exercise.courseSlug.startsWith("german");
  const typedCount = useMemo(
    () => countDrillQuestions(selectedVariant.questions, "type"),
    [selectedVariant]
  );
  const dictationCount = useMemo(
    () => countDrillQuestions(selectedVariant.questions, "dictation"),
    [selectedVariant]
  );
  const orderCount = useMemo(
    () => countDrillQuestions(selectedVariant.questions, "order"),
    [selectedVariant]
  );
  const currentQuestion = activeExercise.questions[currentIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const answeredCount = useMemo(
    () =>
      activeExercise.questions.filter((question) =>
        answerIsReady(question, answers[question.id])
      ).length,
    [activeExercise.questions, answers]
  );
  const score = useMemo(
    () => scoreExercise(activeExercise, answers),
    [activeExercise, answers]
  );
  const missedIndexes = useMemo(
    () =>
      activeExercise.questions
        .map((question, index) =>
          scoreQuestion(question, answers[question.id]).correct ? -1 : index
        )
        .filter((index) => index >= 0),
    [activeExercise.questions, answers]
  );
  const unansweredCount = activeExercise.questions.length - answeredCount;
  const currentChecked = currentQuestion
    ? checkedQuestions.has(currentQuestion.id)
    : false;
  const showFeedback = reviewing || currentChecked || stage === "results";
  const canCheckManually =
    settings?.feedback === "manual" && !reviewing && Boolean(currentQuestion);

  const finish = useCallback(() => {
    if (attemptSaved || !settings) {
      setStage("results");
      return;
    }

    const durationSeconds = startedAt
      ? Math.max(0, Math.round((Date.now() - startedAt) / 1000))
      : 0;

    recordAttempt({
      courseSlug: exercise.courseSlug,
      lessonSlug: exercise.lessonSlug,
      exerciseTitle: exercise.title,
      variantId: activeExercise.activeVariantId,
      variantTitle: activeExercise.activeVariantTitle,
      mode: settings.mode,
      durationSeconds,
      scorePercent: score.percent,
      earned: score.earned,
      possible: score.possible,
      correctCount: score.correctCount,
      questionCount: activeExercise.questions.length,
      passed: score.percent >= exercise.passingScorePercent,
      flaggedCount: flagged.size,
    });

    setElapsedSeconds(durationSeconds);
    setAttemptSaved(true);
    setReviewing(false);
    setStage("results");
  }, [
    activeExercise.activeVariantId,
    activeExercise.activeVariantTitle,
    activeExercise.questions.length,
    attemptSaved,
    exercise.courseSlug,
    exercise.lessonSlug,
    exercise.passingScorePercent,
    exercise.title,
    flagged.size,
    recordAttempt,
    score.correctCount,
    score.earned,
    score.percent,
    score.possible,
    settings,
    startedAt,
  ]);

  useEffect(() => {
    if (
      stage !== "active" ||
      reviewing ||
      !settings?.timed ||
      secondsLeft === null
    ) {
      return;
    }

    if (secondsLeft <= 0) return;

    const id = window.setInterval(() => {
      setSecondsLeft((value) => {
        if (value === null) return value;
        if (value <= 1) {
          window.clearInterval(id);
          finish();
          return 0;
        }
        return value - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [finish, reviewing, secondsLeft, settings?.timed, stage]);

  function start(
    mode: ExerciseMode,
    variant: ExerciseVariant = selectedVariant,
    drill: ExerciseDrill = "choose"
  ) {
    const timed = mode === "timed";
    setActiveVariantId(variant.id);
    setActiveDrill(drill);
    setSettings({
      mode,
      timed,
      feedback: timed ? "after-submit" : "manual",
      drill,
    });
    setAnswers({});
    setCurrentIndex(0);
    setFlagged(new Set());
    setCheckedQuestions(new Set());
    setReviewing(false);
    setAttemptSaved(false);
    setElapsedSeconds(null);
    setStartedAt(Date.now());
    setSecondsLeft(
      timed
        ? (variant.timeLimitMinutes ?? exercise.timeLimitMinutes ?? 10) * 60
        : null
    );
    setStage("active");
    window.scrollTo({ top: 0 });
  }

  function retake() {
    if (!settings) return;
    setSelectedVariantId(activeVariant.id);
    start(settings.mode, activeVariant, settings.drill);
  }

  function updateAnswer(questionId: string, answer: ExerciseAnswer) {
    setAnswers((current) => ({ ...current, [questionId]: answer }));
    if (settings?.feedback === "manual" && !reviewing) {
      setCheckedQuestions((current) => {
        if (!current.has(questionId)) return current;
        const next = new Set(current);
        next.delete(questionId);
        return next;
      });
    }
  }

  function toggleFlag(questionId: string) {
    setFlagged((current) => {
      const next = new Set(current);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  }

  function goTo(index: number) {
    setCurrentIndex(
      Math.max(0, Math.min(index, activeExercise.questions.length - 1))
    );
  }

  function checkCurrentAnswer() {
    if (!currentQuestion || !answerIsReady(currentQuestion, currentAnswer)) return;
    setCheckedQuestions((current) => new Set(current).add(currentQuestion.id));
  }

  function reviewQuestion(index: number) {
    setCurrentIndex(index);
    setReviewing(true);
    setStage("active");
    window.scrollTo({ top: 0 });
  }

  function reviewNextMissed() {
    const next =
      missedIndexes.find((index) => index > currentIndex) ?? missedIndexes[0];
    if (typeof next === "number") goTo(next);
  }

  useEffect(() => {
    if (stage !== "active") return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest("input, textarea, select, [contenteditable=true]")
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(currentIndex - 1);
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(currentIndex + 1);
        return;
      }
      if (event.key.toLowerCase() === "f" && currentQuestion) {
        toggleFlag(currentQuestion.id);
        return;
      }
      if (/^[1-9]$/.test(event.key) && currentQuestion) {
        const optionIndex = Number.parseInt(event.key, 10) - 1;
        if (currentQuestion.type === "single-choice") {
          const option = currentQuestion.options[optionIndex];
          if (option) {
            updateAnswer(currentQuestion.id, {
              type: "single-choice",
              optionId: option.id,
            });
          }
        } else if (currentQuestion.type === "multi-choice") {
          const option = currentQuestion.options[optionIndex];
          if (option) {
            const selected =
              currentAnswer?.type === "multi-choice"
                ? new Set(currentAnswer.optionIds)
                : new Set<string>();
            if (selected.has(option.id)) selected.delete(option.id);
            else selected.add(option.id);
            updateAnswer(currentQuestion.id, {
              type: "multi-choice",
              optionIds: [...selected],
            });
          }
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, currentIndex, currentQuestion, currentAnswer, settings, reviewing]);

  if (stage === "setup") {
    return (
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 py-6 sm:px-6 lg:py-10">
        <ExerciseTopBar backHref={backHref} courseTitle={courseTitle} />

        <main className="grid flex-1 gap-8 py-10 lg:grid-cols-[1fr_22rem] lg:items-start">
          <section>
            <p className="label">{exercise.level} exercise</p>
            <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              {exercise.title}
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
              {exercise.description}
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              <MetaChip icon={<ListIcon className="h-3.5 w-3.5" />}>
                {selectedVariant.questions.length} questions
              </MetaChip>
              <MetaChip icon={<ClockIcon className="h-3.5 w-3.5" />}>
                about {selectedVariant.estimatedMinutes ?? exercise.estimatedMinutes}{" "}
                min
              </MetaChip>
              <MetaChip icon={<TargetIcon className="h-3.5 w-3.5" />}>
                {exercise.passingScorePercent}% to pass
              </MetaChip>
              {variants.length > 1 && (
                <MetaChip icon={<LayersIcon className="h-3.5 w-3.5" />}>
                  {variants.length} question sets
                </MetaChip>
              )}
            </div>

            <VariantPicker
              selectedVariantId={selectedVariantId}
              variants={variants}
              onSelect={setSelectedVariantId}
            />

            {exercise.sourceBasis && exercise.sourceBasis.length > 0 && (
              <div className="mt-8 rounded-xl border border-line bg-surface/45 p-5">
                <p className="label flex items-center gap-1.5 text-[0.62rem]">
                  <InfoIcon className="h-3.5 w-3.5" />
                  How this compares to the real exam
                </p>
                <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
                  {exercise.sourceBasis.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            <AttemptHistory attempts={attempts} hydrated={hydrated} />
          </section>

          <aside className="grid gap-3 lg:sticky lg:top-8">
            <p className="label text-[0.62rem]">How do you want to run it?</p>
            <ModeButton
              description={`Answer at your own pace and check each answer as you go. Starts the ${selectedVariant.title.toLowerCase()}.`}
              icon={<PencilIcon className="h-4 w-4" />}
              label="Practice"
              meta="Untimed"
              onClick={() => start("practice")}
            />
            <ModeButton
              description="A countdown runs and all feedback waits for the results screen, like the real exam."
              icon={<TimerIcon className="h-4 w-4" />}
              label="Timed test"
              meta={`${selectedVariant.timeLimitMinutes ?? exercise.timeLimitMinutes ?? 10} minutes`}
              onClick={() => start("timed")}
            />

            {german && (typedCount > 0 || dictationCount > 0 || orderCount > 0) && (
              <p className="label mt-2 text-[0.62rem] text-faint">
                More ways to practice
              </p>
            )}
            {german && typedCount > 0 && (
              <ModeButton
                description="Type the missing word in each sentence instead of choosing it. Same checker as the blanks, with a helper for the umlauts."
                icon={<KeyboardIcon className="h-4 w-4" />}
                label="Type it"
                meta={`${typedCount} to type`}
                onClick={() => start("practice", selectedVariant, "type")}
              />
            )}
            {german && orderCount > 0 && (
              <ModeButton
                description="Hear a sentence, then tap its words into the right order. Trains word order with no typing (Satzbau)."
                icon={<TilesIcon className="h-4 w-4" />}
                label="Build the sentence"
                meta={`${orderCount} to build`}
                onClick={() => start("practice", selectedVariant, "order")}
              />
            )}
            {german && dictationCount > 0 && (
              <ModeButton
                description="Hear a sentence, then type what you heard. Trains listening and spelling at once (Diktat)."
                icon={<HeadphonesIcon className="h-4 w-4" />}
                label="Listen and type"
                meta={`${dictationCount} to hear`}
                onClick={() => start("practice", selectedVariant, "dictation")}
              />
            )}
          </aside>
        </main>
      </div>
    );
  }

  if (stage === "results") {
    return (
      <ExerciseResults
        answers={answers}
        durationSeconds={elapsedSeconds ?? undefined}
        exercise={activeExercise}
        flagged={flagged}
        mode={settings?.mode ?? "practice"}
        onRestart={() => setStage("setup")}
        onRetake={retake}
        onReviewQuestion={reviewQuestion}
        onReviewFirstMissed={() => reviewQuestion(missedIndexes[0] ?? 0)}
        variantTitle={activeExercise.activeVariantTitle}
      />
    );
  }

  return (
    <div className="mx-auto min-h-dvh max-w-6xl px-5 py-5 sm:px-6 lg:py-8">
      <ExerciseTopBar
        backHref={backHref}
        courseTitle={courseTitle}
        rightSlot={
          <>
            {settings?.timed && secondsLeft !== null && !reviewing && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium tabular-nums ${
                  secondsLeft <= 60
                    ? "border-accent bg-surface text-accent motion-safe:animate-pulse"
                    : "border-line bg-paper text-ink"
                }`}
              >
                <ClockIcon className="h-4 w-4" />
                {formatTime(secondsLeft)}
              </span>
            )}
            {reviewing && (
              <button
                type="button"
                onClick={() => setStage("results")}
                className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-ink"
              >
                Back to results
              </button>
            )}
          </>
        }
      />

      <main className="mt-8 grid gap-6 lg:grid-cols-[15rem_1fr]">
        <aside className="lg:sticky lg:top-8 lg:self-start">
          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="label text-[0.58rem]">{lessonTitle}</p>
            <p className="mt-2 text-xs text-muted">
              {activeExercise.activeVariantTitle} ·{" "}
              {settings?.timed ? "timed test" : "practice"}
            </p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{
                  width: `${Math.round(
                    (answeredCount / activeExercise.questions.length) * 100
                  )}%`,
                }}
              />
            </div>
            <p className="mt-3 text-xs text-muted">
              {answeredCount} of {activeExercise.questions.length} answered
              {flagged.size > 0 ? ` · ${flagged.size} flagged` : ""}
            </p>

            <div className="mt-5 grid grid-cols-5 gap-2 lg:grid-cols-4">
              {activeExercise.questions.map((question, index) => {
                const answered = answerIsReady(question, answers[question.id]);
                const active = index === currentIndex;
                const correct = reviewing
                  ? scoreQuestion(question, answers[question.id]).correct
                  : null;
                return (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => goTo(index)}
                    aria-label={`Go to question ${index + 1}`}
                    aria-current={active ? "true" : undefined}
                    className={`relative grid h-9 cursor-pointer place-items-center rounded-md border text-xs font-medium transition-colors ${
                      active
                        ? "border-accent bg-accent text-paper"
                        : correct === true
                          ? "border-[#2f7e63] bg-[#edf7f1] text-[#225d49] dark:bg-[#153127] dark:text-[#9ed7be]"
                          : correct === false
                            ? "border-accent bg-surface text-accent"
                            : answered
                              ? "border-line-strong bg-surface text-ink"
                              : "border-line text-muted hover:border-line-strong hover:text-ink"
                    }`}
                  >
                    {index + 1}
                    {flagged.has(question.id) && (
                      <span
                        aria-hidden
                        className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-accent-strong"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <p className="label mt-4 flex items-center gap-1.5 text-[0.55rem] text-faint">
              <FlagIcon className="h-3 w-3" />
              Dot marks a flagged question
            </p>
          </div>
        </aside>

        <section>
          {reviewing && currentQuestion && (
            <ReviewBanner
              correct={scoreQuestion(currentQuestion, currentAnswer).correct}
              missedCount={missedIndexes.length}
              onBack={() => setStage("results")}
              onNextMissed={reviewNextMissed}
            />
          )}

          {currentQuestion && (
            <ExerciseQuestionCard
              answer={currentAnswer}
              current
              flagged={flagged.has(currentQuestion.id)}
              german={german}
              glossary={exercise.glossary}
              index={currentIndex}
              onAnswerChange={(answer) =>
                updateAnswer(currentQuestion.id, answer)
              }
              onRequestCheck={
                canCheckManually && !currentChecked ? checkCurrentAnswer : undefined
              }
              onToggleFlag={() => toggleFlag(currentQuestion.id)}
              question={currentQuestion}
              showFeedback={showFeedback}
              total={activeExercise.questions.length}
            />
          )}

          {currentIndex === activeExercise.questions.length - 1 &&
            unansweredCount > 0 &&
            !reviewing && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface/45 px-4 py-3 text-sm text-muted">
                <span>
                  {unansweredCount === 1
                    ? "One question is still unanswered."
                    : `${unansweredCount} questions are still unanswered.`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const first = activeExercise.questions.findIndex(
                      (question) => !answerIsReady(question, answers[question.id])
                    );
                    if (first >= 0) goTo(first);
                  }}
                  className="cursor-pointer rounded-full border border-line-strong px-3 py-1.5 text-xs text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  Jump to it
                </button>
              </div>
            )}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => goTo(currentIndex - 1)}
              disabled={currentIndex === 0}
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm text-muted transition-colors enabled:cursor-pointer enabled:hover:border-line-strong enabled:hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" />
              Previous
            </button>

            <div className="flex flex-wrap gap-3 sm:justify-end">
              {canCheckManually && currentQuestion && (
                <button
                  type="button"
                  onClick={checkCurrentAnswer}
                  disabled={!answerIsReady(currentQuestion, currentAnswer)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-5 py-2 text-sm font-medium text-ink transition-colors enabled:cursor-pointer enabled:hover:border-accent enabled:hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CheckIcon className="h-4 w-4" />
                  {currentChecked ? "Checked" : "Check answer"}
                </button>
              )}

              {currentIndex < activeExercise.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goTo(currentIndex + 1)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ink px-5 py-2 text-sm font-medium text-paper transition-opacity hover:opacity-90"
                >
                  Next
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finish}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ink px-5 py-2 text-sm font-medium text-paper transition-opacity hover:opacity-90"
                >
                  <CheckCircleIcon className="h-4 w-4" />
                  See my results
                </button>
              )}
              {currentIndex < activeExercise.questions.length - 1 && !reviewing && (
                <button
                  type="button"
                  onClick={finish}
                  className="cursor-pointer rounded-full border border-line-strong px-5 py-2 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  Finish early
                </button>
              )}
            </div>
          </div>

          <p className="label mt-6 hidden items-center gap-1.5 text-[0.58rem] text-faint lg:flex">
            <KeyboardIcon className="h-3.5 w-3.5" />
            Shortcuts: arrow keys move between questions, 1 to 9 pick an answer,
            F flags the question
          </p>
        </section>
      </main>
    </div>
  );
}

function exerciseVariants(
  exercise: LessonExercise
): [ExerciseVariant, ...ExerciseVariant[]] {
  const extras = (exercise.variants ?? []).map((variant, index) => ({
    ...variant,
    title: naturalSetTitle(variant.title, index + 1),
  }));

  return [
    {
      id: "version-1",
      title: setNameFor(0),
      description: "The original mix of questions from this lesson.",
      estimatedMinutes: exercise.estimatedMinutes,
      timeLimitMinutes: exercise.timeLimitMinutes,
      questions: exercise.questions,
    },
    ...extras,
  ];
}

function MetaChip({
  children,
  icon,
}: {
  children: ReactNode;
  icon: ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-medium text-muted">
      <span className="text-faint">{icon}</span>
      {children}
    </span>
  );
}

function ExerciseTopBar({
  backHref,
  courseTitle,
  rightSlot,
}: {
  backHref: string;
  courseTitle: string;
  rightSlot?: ReactNode;
}) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-line pb-4">
      <Link
        href={backHref}
        className="label inline-flex items-center gap-1.5 transition-colors hover:text-ink"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" /> {courseTitle}
      </Link>
      <div className="flex items-center gap-2">{rightSlot}</div>
    </header>
  );
}

function VariantPicker({
  onSelect,
  selectedVariantId,
  variants,
}: {
  onSelect: (id: string) => void;
  selectedVariantId: string;
  variants: ExerciseVariant[];
}) {
  if (variants.length <= 1) return null;

  return (
    <section className="mt-8">
      <p className="label mb-3 text-[0.62rem]">Pick a question set</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {variants.map((variant) => {
          const active = selectedVariantId === variant.id;
          return (
            <button
              key={variant.id}
              type="button"
              onClick={() => onSelect(variant.id)}
              aria-pressed={active}
              className={`relative cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                active
                  ? "border-accent bg-surface text-ink"
                  : "border-line bg-paper text-muted hover:border-line-strong hover:text-ink"
              }`}
            >
              {active && (
                <CheckCircleIcon className="absolute right-4 top-4 h-4.5 w-4.5 text-accent" />
              )}
              <span className="block pr-7 font-display text-lg font-semibold">
                {variant.title}
              </span>
              <span className="mt-1 block text-xs leading-relaxed">
                {variant.description ?? "A fresh set of questions on the same topic."}
              </span>
              <span className="label mt-3 block text-[0.55rem] text-faint">
                {variant.questions.length} questions · about{" "}
                {variant.estimatedMinutes ?? 10} min
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function AttemptHistory({
  attempts,
  hydrated,
}: {
  attempts: ReturnType<typeof useExerciseAttempts>["attempts"];
  hydrated: boolean;
}) {
  const recent = attempts.slice(0, 4);
  const best = attempts.reduce(
    (max, attempt) => Math.max(max, attempt.scorePercent),
    0
  );

  return (
    <section className="mt-8 rounded-xl border border-line bg-paper p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="label flex items-center gap-1.5 text-[0.62rem]">
            <HistoryIcon className="h-3.5 w-3.5" />
            Your attempts
          </p>
          <p className="mt-1 text-sm text-muted">
            Saved privately in this browser.
          </p>
        </div>
        {hydrated && attempts.length > 0 && (
          <span className="label inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[0.55rem] text-faint">
            {attempts.some((attempt) => attempt.passed) && (
              <SparklesIcon className="h-3 w-3 text-accent" />
            )}
            best {best}% · {attempts.length}{" "}
            {attempts.length === 1 ? "attempt" : "attempts"}
          </span>
        )}
      </div>

      {hydrated && recent.length > 0 ? (
        <ol className="mt-4 grid gap-3">
          {recent.map((attempt) => (
            <li
              key={attempt.id}
              className="grid gap-2 rounded-lg border border-line bg-surface/45 p-3 sm:grid-cols-[1fr_auto] sm:items-center"
            >
              <div>
                <p className="text-sm font-medium text-ink">
                  {naturalAttemptTitle(attempt.variantTitle)} ·{" "}
                  {attempt.mode === "timed" ? "timed test" : "practice"}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                  {new Date(attempt.completedAt).toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  <span className="inline-flex items-center gap-1">
                    <ClockIcon className="h-3 w-3" />
                    {formatDuration(attempt.durationSeconds)}
                  </span>
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  attempt.passed
                    ? "border-[#2f7e63] bg-[#edf7f1] text-[#225d49] dark:bg-[#153127] dark:text-[#9ed7be]"
                    : "border-accent bg-paper text-muted"
                }`}
              >
                {attempt.passed ? (
                  <CheckCircleIcon className="h-3.5 w-3.5" />
                ) : (
                  <XCircleIcon className="h-3.5 w-3.5" />
                )}
                {attempt.scorePercent}%
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 rounded-lg border border-line bg-surface/45 p-3 text-sm text-muted">
          No attempts yet. Finish a set and it will show up here.
        </p>
      )}
    </section>
  );
}

function ReviewBanner({
  correct,
  missedCount,
  onBack,
  onNextMissed,
}: {
  correct: boolean;
  missedCount: number;
  onBack: () => void;
  onNextMissed: () => void;
}) {
  return (
    <section className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-strong bg-surface/45 px-4 py-3">
      <p className="flex items-center gap-2 text-sm font-medium text-ink">
        {correct ? (
          <CheckCircleIcon className="h-4.5 w-4.5 text-[#2f7e63] dark:text-[#9ed7be]" />
        ) : (
          <XCircleIcon className="h-4.5 w-4.5 text-accent" />
        )}
        {correct
          ? "You got this one right."
          : "This is one to review."}
      </p>
      <div className="flex flex-wrap gap-2">
        {missedCount > 0 && (
          <button
            type="button"
            onClick={onNextMissed}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line-strong px-3 py-1.5 text-xs text-ink transition-colors hover:border-accent hover:text-accent"
          >
            Next missed question
            <ArrowRightIcon className="h-3 w-3" />
          </button>
        )}
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-full bg-ink px-3 py-1.5 text-xs text-paper transition-opacity hover:opacity-90"
        >
          Back to results
        </button>
      </div>
    </section>
  );
}

function ModeButton({
  description,
  icon,
  label,
  meta,
  onClick,
}: {
  description: string;
  icon: ReactNode;
  label: string;
  meta: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group cursor-pointer rounded-xl border border-line bg-paper p-5 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_18px_45px_rgba(31,30,27,0.07)]"
    >
      <span className="flex items-center justify-between">
        <span className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface/55 text-accent">
          {icon}
        </span>
        <span className="label text-[0.58rem] text-faint">{meta}</span>
      </span>
      <span className="mt-3 block font-display text-2xl font-semibold text-ink">
        {label}
      </span>
      <span className="mt-2 block text-sm leading-relaxed text-muted">
        {description}
      </span>
      <ArrowRightIcon
        aria-hidden
        className="mt-4 h-4 w-4 text-accent transition-transform duration-200 group-hover:translate-x-1"
      />
    </button>
  );
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest > 0 ? `${minutes}m ${rest}s` : `${minutes}m`;
}
