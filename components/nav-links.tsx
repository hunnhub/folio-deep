"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = {
  href: string;
  label: string;
};

type ReadingRoute = {
  segment: string;
  depth: number;
};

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
  const segments = pathname.split("/").filter(Boolean);
  const isReading = readingRoutes.some(
    (route) => segments[0] === route.segment && segments.length === route.depth
  );
  if (isReading) return null;

  return (
    <>
      <ul className="flex items-center gap-1 sm:gap-4">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`label block px-2 py-2 transition-colors hover:text-ink ${
                  active ? "!text-ink" : ""
                }`}
              >
                <span
                  className={`inline-block border-b pb-0.5 ${
                    active ? "border-accent" : "border-transparent"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <span aria-hidden className="mx-1 hidden h-5 w-px bg-line sm:block" />
    </>
  );
}
