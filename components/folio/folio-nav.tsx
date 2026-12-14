"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { splitLocale } from "@/lib/i18n/config";

export type FolioNavItem = {
  href: string;
  label: string;
};

/** The label, underlined while its page is on the way. */
function Label({ item }: { item: FolioNavItem }) {
  const { pending } = useLinkStatus();
  return (
    <span data-pending={pending} className="contents">
      {item.label}
    </span>
  );
}

/**
 * The portfolio's primary links, inline on wide screens. Anchors into the
 * home page ("/#work") are never marked current; pages are, including their
 * children (an essay keeps "Writing" lit). The /de prefix is ignored when
 * comparing, so German pages light the same links.
 */
export function FolioNav({
  items,
  label,
}: {
  items: readonly FolioNavItem[];
  label: string;
}) {
  const path = splitLocale(usePathname()).path;

  return (
    <nav aria-label={label}>
      <ul className="flex items-center gap-5 xl:gap-7">
        {items.map((item) => {
          const target = splitLocale(item.href.split("#")[0] || "/").path;
          const isAnchor = item.href.includes("#");
          const active =
            !isAnchor &&
            (path === target ||
              (target !== "/" && path.startsWith(`${target}/`)));
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="folio-nav-link"
              >
                <Label item={item} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
