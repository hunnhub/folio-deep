"use client";

import { useRef, useState } from "react";
import { CrossIcon } from "./exam-icons";
import type { ExamBoard } from "./exam-store";

/**
 * The whiteboard of an online exam: one area to type in, one to draw in. It
 * sits beside the question, so the question stays readable while you write.
 */

const EMPTY: ExamBoard = { text: "", strokes: [] };

export function Whiteboard({
  board = EMPTY,
  onChange,
  onClose,
}: {
  board?: ExamBoard;
  onChange: (board: ExamBoard) => void;
  onClose: () => void;
}) {
  const [stroke, setStroke] = useState<number[] | null>(null);
  const pad = useRef<SVGSVGElement>(null);

  function pointAt(event: React.PointerEvent): [number, number] {
    const box = pad.current!.getBoundingClientRect();
    return [Math.round(event.clientX - box.left), Math.round(event.clientY - box.top)];
  }

  function endStroke() {
    if (stroke) onChange({ ...board, strokes: [...board.strokes, stroke] });
    setStroke(null);
  }

  return (
    <aside className="er-board" aria-label="Whiteboard">
      <div className="er-board__head">
        <h2>Whiteboard</h2>
        <button type="button" className="er-tool" onClick={onClose} aria-label="Close the whiteboard">
          <CrossIcon />
        </button>
      </div>
      <textarea
        className="er-board__text"
        aria-label="Notes"
        placeholder="Type here"
        spellCheck={false}
        value={board.text}
        onChange={(event) => onChange({ ...board, text: event.target.value })}
      />
      <svg
        ref={pad}
        className="er-board__pad"
        role="img"
        aria-label="Drawing area"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          const [x, y] = pointAt(event);
          setStroke([x, y, x, y]);
        }}
        onPointerMove={(event) => {
          if (!stroke) return;
          const [x, y] = pointAt(event);
          setStroke((line) => {
            if (!line) return line;
            const [lastX, lastY] = line.slice(-2);
            return Math.hypot(x - lastX, y - lastY) < 2 ? line : [...line, x, y];
          });
        }}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
      >
        {[...board.strokes, ...(stroke ? [stroke] : [])].map((points, i) => (
          <polyline key={i} points={points.join(" ")} />
        ))}
      </svg>
      <div className="er-board__foot">
        <span>{board.strokes.length === 0 ? "Draw with the mouse" : ""}</span>
        <button
          type="button"
          className="er-tool"
          disabled={board.strokes.length === 0}
          onClick={() => onChange({ ...board, strokes: board.strokes.slice(0, -1) })}
        >
          Undo line
        </button>
        <button
          type="button"
          className="er-tool"
          disabled={board.strokes.length === 0 && board.text === ""}
          onClick={() => onChange(EMPTY)}
        >
          Clear all
        </button>
      </div>
    </aside>
  );
}
