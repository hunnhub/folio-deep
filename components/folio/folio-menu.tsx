"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Monogram } from "@/components/monogram";
import { splitLocale } from "@/lib/i18n/config";

export type FolioMenuItem = {
  href: string;
  label: string;
  /** Lit in apricot: the one call to action in the list. */
  accent?: boolean;
};

/** How long the panel takes to lift away; matches app/folio.css. */
const CLOSE_MS = 560;

/** The link's word, rising out of its line; blinks while its page loads. */
function Word({ item }: { item: FolioMenuItem }) {
  const { pending } = useLinkStatus();
  return (
    <span className="f-menu__word" data-pending={pending || undefined}>
      <span>{item.label}</span>
    </span>
  );
}

/** Two bars that cross into an X; the same mark opens and closes. */
function Bars({ crossed = false }: { crossed?: boolean }) {
  return (
    <span aria-hidden className="f-menu-btn__bars" data-crossed={crossed || undefined}>
      <i />
      <i />
    </span>
  );
}

/**
 * The small-screen menu for the portfolio. A "Menu" button in the header opens
 * a modal <dialog> that drops over the page like a curtain: the same header
 * bar on top (so the close button lands where the menu button was), the
 * pages set as large as the screen allows, then the contact line, the
 * language and the theme. Below `lg` only; wider screens show the links
 * inline.
 *
 * Opening and closing are driven by `open`; an effect keeps the dialog in
 * step and holds it in the top layer until the lift-away has played. A link
 * to another page keeps the menu up, the tapped word blinking, until that
 * page commits, so the curtain lifts on the new page rather than the old one.
 */
export function FolioMenu({
  items,
  home,
  brand,
  labels,
  foot,
}: {
  items: readonly FolioMenuItem[];
  /** Where the brand link goes: "/" or "/de". */
  home: string;
  /** The name beside the monogram. */
  brand: string;
  labels: {
    menu: string;
    open: string;
    close: string;
    closeMenu: string;
    primary: string;
    homeLink: string;
  };
  /** Contact line and tools under the links, rendered by the header. */
  foot: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const closer = useRef<HTMLButtonElement>(null);

  // A route that commits closes the menu in the same render that brings the
  // new page in, so the curtain lifts on the page that was asked for. This
  // also covers back and forward.
  const [settledPath, setSettledPath] = useState(pathname);
  if (settledPath !== pathname) {
    setSettledPath(pathname);
    setOpen(false);
  }

  // Keep the dialog in step with `open`. The closed position is committed
  // before the "open" state so the panel always travels; closing waits for
  // the lift-away before the dialog leaves the top layer.
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open) {
      if (!el.open) {
        el.showModal();
        el.getBoundingClientRect();
      }
      el.dataset.state = "open";
      closer.current?.focus({ preventScroll: true });
      return;
    }
    if (!el.open) return;
    el.dataset.state = "closing";
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(
      () => {
        el.close();
        delete el.dataset.state;
      },
      calm ? 0 : CLOSE_MS
    );
    return () => window.clearTimeout(timer);
  }, [open]);

  // Past `lg` the links are back in the header; a menu left open closes.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 64rem)");
    const onChange = () => {
      if (wide.matches) setOpen(false);
    };
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, []);

  const path = splitLocale(pathname).path;
  const isCurrent = (href: string) => {
    if (href.includes("#")) return false;
    const target = splitLocale(href).path;
    return path === target || (target !== "/" && path.startsWith(`${target}/`));
  };
  // A link to this very page (or an anchor on it) commits no new route, so
  // nothing would come along later to close the menu: close it on the tap.
  const onNavigate = (href: string) => {
    if ((href.split("#")[0] || "/") === pathname) setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="folio-menu"
        aria-label={labels.open}
        className="f-menu-btn lg:hidden"
      >
        <span aria-hidden className="label">
          {labels.menu}
        </span>
        <Bars />
      </button>

      <dialog
        id="folio-menu"
        ref={dialog}
        aria-label={labels.menu}
        className="f-menu folio-stage"
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
      >
        <div className="folio-wrap f-menu__bar">
          <Link
            href={home}
            onClick={() => onNavigate(home)}
            transitionTypes={["folio-menu"]}
            aria-label={`${brand}, ${labels.homeLink}`}
            className="folio-brand"
          >
            <Monogram className="h-8 w-8 shrink-0" />
            <span className="truncate">{brand}</span>
          </Link>
          <button
            ref={closer}
            type="button"
            onClick={() => setOpen(false)}
            aria-label={labels.closeMenu}
            className="f-menu-btn f-menu-btn--close"
          >
            <span aria-hidden className="label">
              {labels.close}
            </span>
            <Bars crossed />
          </button>
        </div>

        <nav aria-label={labels.primary} className="folio-wrap f-menu__nav">
          <ol>
            {items.map((item, index) => (
              <li key={item.href} style={{ "--i": index } as CSSProperties}>
                <Link
                  href={item.href}
                  onClick={() => onNavigate(item.href)}
                  transitionTypes={["folio-menu"]}
                  aria-current={isCurrent(item.href) ? "page" : undefined}
                  className={`f-menu__link${item.accent ? " f-menu__link--accent" : ""}`}
                >
                  <Word item={item} />
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        <div className="folio-wrap f-menu__foot">{foot}</div>
      </dialog>
    </>
  );
}
