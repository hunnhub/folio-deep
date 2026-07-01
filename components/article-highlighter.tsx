"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Medium-style highlighting. Select text in an article to highlight it; the
 * highlight is saved in the browser (localStorage), restored on return, and
 * listed in a small panel. Built on `web-highlighter` for robust range
 * serialization across the DOM. Code blocks and diagrams are excluded; prose
 * tables are highlightable so readers can mark values inside them.
 */

type HighlightSource = {
  id: string;
  text: string;
  startMeta: unknown;
  endMeta: unknown;
};

type HLEvents = { sources?: HighlightSource[]; id?: string; ids?: string[] };

interface HLInstance {
  fromRange(range: Range): void;
  fromStore(start: unknown, end: unknown, text: string, id: string): void;
  remove(id: string): void;
  getDoms(id: string): HTMLElement[];
  on(event: string, cb: (data: HLEvents) => void): void;
  dispose(): void;
}

type HLCtor = {
  new (opts: {
    $root: HTMLElement;
    exceptSelectors?: string[];
    style?: { className?: string };
  }): HLInstance;
  event: { CREATE: string; REMOVE: string; CLICK: string };
};

const EXCEPT = [
  "pre",
  "code",
  ".mermaid",
  ".heading-anchor",
  ".recall-reveal",
  ".lesson-check",
  ".voice-practice",
];

type Toolbar =
  | { mode: "create"; x: number; y: number; range: Range }
  | { mode: "remove"; x: number; y: number; id: string }
  | null;

