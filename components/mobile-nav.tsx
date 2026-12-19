"use client";

import Link from "next/link";
import { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CloseIcon, MenuIcon } from "./learn-icons";
import { PendingDot } from "./link-pending";
import { splitLocale } from "@/lib/i18n/config";

export type MobileNavItem = { href: string; label: string };

const isExternal = (href: string) => /^[a-z][a-z0-9+.-]*:/.test(href);

/**
 * The headline of a drawer link. Carries the same two states as the desktop
 * nav: `active` for where the reader is, `pending` for where they are headed.
 */
function PrimaryLabel({ label, active }: { label: string; active: boolean }) {
  const { pending } = useLinkStatus();
  const lit = active || pending;

  return (
    <span
      className={`font-display text-[1.35rem] font-medium leading-snug transition-colors group-hover:text-accent ${
        lit ? "text-ink" : "text-muted"
      }`}
    >
      <span
        className={`inline-block border-b pb-0.5 ${
          lit ? "border-accent" : "border-transparent"
        }`}
      >
        {label}
      </span>
      <PendingDot />
    </span>
  );
}

/** The same, quieter, for the secondary list. */
function SecondaryLabel({ label }: { label: string }) {
  const { pending } = useLinkStatus();
  return (
    <>
      <span className={pending ? "text-ink" : undefined}>{label}</span>
      <PendingDot />
    </>
  );
}

/**
 * The small-screen menu shared by the site and Deepak Guides headers: a round
 * trigger beside the search and theme controls opens a right-hand drawer with
 * roomy, numbered links, in the same drawer language as the course contents
 * on lessons. Hidden entirely at `sm` and up, where the inline links return.
 *
 * The panel sits at z-65: above the course drawer (z-61) so it wins if both
 * are open, below the search palette (z-70) so Ctrl+K still covers everything.
 */
const hiddenFrom = {
  sm: "sm:hidden",
  lg: "lg:hidden",
} as const;

export function MobileNav({
  heading,
  items,
  secondary,
  labels = { open: "Open menu", close: "Close menu" },
  hideFrom = "sm",
}: {
  /** Label shown at the top of the panel, e.g. "Menu" or "Deepak Guides". */
  heading: string;
  items: readonly MobileNavItem[];
  /** An optional quieter list under the primary links. */
  secondary?: { label: string; items: readonly MobileNavItem[] };
  /** Accessible names for the open and close buttons. */
  labels?: { open: string; close: string };
  /** The breakpoint where the header's inline links take over. */
  hideFrom?: keyof typeof hiddenFrom;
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

  // The drawer dismisses when the new route actually commits, not on the tap.
  // Guides are rendered per request, so closing on tap used to drop the reader
  // back on the page they were already looking at with nothing to show for it;
  // holding the drawer open keeps the tapped link on screen, pending, until
  // its page is ready. This also covers back/forward, which changes pathname.
  //
  // Adjusted during render rather than in an effect: React re-runs this pass
  // before committing, so the drawer is already gone in the same paint that
  // brings in the new page, with no flash of the two together.
  const [settledPath, setSettledPath] = useState(pathname);
  if (settledPath !== pathname) {
    setSettledPath(pathname);
    setOpen(false);
  }

  // Compared without the /de prefix, so a language's home link ("/de") is
  // active on its home page only, exactly like "/" is for English.
  const isActive = (href: string) => {
    if (isExternal(href)) return false;
    const current = splitLocale(pathname).path;
    const target = splitLocale(href).path;
    return (
      current === target ||
      (target !== "/" && current.startsWith(`${target}/`))
    );
  };

  const renderLink = (
    item: MobileNavItem,
    className: string,
    children: React.ReactNode
  ) =>
    isExternal(item.href) ? (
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
        // Tapping the page you are already on changes no route, so nothing
        // would come along later to close the drawer.
        onClick={() => {
          if (pathname === item.href) setOpen(false);
        }}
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
        aria-label={labels.open}
        className={`grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-ink focus-visible:text-ink ${hiddenFrom[hideFrom]}`}
      >
        <MenuIcon className="h-4 w-4" />
      </button>

      {/* `contents`: see the note in course-nav-drawer. Both children are
          position:fixed, so this wrapper should never take part in layout. */}
      <div className={`contents ${hiddenFrom[hideFrom]}`} aria-hidden={!open}>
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
              aria-label={labels.close}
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
                        <PrimaryLabel
                          label={item.label}
                          active={isActive(item.href)}
                        />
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
                        isExternal(item.href) ? (
                          item.label
                        ) : (
                          <SecondaryLabel label={item.label} />
                        )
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
