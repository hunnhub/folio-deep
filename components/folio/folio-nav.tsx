"use client";

import Link from "next/link";

export type FolioNavItem = {
  href: string;
  label: string;
};

export function FolioNav({
  items,
  label,
}: {
  items: readonly FolioNavItem[];
  label: string;
}) {
  return (
    <nav aria-label={label}>
      <ul className="flex items-center gap-5 xl:gap-7">
        {items.map((item) => {
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className="folio-nav-link"
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
