/**
 * A lesson, held in place while it loads.
 *
 * Lessons are the longest render under /learn — Markdown to HTML with syntax
 * highlighting — and, like the rest of the guides, they cannot be prefetched.
 * This mirrors the lesson shell so the sidebar column and the measure of the
 * article are already correct when the real page arrives.
 */
export default function LessonLoading() {
  return (
    <div className="learn-lesson-shell bg-paper lg:h-[calc(100dvh-3.5rem)] lg:overflow-hidden">
      <div className="mx-auto flex max-w-[112rem] flex-col lg:h-full lg:flex-row">
        <aside
          aria-hidden
          className="hidden shrink-0 border-r border-line bg-paper/90 lg:flex lg:h-full lg:w-72 xl:w-80"
        >
          <div className="flex min-h-0 w-full flex-col">
            <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
              <div className="skeleton h-2.5 w-24" />
              <div className="skeleton h-9 w-9 rounded-full" />
            </div>
            <div className="min-h-0 flex-1 space-y-3 px-5 py-6">
              {Array.from({ length: 9 }, (_, i) => (
                <div
                  key={i}
                  className="skeleton h-3.5"
                  style={{ width: `${92 - ((i * 13) % 34)}%` }}
                />
              ))}
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1 lg:h-full">
          <div className="px-5 sm:px-8 lg:px-12 xl:px-16">
            <div
              role="status"
              aria-label="Loading lesson"
              className="mx-auto max-w-3xl py-10 lg:py-16"
            >
              <div className="skeleton h-2.5 w-48" />
              <div className="skeleton mt-5 h-9 w-[min(100%,32rem)]" />
              <div className="skeleton mt-4 h-5 w-[min(100%,26rem)]" />
              <div className="skeleton mt-6 h-2.5 w-24" />

              <hr className="rule mt-8" />

              <div aria-hidden className="mt-10 space-y-3">
                {[
                  "100%", "96%", "88%", "100%", "72%",
                  "100%", "92%", "84%", "100%", "64%",
                ].map((width, i) => (
                  <div key={i} className="skeleton h-4" style={{ width }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
