"use client";

import { useLinkStatus } from "next/link";

/**
 * Click receipts for links whose destination is rendered per request.
 *
 * Everything under /learn reads the private-access cookie, so Next cannot
 * prefetch those routes outright. Their `loading.tsx` fallbacks make the
 * transition commit immediately once the shared shell is in hand, but on a
 * cold or slow connection there is still a gap between the press and anything
 * changing — long enough for a reader to assume the tap was missed and press
 * again. `useLinkStatus` reports the pending phase of the nearest ancestor
 * <Link>, which is why these are components rather than props.
 *
 * Both must be rendered inside a <Link>.
 */

/**
 * A dot that holds its place in the layout at all times and only fades in
 * after 120ms (see `.link-pending`), so a prefetched route never flashes it
 * and no text shifts on the line.
 */
export function PendingDot() {
  const { pending } = useLinkStatus();
  return <span aria-hidden className="link-pending" data-pending={pending} />;
}

/**
 * A row or card title that takes the accent colour while its page loads, with
 * the dot trailing it. For lists where the whole row is the target and the
 * title is the thing the reader actually pressed.
 */
export function PendingTitle({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const { pending } = useLinkStatus();
  return (
    <span className={`${className} ${pending ? "!text-accent" : ""}`}>
      {children}
      <PendingDot />
    </span>
  );
}
