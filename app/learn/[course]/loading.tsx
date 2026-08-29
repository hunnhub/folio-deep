/**
 * A guide overview, held in place while it loads.
 *
 * Everything under /learn/[course] is force-dynamic (the private-access
 * cookie), so it cannot be prefetched as a whole. This fallback is prefetched
 * instead, which is what lets a guide open the instant it is clicked. It also
 * stands in for the lesson pages and the topics and review views below it,
 * none of which have a fallback of their own.
 */
export default function CourseLoading() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 sm:px-6">
      <div
        role="status"
        aria-label="Loading guide"
        className="grid gap-8 border-b border-line py-12 sm:py-20 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-12"
      >
        <div className="min-w-0">
          <div className="skeleton h-2.5 w-24" />
          <div className="skeleton mt-6 h-10 w-[min(100%,28rem)]" />
          <div className="mt-5 max-w-2xl space-y-3">
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-[82%]" />
          </div>
          <div className="skeleton mt-6 h-2.5 w-56" />
        </div>
        <div className="skeleton h-32 w-full rounded-xl" />
      </div>

      <div aria-hidden className="max-w-4xl space-y-10 py-10 sm:py-12">
        {[5, 4].map((rows, section) => (
          <div key={section}>
            <div className="skeleton mb-3 h-2.5 w-32" />
            <div className="border-t border-line">
              {Array.from({ length: rows }, (_, row) => (
                <div
                  key={row}
                  className="grid gap-2 border-b border-line py-4 sm:grid-cols-[2rem_minmax(0,1fr)_auto] sm:items-baseline sm:gap-4"
                >
                  <div className="skeleton h-2.5 w-6" />
                  <div className="skeleton h-4 w-[min(100%,26rem)]" />
                  <div className="skeleton hidden h-2.5 w-14 sm:block" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
