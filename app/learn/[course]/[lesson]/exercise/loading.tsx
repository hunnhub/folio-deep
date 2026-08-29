/**
 * An exercise, held in place while it loads.
 *
 * Without this the exercise route would fall back to the lesson skeleton one
 * level up, which draws a sidebar the focused exercise view does not have.
 * `exercise-focus-root` also hides the site header and footer (see globals),
 * so the fallback and the real page occupy the same chrome.
 */
export default function ExerciseLoading() {
  return (
    <div className="exercise-focus-root min-h-dvh bg-paper">
      <div
        role="status"
        aria-label="Loading exercise"
        className="mx-auto max-w-2xl px-5 py-12 sm:py-16"
      >
        <div className="skeleton h-2.5 w-28" />
        <div className="skeleton mt-5 h-8 w-[min(100%,24rem)]" />
        <div className="mt-4 space-y-3">
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-[76%]" />
        </div>

        <div className="mt-10 space-y-3" aria-hidden>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="skeleton h-12 w-full rounded-lg" />
          ))}
        </div>

        <div className="skeleton mt-8 h-11 w-40 rounded-full" aria-hidden />
      </div>
    </div>
  );
}
