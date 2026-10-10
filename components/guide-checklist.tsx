"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type {
  ChecklistItem,
  ChecklistPart,
  ChecklistSection,
  GuideChecklist,
} from "@/lib/course-checklist";
import { useTopicProgress } from "@/lib/use-topic-progress";

type Filter = "all" | "open" | "done";
type CheckState = "off" | "partial" | "on";

const FILTERS: Filter[] = ["all", "open", "done"];

const FILTER_LABELS: Record<Filter, string> = {
  all: "All",
  open: "Remaining",
  done: "Covered",
};

const FILTER_HINTS: Record<Filter, string> = {
  all: "Show every requirement.",
  open: "Show only what you have not ticked off yet.",
  done: "Show only what you have already covered.",
};

const EMPTY_IDS: Set<string> = new Set();

function Caret({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={`h-3.5 w-3.5 shrink-0 text-faint transition-transform duration-200 ${
        open ? "rotate-90" : ""
      }`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

function Box({ state }: { state: CheckState }) {
  return (
    <span
      aria-hidden
      className={`mt-px grid h-[1.05rem] w-[1.05rem] shrink-0 place-items-center rounded-[5px] border transition-colors ${
        state === "on"
          ? "border-accent bg-accent"
          : "border-line-strong bg-paper group-hover:border-accent"
      }`}
    >
      {state === "on" && (
        <svg
          viewBox="0 0 24 24"
          className="h-3 w-3 text-paper"
          fill="none"
          stroke="currentColor"
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 13 4 4L19 7" />
        </svg>
      )}
      {state === "partial" && (
        <span className="h-[2px] w-2 rounded-full bg-accent" />
      )}
    </span>
  );
}

function Meter({ done, total, hydrated }: ProgressShape & { hydrated: boolean }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <span className="block h-1 w-14 overflow-hidden rounded-full bg-line">
      <span
        className="block h-full rounded-full bg-accent transition-[width] duration-500"
        style={{ width: hydrated ? `${pct}%` : "0%" }}
      />
    </span>
  );
}

type ProgressShape = { done: number; total: number };

type VisibleSection = ChecklistSection & {
  visibleItems: ChecklistItem[];
  itemIds: string[];
} & ProgressShape;

type VisiblePart = Omit<ChecklistPart, "sections"> & {
  visibleSections: VisibleSection[];
} & ProgressShape;

export function GuideChecklist({ checklist }: { checklist: GuideChecklist }) {
  const { hydrated, isComplete, setComplete, setManyComplete } =
    useTopicProgress(checklist.storageKey);

  const itemNoun = checklist.itemNoun ?? "requirement";
  const completeLabel = checklist.completeLabel ?? "Whole syllabus covered.";

  const [filter, setFilter] = useState<Filter>("all");
  const [openParts, setOpenParts] = useState<Set<string>>(
    () => new Set(checklist.parts.map((part) => part.id))
  );
  const [openSections, setOpenSections] = useState<Set<string>>(EMPTY_IDS);
  // While a filter is on, everything that still matches opens by default. Keep
  // manual collapses keyed to the filter so changing it starts clean again.
  const [collapsedWhileFiltering, setCollapsedWhileFiltering] = useState<{
    filter: Filter;
    ids: Set<string>;
  }>({ filter: "all", ids: EMPTY_IDS });
  const [resetArmed, setResetArmed] = useState(false);

  useEffect(() => {
    if (!resetArmed) return;
    const timer = window.setTimeout(() => setResetArmed(false), 5000);
    return () => window.clearTimeout(timer);
  }, [resetArmed]);

  const allIds = useMemo(
    () =>
      checklist.parts.flatMap((part) =>
        part.sections.flatMap((section) => section.items.map((i) => i.id))
      ),
    [checklist]
  );
  const total = allIds.length;
  const done = allIds.filter((id) => isComplete(id)).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  // Lines that link to a lesson of this guide carry `written`; a guide still
  // being built shows how many of those lessons exist yet.
  const writing = useMemo(() => {
    const items = checklist.parts.flatMap((part) =>
      part.sections.flatMap((section) => section.items)
    );
    const linked = items.filter((item) => item.written !== undefined);
    return {
      linked: linked.length,
      written: linked.filter((item) => item.written).length,
    };
  }, [checklist]);

  const filtering = filter !== "all";
  const collapsedNow =
    collapsedWhileFiltering.filter === filter
      ? collapsedWhileFiltering.ids
      : EMPTY_IDS;

  const parts = useMemo<VisiblePart[]>(() => {
    return checklist.parts
      .map((part) => {
        const sections = part.sections
          .map((section) => {
            const itemIds = section.items.map((item) => item.id);
            const sectionDone = itemIds.filter((id) => isComplete(id)).length;
            const visibleItems = section.items.filter((item) => {
              if (filter === "open") return !isComplete(item.id);
              if (filter === "done") return isComplete(item.id);
              return true;
            });
            return {
              ...section,
              itemIds,
              visibleItems,
              done: sectionDone,
              total: itemIds.length,
            };
          })
          .filter((section) => section.visibleItems.length > 0);

        return {
          ...part,
          visibleSections: sections,
          done: part.sections.reduce(
            (sum, section) =>
              sum + section.items.filter((i) => isComplete(i.id)).length,
            0
          ),
          total: part.sections.reduce(
            (sum, section) => sum + section.items.length,
            0
          ),
        };
      })
      .filter((part) => part.visibleSections.length > 0);
  }, [checklist, filter, isComplete]);

  const allOpen =
    openParts.size === checklist.parts.length &&
    openSections.size ===
      checklist.parts.reduce((sum, part) => sum + part.sections.length, 0);

  const togglePart = useCallback((id: string) => {
    setOpenParts((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleSection = useCallback(
    (id: string) => {
      if (filtering) {
        setCollapsedWhileFiltering((current) => {
          const ids = new Set(current.filter === filter ? current.ids : []);
          if (ids.has(id)) ids.delete(id);
          else ids.add(id);
          return { filter, ids };
        });
        return;
      }
      setOpenSections((current) => {
        const next = new Set(current);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [filter, filtering]
  );

  const toggleEverything = useCallback(() => {
    if (allOpen) {
      setOpenParts(EMPTY_IDS);
      setOpenSections(EMPTY_IDS);
      return;
    }
    setOpenParts(new Set(checklist.parts.map((part) => part.id)));
    setOpenSections(
      new Set(
        checklist.parts.flatMap((part) => part.sections.map((s) => s.id))
      )
    );
  }, [allOpen, checklist]);

  return (
    <section aria-labelledby="guide-checklist" className="py-10">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="label">{checklist.eyebrow ?? "Exam syllabus"}</p>
          <h2
            id="guide-checklist"
            className="mt-2.5 break-words font-display text-2xl font-semibold leading-tight sm:text-[1.7rem]"
          >
            {checklist.title}
          </h2>
          <p className="mt-2.5 max-w-xl break-words text-sm leading-relaxed text-muted">
            {checklist.description}
          </p>
          {checklist.source && (
            <p className="mt-3 break-words font-mono text-[0.66rem] leading-relaxed text-faint">
              {checklist.source.href ? (
                <a
                  href={checklist.source.href}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                >
                  {checklist.source.label}
                </a>
              ) : (
                checklist.source.label
              )}
            </p>
          )}
        </div>

        <div className="w-full shrink-0 sm:w-44">
          <div className="label flex items-center justify-between text-[0.62rem]">
            <span>Covered</span>
            <span className="font-mono text-ink">
              {hydrated ? `${done}/${total}` : total}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-500"
              style={{ width: hydrated ? `${pct}%` : "0%" }}
            />
          </div>
          <p className="mt-2 font-mono text-[0.66rem] text-faint">
            {hydrated
              ? done === total
                ? completeLabel
                : `${total - done} left to cover`
              : `${total} ${itemNoun}s`}
          </p>
          {writing.linked > 0 && writing.written < writing.linked && (
            <div className="mt-4">
              <div className="label flex items-center justify-between text-[0.62rem]">
                <span>Written so far</span>
                <span className="font-mono text-ink">
                  {writing.written}/{writing.linked}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-ink/40"
                  style={{
                    width: `${Math.round((writing.written / writing.linked) * 100)}%`,
                  }}
                />
              </div>
              <p className="mt-2 font-mono text-[0.66rem] text-faint">
                {writing.linked - writing.written} {itemNoun}s still to write
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {FILTERS.map((value) => {
            const active = filter === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={active}
                title={FILTER_HINTS[value]}
                className={`relative pb-1 text-xs font-medium transition-colors ${
                  active
                    ? "text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-accent"
                    : "text-faint hover:text-muted"
                }`}
              >
                {FILTER_LABELS[value]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggleEverything}
            className="text-xs text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
          >
            {allOpen ? "Collapse all" : "Expand all"}
          </button>
          {hydrated && done > 0 && (
            <button
              type="button"
              onClick={() => {
                if (resetArmed) {
                  setManyComplete(allIds, false);
                  setResetArmed(false);
                  return;
                }
                setResetArmed(true);
              }}
              onBlur={() => setResetArmed(false)}
              className={`text-xs underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent ${
                resetArmed ? "text-accent decoration-accent" : "text-faint hover:text-accent"
              }`}
            >
              {resetArmed ? "Clear all ticks?" : "Reset"}
            </button>
          )}
        </div>
      </div>

      {parts.length === 0 ? (
        <p role="status" className="mt-8 text-sm text-muted">
          Nothing here yet. Switch back to{" "}
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="underline decoration-line-strong underline-offset-4 hover:text-accent"
          >
            All
          </button>{" "}
          to see the full list.
        </p>
      ) : (
        <ol className="mt-6 border-t border-line">
          {parts.map((part, index) => {
            const partOpen = filtering || openParts.has(part.id);
            const panelId = `checklist-part-${part.id}`;

            return (
              <li key={part.id} className="border-b border-line">
                <button
                  type="button"
                  onClick={() => togglePart(part.id)}
                  aria-expanded={partOpen}
                  aria-controls={panelId}
                  className="group flex w-full min-w-0 items-center gap-3 py-4 text-left"
                >
                  <Caret open={partOpen} />
                  <span className="font-mono text-[0.6rem] text-faint">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-display text-[1.02rem] font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
                      {part.title}
                    </span>
                    {part.summary && (
                      <span className="mt-0.5 block break-words text-xs leading-relaxed text-muted">
                        {part.summary}
                      </span>
                    )}
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-[0.6rem] text-faint">
                      {hydrated ? `${part.done}/${part.total}` : part.total}
                    </span>
                    <Meter
                      done={part.done}
                      total={part.total}
                      hydrated={hydrated}
                    />
                  </span>
                </button>

                {partOpen && (
                  <ol id={panelId} className="pb-2 pl-4 sm:pl-[1.65rem]">
                    {part.visibleSections.map((section) => {
                      const sectionOpen = filtering
                        ? !collapsedNow.has(section.id)
                        : openSections.has(section.id);
                      const state: CheckState =
                        !hydrated || section.done === 0
                          ? "off"
                          : section.done === section.total
                            ? "on"
                            : "partial";
                      const sectionPanelId = `checklist-section-${section.id}`;

                      return (
                        <li
                          key={section.id}
                          className="border-l border-line pl-3 sm:pl-4"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={
                                state === "partial" ? "mixed" : state === "on"
                              }
                              onClick={() =>
                                setManyComplete(section.itemIds, state !== "on")
                              }
                              title={
                                state === "on"
                                  ? `Untick all of ${section.title}`
                                  : `Tick all of ${section.title}`
                              }
                              className="group -ml-px grid h-8 w-5 shrink-0 place-items-center"
                            >
                              <Box state={state} />
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleSection(section.id)}
                              aria-expanded={sectionOpen}
                              aria-controls={sectionPanelId}
                              className="group flex min-w-0 flex-1 items-center gap-2.5 py-2.5 text-left"
                            >
                              <Caret open={sectionOpen} />
                              <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                  <span className="break-words font-display text-[0.95rem] font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
                                    {section.title}
                                  </span>
                                  {section.meta && (
                                    <span className="font-mono text-[0.6rem] text-faint">
                                      {section.meta}
                                    </span>
                                  )}
                                </span>
                                {section.summary && (
                                  <span className="mt-0.5 block break-words text-xs leading-relaxed text-muted">
                                    {section.summary}
                                  </span>
                                )}
                              </span>
                              <span className="flex shrink-0 items-center gap-3">
                                <span className="font-mono text-[0.6rem] text-faint">
                                  {hydrated
                                    ? `${section.done}/${section.total}`
                                    : section.total}
                                </span>
                                <span className="hidden sm:block">
                                  <Meter
                                    done={section.done}
                                    total={section.total}
                                    hydrated={hydrated}
                                  />
                                </span>
                              </span>
                            </button>
                          </div>

                          {sectionOpen && (
                            <ol
                              id={sectionPanelId}
                              className="ml-2.5 border-l border-line pb-2 pl-3 sm:pl-4"
                            >
                              {section.visibleItems.map((item) => {
                                const checked = hydrated && isComplete(item.id);

                                return (
                                  <li key={item.id}>
                                    <button
                                      type="button"
                                      role="checkbox"
                                      aria-checked={checked}
                                      onClick={() =>
                                        setComplete(item.id, !checked)
                                      }
                                      className="group flex w-full min-w-0 gap-2.5 py-2.5 text-left"
                                    >
                                      <Box state={checked ? "on" : "off"} />
                                      <span className="min-w-0 flex-1">
                                        <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                          <span
                                            className={`break-words text-sm font-medium leading-snug transition-colors ${
                                              checked
                                                ? "text-muted"
                                                : "text-ink group-hover:text-accent"
                                            }`}
                                          >
                                            {item.title}
                                          </span>
                                          {item.meta && (
                                            <span className="font-mono text-[0.6rem] text-faint">
                                              {item.meta}
                                            </span>
                                          )}
                                        </span>
                                        <span className="mt-1 block break-words text-xs leading-relaxed text-muted">
                                          {item.detail}
                                        </span>
                                        {item.covers.length > 0 && (
                                          <span className="mt-1.5 block break-words font-mono text-[0.65rem] leading-relaxed text-faint">
                                            {item.covers.join("  ·  ")}
                                          </span>
                                        )}
                                      </span>
                                    </button>

                                    {item.href && item.written === false && (
                                      <p className="-mt-1 mb-2 ml-[1.8rem] font-mono text-[0.62rem] uppercase tracking-[0.08em] text-faint">
                                        Not written yet
                                      </p>
                                    )}
                                    {item.href && item.written !== false && (
                                      <Link
                                        href={item.href}
                                        className="group -mt-1 mb-2 ml-[1.8rem] inline-flex items-center gap-1.5 text-xs text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                                      >
                                        Lesson in this guide
                                        <span
                                          aria-hidden
                                          className="transition-transform duration-200 group-hover:translate-x-0.5"
                                        >
                                          &rsaquo;
                                        </span>
                                      </Link>
                                    )}
                                  </li>
                                );
                              })}
                            </ol>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
