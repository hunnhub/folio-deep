"use client";

import type { RefObject } from "react";

/**
 * The characters a German keyboard has that most others do not. Lowercase
 * first (by far the most common), then the capitals a sentence or noun needs.
 */
const GERMAN_CHARACTERS = ["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"] as const;

/**
 * A small helper row for typing German on a keyboard without umlaut keys. It
 * inserts a character at the caret of the input it is pointed at, keeping focus
 * and cursor position so typing flows uninterrupted. Used by the exercise
 * blanks and the vocabulary review, wherever a learner types German.
 */
export function GermanCharPad({
  inputRef,
  value,
  onChange,
  disabled,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  function insert(character: string) {
    const input = inputRef.current;
    if (!input) {
      onChange(value + character);
      return;
    }

    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? value.length;
    const next = value.slice(0, start) + character + value.slice(end);
    onChange(next);

    // The input is controlled, so restore focus and place the caret just after
    // the inserted letter once React has written the new value back.
    const caret = start + character.length;
    requestAnimationFrame(() => {
      input.focus();
      try {
        input.setSelectionRange(caret, caret);
      } catch {
        // Some input types do not support selection ranges; focus is enough.
      }
    });
  }

  return (
    <div
      className="mt-2 flex flex-wrap gap-1.5"
      role="group"
      aria-label="Insert German letters"
    >
      {GERMAN_CHARACTERS.map((character) => (
        <button
          key={character}
          type="button"
          tabIndex={-1}
          disabled={disabled}
          // Keep the input focused so the caret does not jump on click.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => insert(character)}
          aria-label={`Insert ${character}`}
          className="grid h-9 w-9 place-items-center rounded-md border border-line bg-paper text-base text-muted transition-colors enabled:cursor-pointer enabled:hover:border-line-strong enabled:hover:text-ink disabled:opacity-40"
        >
          {character}
        </button>
      ))}
    </div>
  );
}
