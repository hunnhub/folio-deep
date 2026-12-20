"use client";

import Link from "next/link";
import { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { PendingDot } from "./link-pending";
import { splitLocale } from "@/lib/i18n/config";

type NavItem = {
  href: string;
  label: string;
};

type ReadingRoute = {
  segment: string;
  depth: number;
};

/**
 * The label of a nav link, plus its two states. `active` is where the reader
 * is; `pending` is where they are going and have not arrived yet. Both draw
 * the same accent rule under the word, so a click reads as "this one is
 * yours now" the moment it lands, rather than after the server replies.
 *
 * `useLinkStatus` only reports for the <Link> above it, so this has to be its
 * own component rather than logic inside NavLinks.
 */
function NavLinkLabel({ label, active }: { label: string; active: boolean }) {
  const { pending } = useLinkStatus();

  return (
    <>
      <span
        className={`inline-block border-b pb-0.5 transition-colors ${
          active || pending ? "border-accent" : "border-transparent"
        }`}
      >
        {label}
      </span>
      <PendingDot />
    </>
  );
}

export function NavLinks({
  items,
  readingRoutes,
}: {
  items: readonly NavItem[];
  readingRoutes: readonly ReadingRoute[];
}) {
  const pathname = usePathname();

  // On a focused reading page (a single essay or a course lesson) the primary
  // nav is hidden so nothing pulls the reader away mid-article. The wordmark
  // (home) and the in-page back links are enough to get out.
  // The language prefix is not part of the route: /de/writing/x reads like
  // /writing/x.
  const path = splitLocale(pathname).path;
  const segments = path.split("/").filter(Boolean);
  const isReading = readingRoutes.some(
    (route) => segments[0] === route.segment && segments.length === route.depth
  );
  if (isReading) return null;

  return (
    <>
      <ul className="flex items-center gap-1 sm:gap-4">
        {items.map((item) => {
          const target = splitLocale(item.href).path;
          const active =
            path === target ||
            (target !== "/" && path.startsWith(`${target}/`));
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`label block px-2 py-2 transition-colors hover:text-ink ${
                  active ? "!text-ink" : ""
                }`}
              >
                <NavLinkLabel label={item.label} active={active} />
              </Link>
            </li>
          );
        })}
      </ul>
      <span aria-hidden className="mx-1 hidden h-5 w-px bg-line sm:block" />
    </>
  );
}
