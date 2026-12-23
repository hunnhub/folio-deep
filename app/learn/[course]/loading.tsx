/**
 * A guide overview, held in place while it loads.
 *
 * Everything under /learn/[course] is force-dynamic (the private-access
 * cookie), so it cannot be prefetched as a whole. This fallback is prefetched
 * instead, which is what lets a guide open the instant it is clicked. It also
 * stands in for the lesson pages and the topics and review views below it,
 * none of which have a fallback of their own. The shapes follow the overview:
 * the cover beside the title, the reader's place, then the lessons.
 */
export default function CourseLoading() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 sm:px-6">
      <div
        role="status"
        aria-label="Loading guide"
        className="pb-10 pt-8 sm:pb-12 sm:pt-12"
      >
        <div className="skeleton h-3.5 w-20" />
        <div className="mt-8 grid gap-8 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-start md:grid-cols-[15rem_minmax(0,1fr)] md:gap-10">
          <div className="skeleton hidden aspect-[16/9] w-full rounded-lg sm:block" />
          <div className="min-w-0">
            <div className="skeleton h-9 w-[min(100%,26rem)] sm:h-10" />
            <div className="mt-5 max-w-2xl space-y-3">
              <div className="skeleton h-4 w-full" />
              <div className="skeleton h-4 w-[82%]" />
            </div>
            <div className="skeleton mt-5 h-3.5 w-64" />
          </div>
        </div>
      </div>

      <div aria-hidden>
        <div className="h-52 rounded-lg border border-line px-5 pt-4 sm:px-6">
          <div className="skeleton h-3.5 w-32" />
          <div className="skeleton mt-4 h-6 w-[min(100%,20rem)]" />
          <div className="skeleton mt-3 h-3.5 w-28" />
          <div className="skeleton mt-6 h-2.5 w-[min(100%,24rem)]" />
          <div className="skeleton mt-6 h-11 w-40 rounded-lg" />
        </div>

        <div className="space-y-12 py-14">
          {[5, 4].map((rows, section) => (
            <div key={section}>
              <div className="skeleton h-6 w-48" />
              <div className="mt-3 border-t border-line">
                {Array.from({ length: rows }, (_, row) => (
                  <div
                    key={row}
                    className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-line py-4 sm:grid-cols-[2.25rem_minmax(0,1fr)_auto] sm:gap-x-4"
                  >
                    <div className="skeleton h-3.5 w-5" />
                    <div className="skeleton h-4 w-[min(100%,26rem)]" />
                    <div className="skeleton h-3.5 w-12" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
