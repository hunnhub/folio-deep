"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { MarkedText } from "@/components/marked-text";
import { scoreQuery, tokenize } from "@/lib/search-text";
import type { SearchDocType } from "@/lib/search-index";
import { localizeHref, type Locale } from "@/lib/i18n/config";
import { saveRecent } from "./recent-searches";
import type { SearchStrings } from "./search-strings";
import { SearchIcon, TypeGlyph } from "./search-icons";
import { useSearchIndex, type PreparedDoc } from "./use-search-index";

/**
 * The site-wide search dialog. The whole index lives in memory once loaded,
 * so matching happens synchronously on every keystroke; there is no network
 * round trip and nothing to debounce.
 *
 * The shell stays mounted after the first open (hidden with `inert` and a
 * closing animation) while everything stateful lives in a session component
 * that is re-keyed per open, so each summon starts with a clean query
 * without a single state-syncing effect.
 */

/** Keeps any one kind of result from crowding out the rest. */
const MAX_PER_TYPE: Record<SearchDocType, number> = {
  page: 4,
  post: 5,
  guide: 3,
  lesson: 6,
  project: 3,
  tag: 4,
  section: 4,
};
const MAX_TOTAL = 18;

type Group = { label: string; items: PreparedDoc[] };

function searchGroups(
  docs: PreparedDoc[],
  tokens: string[],
  strings: SearchStrings
): Group[] {
  const scored: { doc: PreparedDoc; score: number }[] = [];
  for (const doc of docs) {
    const score = scoreQuery(doc.folded, tokens);
    if (score > 0) scored.push({ doc, score });
  }
  scored.sort(
    (a, b) => b.score - a.score || a.doc.title.length - b.doc.title.length
  );

  const buckets = new Map<
    SearchDocType,
    { items: PreparedDoc[]; best: number }
  >();
  let total = 0;
  for (const { doc, score } of scored) {
    if (total >= MAX_TOTAL) break;
    const bucket = buckets.get(doc.type) ?? { items: [], best: score };
    if (bucket.items.length >= MAX_PER_TYPE[doc.type]) continue;
    bucket.items.push(doc);
    buckets.set(doc.type, bucket);
    total += 1;
  }

  return [...buckets.entries()]
    .sort((a, b) => b[1].best - a[1].best)
    .map(([type, bucket]) => ({
      label: strings.typeLabel[type],
      items: bucket.items,
    }));
}

/** What the palette offers before a single key is typed. */
function defaultGroups(
  docs: PreparedDoc[],
  recentIds: string[],
  strings: SearchStrings
): Group[] {
  const byId = new Map(docs.map((doc) => [doc.id, doc]));
  const groups: Group[] = [];

  const recents = recentIds
    .map((id) => byId.get(id))
    .filter((doc): doc is PreparedDoc => Boolean(doc));
  if (recents.length > 0) groups.push({ label: strings.groups.recent, items: recents });
  const seen = new Set(recents.map((doc) => doc.id));

  const pages = docs.filter(
    (doc) => doc.type === "page" && doc.id !== "page:home" && !seen.has(doc.id)
  );
  if (pages.length > 0) groups.push({ label: strings.groups.goTo, items: pages });

  const posts = docs
    .filter((doc) => doc.type === "post" && !seen.has(doc.id))
    .slice(0, 3);
  if (posts.length > 0) groups.push({ label: strings.groups.latestWriting, items: posts });

  const guides = docs.filter(
    (doc) => doc.type === "guide" && !seen.has(doc.id)
  );
  if (guides.length > 0) groups.push({ label: strings.groups.guides, items: guides });

  return groups;
}

export function SearchPalette({
  open,
  session,
  recentIds,
  onClose,
  locale,
  strings,
}: {
  open: boolean;
  /** Bumped by the launcher on each open; keys the session state. */
  session: number;
  recentIds: string[];
  onClose: () => void;
  locale: Locale;
  strings: SearchStrings;
}) {
  const docs = useSearchIndex(open);

  // While open: lock the page scroll and give focus back where it was after.
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Nothing renders until the first summon; after that the shell sticks
  // around so closing can animate out instead of vanishing.
  if (session === 0) return null;

  const state = open ? "open" : "closed";

  return (
    <div
      inert={!open}
      data-state={state}
      className="fixed inset-0 z-[70] data-[state=closed]:pointer-events-none"
    >
      <div
        data-state={state}
        onClick={onClose}
        aria-hidden="true"
        className="palette-overlay absolute inset-0"
      />

      <div
        data-state={state}
        role="dialog"
        aria-modal="true"
        aria-label={strings.buttonLabel}
        className="palette-panel absolute inset-x-4 top-[max(3.5rem,10vh)] mx-auto max-w-xl"
      >
        <PaletteSession
          key={session}
          docs={docs}
          recentIds={recentIds}
          onClose={onClose}
          locale={locale}
          strings={strings}
        />
      </div>
    </div>
  );
}

