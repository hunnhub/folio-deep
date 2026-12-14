"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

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
 */
export function FolioMenu({
  labels,
}: {
  labels: {
    menu: string;
    open: string;
  };
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open) {
      if (!el.open) {
        el.showModal();
      }
      return;
    }
    if (el.open) el.close();
  }, [open]);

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
      </dialog>
    </>
  );
}
