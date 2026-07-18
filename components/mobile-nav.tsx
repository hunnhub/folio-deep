"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CloseIcon, MenuIcon } from "./learn-icons";

export type MobileNavItem = { href: string; label: string };

/**
 * The small-screen menu shared by the site and Deepak Guides headers: a round
 * trigger beside the search and theme controls opens a right-hand drawer with
 * roomy, numbered links, in the same drawer language as the course contents
 * on lessons. Hidden entirely at `sm` and up, where the inline links return.
 *
 * The panel sits at z-65: above the course drawer (z-61) so it wins if both
 * are open, below the search palette (z-70) so Ctrl+K still covers everything.
 */
export function MobileNav({
  heading,
  items,
  secondary,
}: {
  /** Label shown at the top of the panel, e.g. "Menu" or "Deepak Guides". */
  heading: string;
  items: readonly MobileNavItem[];
  /** An optional quieter list under the primary links. */
  secondary?: { label: string; items: readonly MobileNavItem[] };
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // While open: lock body scroll and close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Leaving the page through history (back/forward) dismisses the menu.
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const renderLink = (
    item: MobileNavItem,
    className: string,
    children: React.ReactNode
  ) =>
    /^[a-z][a-z0-9+.-]*:/.test(item.href) ? (
      <a
        href={item.href}
        onClick={() => setOpen(false)}
        rel="me noopener noreferrer"
        className={className}
      >
        {children}
      </a>
    ) : (
      <Link
        href={item.href}
        onClick={() => setOpen(false)}
        aria-current={isActive(item.href) ? "page" : undefined}
        className={className}
      >
        {children}
      </Link>
    );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Open menu"
        className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-ink focus-visible:text-ink sm:hidden"
      >
        <MenuIcon className="h-4 w-4" />
      </button>

      <div className="sm:hidden" aria-hidden={!open}>
        {/* Backdrop */}
        <div
          onClick={() => setOpen(false)}
          className={`fixed inset-0 z-[64] bg-ink/40 transition-opacity duration-300 ${
            open ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        />

        {/* Panel */}
        <div
          role="dialog"
          aria-modal="true"
          aria-label={heading}
          className={`fixed inset-y-0 right-0 z-[65] flex w-[min(86vw,20rem)] flex-col border-l border-line bg-paper shadow-2xl transition-transform duration-300 ease-out ${
            open ? "translate-x-0" : "pointer-events-none translate-x-full"
          }`}
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-5">
            <span className="label text-[0.6rem]">{heading}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="scrollbar-slim flex-1 overflow-y-auto px-5 py-4">
            <nav aria-label={heading}>
              <ul>
                {items.map((item, index) => (
                  <li key={item.href} className="border-b border-line">
                    {renderLink(
                      item,
                      "group grid grid-cols-[2rem_minmax(0,1fr)] items-baseline py-4",
                      <>
                        <span className="label text-[0.6rem] text-faint">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span
                          className={`font-display text-[1.35rem] font-medium leading-snug transition-colors group-hover:text-accent ${
                            isActive(item.href) ? "text-ink" : "text-muted"
                          }`}
                        >
                          <span
                            className={`inline-block border-b pb-0.5 ${
                              isActive(item.href)
                                ? "border-accent"
                                : "border-transparent"
                            }`}
                          >
                            {item.label}
                          </span>
                        </span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </nav>

            {secondary && secondary.items.length > 0 && (
              <div className="mt-8">
                <p className="label mb-2 text-[0.6rem]">{secondary.label}</p>
                <ul>
                  {secondary.items.map((item) => (
                    <li key={item.href}>
                      {renderLink(
                        item,
                        `block py-2.5 text-sm leading-snug transition-colors hover:text-ink ${
                          isActive(item.href) ? "text-ink" : "text-muted"
                        }`,
                        item.label
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
