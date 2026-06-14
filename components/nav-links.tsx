"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/lib/site";

export function NavLinks() {
  const pathname = usePathname();

  return (
    <ul className="flex items-center gap-1 sm:gap-5">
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
  );
}
