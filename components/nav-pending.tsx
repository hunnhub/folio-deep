"use client";

import { useLinkStatus } from "next/link";

/**
 * A click receipt for a nav link whose destination is not ready yet.
 *
 * Routes under /learn read the private-access cookie, so they render per
 * request and Next skips prefetching them. Their `loading.tsx` fallbacks make
 * the transition commit immediately once the shared shell has been fetched,
 * but on a cold or slow connection there is still a gap between the click and
 * anything on screen changing — long enough for a reader to assume the click
 * was missed and press again.
 *
 * `useLinkStatus` reports the pending phase of the nearest ancestor <Link>.
 * The dot is always in the layout and only fades in after 120ms (see
 * `.nav-pending`), so a prefetched route never flashes it.
 *
 * Must be rendered inside a <Link>.
 */
export function NavPending() {
  const { pending } = useLinkStatus();
  return <span aria-hidden className="nav-pending" data-pending={pending} />;
}