export function ArticleHighlighter({ storageKey }: { storageKey: string }) {
  const hlRef = useRef<HLInstance | null>(null);
  const sourcesRef = useRef<HighlightSource[]>([]);
  const [items, setItems] = useState<{ id: string; text: string }[]>([]);
  const [toolbar, setToolbar] = useState<Toolbar>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  const key = `highlights:${storageKey}`;

  const persist = useCallback(() => {
    try {
      localStorage.setItem(key, JSON.stringify(sourcesRef.current));
    } catch {
      /* storage unavailable */
    }
    setItems(
      sourcesRef.current.map((s) => ({ id: s.id, text: s.text }))
    );
  }, [key]);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    let disposed = false;
    let cleanupDom: (() => void) | undefined;

    (async () => {
      const mod = await import("web-highlighter");
      if (disposed) return;
      const Highlighter = mod.default as unknown as HLCtor;
      const hl = new Highlighter({
        $root: root,
        exceptSelectors: EXCEPT,
        style: { className: "highlight-mark" },
      });
      hlRef.current = hl;

      hl.on(Highlighter.event.CREATE, ({ sources }) => {
        if (!sources) return;
        sourcesRef.current = [...sourcesRef.current, ...sources];
        persist();
      });
      hl.on(Highlighter.event.REMOVE, ({ ids }) => {
        if (!ids) return;
        sourcesRef.current = sourcesRef.current.filter(
          (s) => !ids.includes(s.id)
        );
        persist();
      });
      hl.on(Highlighter.event.CLICK, ({ id }) => {
        if (!id) return;
        const dom = hl.getDoms(id)[0];
        if (!dom) return;
        const rect = dom.getBoundingClientRect();
        setToolbar({
          mode: "remove",
          id,
          x: rect.left + rect.width / 2,
          y: rect.top,
        });
      });

      // Restore saved highlights.
      try {
        const raw = localStorage.getItem(key);
        const saved: HighlightSource[] = raw ? JSON.parse(raw) : [];
        saved.forEach((s) => {
          try {
            hl.fromStore(s.startMeta, s.endMeta, s.text, s.id);
          } catch {
            /* skip a highlight that no longer anchors */
          }
        });
        sourcesRef.current = saved;
        setItems(saved.map((s) => ({ id: s.id, text: s.text })));
      } catch {
        /* ignore malformed store */
      }

      // Selection toolbar.
      const onMouseUp = (event: MouseEvent) => {
        if ((event.target as Element)?.closest?.(".highlight-mark")) return;
        if ((event.target as Element)?.closest?.(".hl-toolbar")) return;
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
          setToolbar(null);
          return;
        }
        const range = sel.getRangeAt(0);
        const text = range.toString().trim();
        if (!text) {
          setToolbar(null);
          return;
        }
        const anchor =
          range.commonAncestorContainer instanceof Element
            ? range.commonAncestorContainer
            : range.commonAncestorContainer.parentElement;
        if (!root.contains(anchor) || anchor?.closest(EXCEPT.join(","))) {
          setToolbar(null);
          return;
        }
        const rect = range.getBoundingClientRect();
        setToolbar({
          mode: "create",
          range,
          x: rect.left + rect.width / 2,
          y: rect.top,
        });
      };

      const onMouseDown = (event: MouseEvent) => {
        if ((event.target as Element)?.closest?.(".hl-toolbar")) return;
        if ((event.target as Element)?.closest?.(".highlight-mark")) return;
        setToolbar(null);
      };

      document.addEventListener("mouseup", onMouseUp);
      document.addEventListener("mousedown", onMouseDown);
      cleanupDom = () => {
        document.removeEventListener("mouseup", onMouseUp);
        document.removeEventListener("mousedown", onMouseDown);
      };
    })();

    return () => {
      disposed = true;
      cleanupDom?.();
      hlRef.current?.dispose();
      hlRef.current = null;
    };
  }, [key, persist]);

  const createHighlight = useCallback(() => {
    if (toolbar?.mode !== "create" || !hlRef.current) return;
    try {
      hlRef.current.fromRange(toolbar.range);
      window.getSelection()?.removeAllRanges();
    } catch {
      /* range could not be highlighted */
    }
    setToolbar(null);
  }, [toolbar]);

  const removeHighlight = useCallback(
    (id: string) => {
      hlRef.current?.remove(id);
      setToolbar(null);
    },
    []
  );

  const scrollTo = useCallback((id: string) => {
    const dom = hlRef.current?.getDoms(id)[0];
    if (dom) {
      dom.scrollIntoView({ behavior: "smooth", block: "center" });
      dom.classList.add("highlight-flash");
      window.setTimeout(() => dom.classList.remove("highlight-flash"), 1200);
    }
  }, []);

  return (
    <>
      {toolbar && (
        <div
          className="hl-toolbar fixed z-50 -translate-x-1/2 -translate-y-full"
          style={{ left: toolbar.x, top: toolbar.y - 10 }}
        >
          {toolbar.mode === "create" ? (
            <button
              type="button"
              onClick={createHighlight}
              className="flex items-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-medium text-paper shadow-lg"
            >
              <Pen /> Highlight
            </button>
          ) : (
            <button
              type="button"
              onClick={() => removeHighlight(toolbar.id)}
              className="flex items-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-medium text-paper shadow-lg"
            >
              <Trash /> Remove highlight
            </button>
          )}
        </div>
      )}

      {items.length > 0 && (
        <div className="fixed bottom-5 right-5 z-40 print:hidden">
          {panelOpen && (
            <div className="mb-3 max-h-[60vh] w-72 overflow-y-auto rounded-xl border border-line bg-paper p-4 shadow-xl">
              <div className="mb-3 flex items-center justify-between">
                <p className="label">Your highlights</p>
                <span className="label text-faint">{items.length}</span>
              </div>
              <ul className="space-y-2.5">
                {items.map((item) => (
                  <li key={item.id} className="group flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => scrollTo(item.id)}
                      className="flex-1 border-l-2 border-accent/40 pl-2.5 text-left text-sm leading-snug text-muted transition-colors hover:border-accent hover:text-ink"
                    >
                      {item.text.length > 120
                        ? `${item.text.slice(0, 117)}…`
                        : item.text}
                    </button>
                    <button
                      type="button"
                      aria-label="Remove highlight"
                      onClick={() => removeHighlight(item.id)}
                      className="mt-0.5 text-faint opacity-0 transition-opacity hover:text-accent group-hover:opacity-100"
                    >
                      <Trash />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button
            type="button"
            onClick={() => setPanelOpen((v) => !v)}
            aria-expanded={panelOpen}
            className="flex items-center gap-2 rounded-full border border-line-strong bg-paper px-4 py-2.5 text-sm text-ink shadow-md transition-colors hover:border-accent"
          >
            <Marker />
            {items.length} highlight{items.length === 1 ? "" : "s"}
          </button>
        </div>
      )}
    </>
  );
}

function Pen() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}
function Trash() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
    </svg>
  );
}
function Marker() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 11l-4 4v4h4l9-9M14 6l4 4" />
      <path d="M11 9l4 4" />
    </svg>
  );
}