function PaletteSession({
  docs,
  recentIds,
  onClose,
  locale,
  strings,
}: {
  docs: PreparedDoc[] | null;
  recentIds: string[];
  onClose: () => void;
  locale: Locale;
  strings: SearchStrings;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  // The cursor remembers which query it was set against, so a changed query
  // derives back to the top without any effect-driven reset.
  const [cursor, setCursor] = useState<{ query: string; index: number }>({
    query: "",
    index: 0,
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const tokens = useMemo(() => tokenize(query), [query]);
  const { groups, flat } = useMemo(() => {
    if (!docs) return { groups: [] as { label: string; items: { doc: PreparedDoc; index: number }[] }[], flat: [] as PreparedDoc[] };
    const plain =
      tokens.length > 0
        ? searchGroups(docs, tokens, strings)
        : defaultGroups(docs, recentIds, strings);
    let running = 0;
    const indexed = plain.map((group) => ({
      label: group.label,
      items: group.items.map((doc) => ({ doc, index: running++ })),
    }));
    return { groups: indexed, flat: plain.flatMap((group) => group.items) };
  }, [docs, tokens, recentIds, strings]);

  const active =
    flat.length === 0
      ? -1
      : cursor.query === query
        ? Math.min(cursor.index, flat.length - 1)
        : 0;

  // Keep the active row inside the scrollable list.
  useEffect(() => {
    if (active < 0) return;
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-index="${active}"]`
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function move(delta: number) {
    if (flat.length === 0) return;
    setCursor({
      query,
      index: (active + delta + flat.length) % flat.length,
    });
  }

  function select(doc: PreparedDoc) {
    saveRecent(doc.id);
    onClose();
    router.push(localizeHref(doc.href, locale));
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || (event.key === "Tab" && !event.shiftKey)) {
      event.preventDefault();
      move(1);
    } else if (
      event.key === "ArrowUp" ||
      (event.key === "Tab" && event.shiftKey)
    ) {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Enter") {
      const doc = flat[active];
      if (doc) {
        event.preventDefault();
        select(doc);
      }
    }
  }

  const nothingFound = docs !== null && tokens.length > 0 && flat.length === 0;

  return (
    <div className="overflow-hidden rounded-xl border border-line-strong bg-paper shadow-2xl">
      <div className="flex items-center gap-3 border-b border-line px-4">
        <SearchIcon className="h-4 w-4 shrink-0 text-faint" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onInputKeyDown}
          type="text"
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="site-search-results"
          aria-activedescendant={
            active >= 0 ? `search-option-${active}` : undefined
          }
          aria-autocomplete="list"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={strings.placeholder}
          className="h-[3.25rem] min-w-0 flex-1 bg-transparent text-[0.95rem] text-ink outline-none placeholder:text-faint"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label={strings.clear}
            className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-surface hover:text-ink"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
              className="h-3.5 w-3.5"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={strings.close}
          className="kbd hidden shrink-0 sm:block"
        >
          esc
        </button>
      </div>

      <div
        ref={listRef}
        id="site-search-results"
        role="listbox"
        aria-label={strings.results}
        className="scrollbar-slim max-h-[min(26rem,62vh)] overflow-y-auto overscroll-contain p-2"
      >
        {!docs && (
          <p className="px-3 py-10 text-center text-sm text-muted">
            {strings.warming}
          </p>
        )}

        {nothingFound && (
          <div className="px-3 py-10 text-center">
            <p className="text-sm text-ink">
              {strings.nothingFor} &ldquo;{query.trim()}&rdquo;.
            </p>
            <p className="mt-1.5 text-xs text-muted">
              {strings.nothingHint}
            </p>
          </div>
        )}

        {groups.map((group) => (
          <div key={group.label} role="group" aria-label={group.label}>
            <p
              aria-hidden="true"
              className="label px-3 pb-1.5 pt-3 text-[0.56rem] text-faint"
            >
              {group.label}
            </p>
            {group.items.map(({ doc, index }) => {
              const isActive = index === active;
              return (
                <Link
                  key={doc.id}
                  href={localizeHref(doc.href, locale)}
                  id={`search-option-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={isActive}
                  onClick={() => {
                    saveRecent(doc.id);
                    onClose();
                  }}
                  onMouseMove={() => {
                    if (!isActive) setCursor({ query, index });
                  }}
                  className={`relative flex items-center gap-3 rounded-md px-3 py-2 transition-colors duration-100 ${
                    isActive ? "bg-surface" : ""
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-accent"
                    />
                  )}
                  <TypeGlyph
                    type={doc.type}
                    className={`h-4 w-4 shrink-0 transition-colors duration-100 ${
                      isActive ? "text-accent" : "text-faint"
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.92rem] leading-snug text-ink">
                      <MarkedText text={doc.title} tokens={tokens} />
                    </span>
                    {doc.context && (
                      <span className="mt-0.5 block truncate text-[0.74rem] leading-snug text-muted">
                        {doc.context}
                      </span>
                    )}
                  </span>
                  <span
                    className={`label shrink-0 text-[0.52rem] ${
                      isActive ? "text-muted" : "text-faint"
                    }`}
                  >
                    {strings.typeBadge[doc.type]}
                  </span>
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5">
        <p className="flex items-center gap-3 text-[0.66rem] text-faint">
          <span className="flex items-center gap-1">
            <kbd className="kbd">&uarr;</kbd>
            <kbd className="kbd">&darr;</kbd> {strings.move}
          </span>
          <span className="flex items-center gap-1">
            <kbd className="kbd">&crarr;</kbd> {strings.open}
          </span>
          <span className="hidden items-center gap-1 sm:flex">
            <kbd className="kbd">esc</kbd> {strings.closeHint}
          </span>
        </p>
        {docs && tokens.length > 0 && (
          <p className="font-mono text-[0.62rem] text-faint">
            {flat.length === 0
              ? strings.noMatches
              : `${flat.length} ${flat.length === 1 ? strings.match : strings.matches}`}
          </p>
        )}
      </div>
    </div>
  );
}
