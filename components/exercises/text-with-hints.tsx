"use client";

import { useMemo, useState } from "react";
import type { ExerciseGlossaryTerm } from "@/lib/exercise-types";

type TextPiece =
  | { type: "text"; text: string }
  | { type: "term"; text: string; term: ExerciseGlossaryTerm };

export function TextWithHints({
  className,
  glossary,
  interactive = true,
  text,
}: {
  className?: string;
  glossary?: ExerciseGlossaryTerm[];
  interactive?: boolean;
  text: string;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const pieces = useMemo(() => splitText(text, glossary ?? []), [glossary, text]);

  if (pieces.every((piece) => piece.type === "text")) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className}>
      {pieces.map((piece, index) => {
        if (piece.type === "text") return <span key={`${piece.text}-${index}`}>{piece.text}</span>;

        const key = `${piece.term.term}-${index}`;
        const label = `${piece.term.term}: ${piece.term.meaning}`;

        if (!interactive) {
          return (
            <span
              key={key}
              title={label}
              className="cursor-help border-b border-dotted border-accent text-ink"
            >
              {piece.text}
            </span>
          );
        }

        return (
          <span key={key} className="relative inline-block">
            <button
              type="button"
              onBlur={() => setOpenKey((current) => (current === key ? null : current))}
              onClick={() => setOpenKey((current) => (current === key ? null : key))}
              className="cursor-help border-b border-dotted border-accent text-ink decoration-dotted outline-none transition-colors hover:text-accent focus-visible:text-accent"
              aria-describedby={openKey === key ? `${key}-hint` : undefined}
            >
              {piece.text}
            </button>
            {openKey === key && (
              <span
                id={`${key}-hint`}
                role="tooltip"
                className="absolute bottom-full left-1/2 z-30 mb-2 w-max max-w-[14rem] -translate-x-1/2 rounded-md border border-line bg-ink px-3 py-2 text-center text-xs font-medium leading-snug text-paper shadow-lg"
              >
                <span className="block text-[0.68rem] uppercase tracking-[0.08em] text-paper/70">
                  {piece.term.term}
                </span>
                <span className="mt-1 block">{piece.term.meaning}</span>
                {piece.term.note && (
                  <span className="mt-1 block text-paper/70">{piece.term.note}</span>
                )}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

function splitText(text: string, glossary: ExerciseGlossaryTerm[]): TextPiece[] {
  if (glossary.length === 0 || text.length === 0) return [{ type: "text", text }];

  const terms = [...glossary].sort((a, b) => b.term.length - a.term.length);
  const pieces: TextPiece[] = [];
  let index = 0;

  while (index < text.length) {
    const match = terms.find((term) =>
      text.toLocaleLowerCase("de-DE").startsWith(
        term.term.toLocaleLowerCase("de-DE"),
        index
      )
    );

    if (!match) {
      const last = pieces[pieces.length - 1];
      if (last?.type === "text") last.text += text[index];
      else pieces.push({ type: "text", text: text[index] ?? "" });
      index += 1;
      continue;
    }

    pieces.push({
      type: "term",
      text: text.slice(index, index + match.term.length),
      term: match,
    });
    index += match.term.length;
  }

  return pieces;
}
