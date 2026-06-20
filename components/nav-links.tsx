"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/lib/site";

export function NavLinks() {
  const pathname = usePathname();

  // On a focused reading page (a single essay or a course lesson) the primary
  // nav is hidden so nothing pulls the reader away mid-article. The wordmark
  // (home) and the in-page back links are enough to get out.
  const segments = pathname.split("/").filter(Boolean);
  const isReading =
    (segments[0] === "writing" && segments.length === 2) ||
    (segments[0] === "learn" && segments.length === 3);
  if (isReading) return null;

  return (
    <>
      <ul className="flex items-center gap-1 sm:gap-4">
        {site.nav.map((item) => {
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
