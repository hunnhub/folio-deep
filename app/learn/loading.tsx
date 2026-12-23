/**
 * The shelf, held in place while it loads.
 *
 * /learn reads the private-access cookie, so it renders per request and Next
 * cannot prefetch the page itself. This fallback is what makes the click feel
 * instant anyway: Next prefetches the guides layout and this skeleton, so the
 * transition commits the moment the link is pressed and the real shelf swaps
 * in underneath. The shapes mirror the real page so nothing jumps on arrival:
 * the introduction with its portrait, then a group of guides, each a cover
 * plate beside its text.
 */
export default function LearnLoading() {
  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-6">
      <div
        role="status"
        aria-label="Loading guides"
        className="border-b border-line pb-12 pt-12 sm:pb-16 sm:pt-20"
      >
        <div className="skeleton h-10 w-[min(100%,24rem)] sm:h-12" />
        <div className="skeleton mt-3 h-10 w-[min(80%,18rem)] sm:h-12" />
        <div className="mt-7 flex max-w-2xl items-start gap-4">
          <div className="skeleton mt-1 h-14 w-14 shrink-0 rounded-full" />
          <div className="flex-1 space-y-3 pt-1">
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-[92%]" />
            <div className="skeleton h-4 w-[70%]" />
          </div>
        </div>
      </div>

      <div aria-hidden className="py-12 sm:py-16">
        <div className="skeleton h-7 w-56" />
        <div className="skeleton mt-4 h-4 w-[min(100%,30rem)]" />
        <div className="mt-10 space-y-14 sm:space-y-12">
          {Array.from({ length: 2 }, (_, i) => (
            <div
              key={i}
              className="grid gap-5 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-7 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-9"
            >
              <div className="skeleton aspect-[16/9] w-full max-w-md rounded-lg" />
              <div className="min-w-0">
                <div className="skeleton h-7 w-[min(100%,22rem)]" />
                <div className="mt-4 space-y-2.5">
                  <div className="skeleton h-4 w-full" />
                  <div className="skeleton h-4 w-[85%]" />
                </div>
                <div className="skeleton mt-5 h-3.5 w-48" />
                <div className="skeleton mt-3 h-2 w-[min(100%,18rem)]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
