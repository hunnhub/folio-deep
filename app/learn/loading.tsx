/**
 * The shelf, held in place while it loads.
 *
 * /learn reads the private-access cookie, so it renders per request and Next
 * cannot prefetch the page itself. This fallback is what makes the click feel
 * instant anyway: Next prefetches the guides layout and this skeleton, so the
 * transition commits the moment the link is pressed and the real shelf swaps
 * in underneath. The shapes mirror the real page so nothing jumps on arrival.
 */
export default function LearnLoading() {
  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-6">
      <div
        role="status"
        aria-label="Loading guides"
        className="border-b border-line py-16 sm:py-20"
      >
        <div className="skeleton h-2.5 w-24" />
        <div className="skeleton mt-6 h-11 w-[min(100%,22rem)]" />
        <div className="mt-6 max-w-2xl space-y-3">
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-[94%]" />
          <div className="skeleton h-4 w-[78%]" />
        </div>
      </div>

      <div aria-hidden className="grid gap-6 py-12 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div
            key={i}
            className="flex flex-col overflow-hidden rounded-2xl border border-line"
          >
            <div className="skeleton aspect-[16/9] w-full rounded-none border-b border-line" />
            <div className="flex flex-1 flex-col p-6">
              <div className="skeleton h-6 w-[70%]" />
              <div className="mt-4 flex-1 space-y-2.5">
                <div className="skeleton h-3.5 w-full" />
                <div className="skeleton h-3.5 w-[88%]" />
              </div>
              <div className="skeleton mt-6 h-2.5 w-40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
