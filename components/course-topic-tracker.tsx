"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import type {
  CourseTracker,
  CourseTrackerTopic,
} from "@/lib/course-tracker";
import {
  type TopicStatus,
  useTopicProgress,
} from "@/lib/use-topic-progress";

type TopicWithGroup = CourseTrackerTopic & {
  groupId: string;
  groupTitle: string;
  accent?: string;
};

type StatusFilter = "all" | TopicStatus;

type VisibleTopicGroup = {
  id: string;
  title: string;
  summary: string;
  accent?: string;
  topics: TopicWithGroup[];
  total: number;
  done: number;
  inProgress: number;
};

const STATUS_FILTERS: StatusFilter[] = [
  "all",
  "todo",
  "in-progress",
  "done",
];
const STATUS_OPTIONS: TopicStatus[] = ["todo", "in-progress", "done"];

const STATUS_LABELS: Record<TopicStatus, string> = {
  todo: "To study",
  "in-progress": "In progress",
  done: "Done",
};

const STATUS_HINTS: Record<TopicStatus, string> = {
  todo: "Move this topic back to the study queue.",
  "in-progress": "Save this topic as the place to resume from.",
  done: "Mark this topic as completed.",
};

function filterLabel(status: StatusFilter): string {
  return status === "all" ? "All" : STATUS_LABELS[status];
}

function filterHint(status: StatusFilter): string {
  if (status === "all") return "Show every topic in this guide.";
  if (status === "todo") return "Show topics you have not started yet.";
  if (status === "in-progress") return "Show topics you started and can resume.";
  return "Show topics you have already completed.";
}

function quickActionHint(status: TopicStatus): string {
  if (status === "todo") return "Start this topic and mark it in progress.";
  if (status === "in-progress") return "Mark this in-progress topic as done.";
  return "Reset this completed topic back to To study.";
}

function statusBadgeClass(status: TopicStatus): string {
  if (status === "done") {
    return "border-accent bg-accent text-paper";
  }
  if (status === "in-progress") {
    return "border-[#ba7a22] bg-[#f8f0dd] text-[#8d5d1d] dark:bg-[#3b2a17] dark:text-[#f0b56f]";
  }
  return "border-line-strong bg-transparent text-muted";
}

function groupProgressLabel(
  done: number,
  inProgress: number,
  total: number
): string {
  if (done === total) return "Done";
  if (done === 0 && inProgress === 0) return "Not started";
  if (inProgress > 0) return `${done}/${total} done, ${inProgress} active`;
  return `${done}/${total} done`;
}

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

function StatusMark({ status }: { status: TopicStatus }) {
  if (status === "done") {
    return (
      <span className="grid h-full w-full place-items-center rounded-full bg-accent text-paper">
        <svg
          viewBox="0 0 24 24"
          aria-hidden
          className="h-3 w-3"
          fill="none"
          stroke="currentColor"
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 13 4 4L19 7" />
        </svg>
      </span>
    );
  }
  if (status === "in-progress") {
    return (
      <span className="grid h-full w-full place-items-center rounded-full border-[1.5px] border-[#ba7a22] dark:border-[#d99a4e]">
        <span className="h-[0.34rem] w-[0.34rem] rounded-full bg-[#ba7a22] dark:bg-[#d99a4e]" />
      </span>
    );
  }
  return (
    <span className="block h-full w-full rounded-full border-[1.5px] border-line-strong transition-colors group-hover:border-accent" />
  );
}

function ExerciseIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  );
}

export function CourseTopicTracker({
  courseSlug,
  tracker,
}: {
  courseSlug: string;
  tracker: CourseTracker;
}) {
  const storageKey = tracker.storageKey ?? `course-topic-progress:${courseSlug}`;
  const {
    completed,
    getStatus,
    hydrated,
    inProgress,
    isComplete,
    setStatus,
    toggle,
  } = useTopicProgress(storageKey);
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set()
  );

  const topics = useMemo<TopicWithGroup[]>(
    () =>
      tracker.groups.flatMap((group) =>
        group.topics.map((topic) => ({
          ...topic,
          groupId: group.id,
          groupTitle: group.title,
          accent: group.accent,
        }))
      ),
    [tracker.groups]
  );

  const topicIds = useMemo(
    () => new Set(topics.map((topic) => topic.id)),
    [topics]
  );
  const topicsById = useMemo(
    () => new Map(topics.map((topic) => [topic.id, topic])),
    [topics]
  );
  const done = hydrated
    ? completed.filter((id) => topicIds.has(id)).length
    : 0;
  const inProgressCount = hydrated
    ? inProgress.filter((id) => topicIds.has(id)).length
    : 0;
  const total = topics.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const normalizedQuery = query.trim().toLowerCase();

  const resumeTopic = topics.find(
    (topic) => getStatus(topic.id) === "in-progress"
  );

  const visibleTopics = useMemo(
    () =>
      topics.filter((topic) => {
        const topicStatus = getStatus(topic.id);
        const matchesGroup =
          groupFilter === "all" || topic.groupId === groupFilter;
        const matchesStatus =
          statusFilter === "all" || topicStatus === statusFilter;
        const haystack = [
          topic.title,
          topic.description,
          topic.groupTitle,
          topic.weight,
          topic.status,
          STATUS_LABELS[topicStatus],
          ...topic.objectives,
          ...(topic.services ?? []),
        ]
          .join(" ")
          .toLowerCase();
        return (
          matchesGroup && matchesStatus && haystack.includes(normalizedQuery)
        );
      }),
    [getStatus, groupFilter, normalizedQuery, statusFilter, topics]
  );
  const visibleTopicIds = useMemo(
    () => new Set(visibleTopics.map((topic) => topic.id)),
    [visibleTopics]
  );
  const visibleGroups = useMemo<VisibleTopicGroup[]>(
    () =>
      tracker.groups
        .map((group) => {
          const groupTopics = group.topics.reduce<TopicWithGroup[]>(
            (matches, topic) => {
              const trackedTopic = topicsById.get(topic.id);
              if (trackedTopic && visibleTopicIds.has(trackedTopic.id)) {
                matches.push(trackedTopic);
              }
              return matches;
            },
            []
          );
          const allGroupTopics = group.topics.reduce<TopicWithGroup[]>(
            (matches, topic) => {
              const trackedTopic = topicsById.get(topic.id);
              if (trackedTopic) matches.push(trackedTopic);
              return matches;
            },
            []
          );

          return {
            id: group.id,
            title: group.title,
            summary: group.summary,
            accent: group.accent,
            topics: groupTopics,
            total: allGroupTopics.length,
            done: allGroupTopics.filter(
              (topic) => getStatus(topic.id) === "done"
            ).length,
            inProgress: allGroupTopics.filter(
              (topic) => getStatus(topic.id) === "in-progress"
            ).length,
          };
        })
        .filter((group) => group.topics.length > 0),
    [getStatus, topicsById, tracker.groups, visibleTopicIds]
  );

  const selected =
    topics.find((topic) => topic.id === selectedId) ??
    resumeTopic ??
    topics.find((topic) => !isComplete(topic.id)) ??
    topics[0];
  const selectedStatus = selected ? getStatus(selected.id) : "todo";
  const toggleGroup = useCallback((groupId: string) => {
    setExpandedGroups((current) => {
      const next = new Set(current);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  }, []);
  const revealTopic = useCallback((topic: TopicWithGroup) => {
    setSelectedId(topic.id);
    setExpandedGroups((current) => {
      if (current.has(topic.groupId)) return current;
      const next = new Set(current);
      next.add(topic.groupId);
      return next;
    });
  }, []);

  return (
    <section
      aria-labelledby="course-topic-tracker"
      className="border-y border-line py-10"
    >
      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
        <div className="min-w-0">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="label">Study tracker</p>
              <h2
                id="course-topic-tracker"
                className="mt-2.5 break-words font-display text-2xl font-semibold leading-tight sm:text-[1.7rem]"
              >
                {tracker.title}
              </h2>
              <p className="mt-2.5 max-w-xl break-words text-sm leading-relaxed text-muted">
                {tracker.description}
              </p>
            </div>

            <div className="w-full shrink-0 sm:w-44">
              <div className="label flex items-center justify-between text-[0.62rem]">
                <span>Progress</span>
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
              {hydrated && inProgressCount > 0 && (
                <p className="mt-2 font-mono text-[0.66rem] text-faint">
                  {inProgressCount} in progress
                </p>
              )}
              {resumeTopic && (
                <button
                  type="button"
                  onClick={() => revealTopic(resumeTopic)}
                  title={`Resume ${resumeTopic.title}`}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                >
                  <span aria-hidden>&rsaquo;</span> Resume current topic
                </button>
              )}
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="block min-w-0 flex-1">
              <span className="label mb-2 block text-[0.6rem]">
                Search topics
              </span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search this guide"
                className="h-10 w-full rounded-md border border-line bg-paper px-3 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-accent"
              />
            </label>

            <label className="block min-w-0 sm:w-44">
              <span className="label mb-2 block text-[0.6rem]">Area</span>
              <select
                value={groupFilter}
                onChange={(event) => setGroupFilter(event.target.value)}
                className="h-10 w-full rounded-md border border-line bg-paper px-3 text-sm text-ink outline-none transition-colors focus:border-accent"
              >
                <option value="all">All areas</option>
                {tracker.groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.title}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {STATUS_FILTERS.map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  aria-pressed={active}
                  title={filterHint(status)}
                  className={`relative pb-1 text-xs font-medium transition-colors ${
                    active
                      ? "text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-accent"
                      : "text-faint hover:text-muted"
                  }`}
                >
                  {filterLabel(status)}
                </button>
              );
            })}
          </div>

          <ol className="mt-5 min-w-0 border-t border-line">
            {visibleGroups.map((group) => {
              const expanded = expandedGroups.has(group.id);
              const progressPct =
                group.total > 0
                  ? Math.round((group.done / group.total) * 100)
                  : 0;
              const panelId = `tracker-group-${group.id}`;

              return (
                <li key={group.id} className="border-b border-line">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    className="group flex w-full min-w-0 items-center gap-3 py-3 text-left"
                  >
                    <Caret open={expanded} />

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="break-words font-display text-[0.98rem] font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
                          {group.title}
                        </span>
                        <span className="font-mono text-[0.6rem] text-faint">
                          {group.done}/{group.total}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs leading-relaxed text-muted">
                        {group.summary}
                      </span>
                    </span>

                    <span className="flex shrink-0 items-center gap-3">
                      <span className="hidden font-mono text-[0.6rem] text-faint sm:inline">
                        {groupProgressLabel(
                          group.done,
                          group.inProgress,
                          group.total
                        )}
                      </span>
                      <span className="h-1 w-14 overflow-hidden rounded-full bg-line">
                        <span
                          className="block h-full rounded-full bg-accent transition-[width] duration-500"
                          style={{
                            width: hydrated ? `${progressPct}%` : "0%",
                          }}
                        />
                      </span>
                    </span>
                  </button>

                  {expanded && (
                    <ol id={panelId} className="pb-1 pl-4 sm:pl-[1.6rem]">
                      {group.topics.map((topic) => {
                        const topicStatus = getStatus(topic.id);
                        const active = selected?.id === topic.id;

                        return (
                          <li
                            key={topic.id}
                            className={`border-l transition-colors ${
                              active
                                ? "border-accent bg-surface/50"
                                : "border-line hover:bg-surface/30"
                            }`}
                          >
                            <div className="flex flex-wrap items-start gap-3 py-3 pl-3 pr-1 sm:flex-nowrap sm:py-2.5 sm:pl-4">
                              <button
                                type="button"
                                onClick={() => toggle(topic.id)}
                                aria-label={quickActionHint(topicStatus)}
                                title={quickActionHint(topicStatus)}
                                className="group mt-0.5 grid h-[1.35rem] w-[1.35rem] shrink-0 place-items-center"
                              >
                                <StatusMark status={topicStatus} />
                              </button>

                              <button
                                type="button"
                                onClick={() => setSelectedId(topic.id)}
                                title={`Preview ${topic.title}`}
                                className="min-w-0 flex-1 basis-[calc(100%-2.35rem)] text-left sm:basis-0"
                              >
                                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <span className="break-words font-display text-[0.92rem] font-medium leading-snug text-ink">
                                    {topic.title}
                                  </span>
                                  <span
                                    className={`rounded-full border px-1.5 py-px text-[0.58rem] font-medium ${statusBadgeClass(
                                      topicStatus
                                    )}`}
                                  >
                                    {STATUS_LABELS[topicStatus]}
                                  </span>
                                  {topic.weight && (
                                    <span className="label text-[0.54rem] text-faint">
                                      {topic.weight}
                                    </span>
                                  )}
                                </span>
                                <span className="mt-1 block break-words text-[0.82rem] leading-relaxed text-muted">
                                  {topic.description}
                                </span>
                              </button>

                              {(topic.exercise || topic.href) && (
                                <div className="ml-[2.35rem] flex w-[calc(100%-2.35rem)] flex-wrap items-center gap-2 sm:ml-0 sm:w-auto sm:shrink-0 sm:self-center">
                                  {topic.exercise && (
                                    <Link
                                      href={topic.exercise.href}
                                      title={`Attempt the exercise: ${topic.exercise.title}`}
                                      className="inline-flex items-center gap-1.5 rounded-md border border-accent/40 bg-accent/5 px-2 py-1 text-[0.7rem] font-medium text-accent transition-colors hover:bg-accent hover:text-paper"
                                    >
                                      <ExerciseIcon />
                                      Exercise
                                    </Link>
                                  )}
                                  {topic.href && (
                                    <Link
                                      href={topic.href}
                                      title={`Open reference for ${topic.title}`}
                                      className="text-xs text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                                    >
                                      Open
                                    </Link>
                                  )}
                                </div>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </li>
              );
            })}
          </ol>

          {visibleTopics.length === 0 && (
            <p className="mt-5 text-sm text-muted">
              No topics match this filter.
            </p>
          )}
        </div>

        {selected && (
          <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
            <div className="border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
              <p className="label text-[0.6rem]">
                {selected.groupTitle}
                {selected.weight ? ` / ${selected.weight}` : ""}
              </p>
              <div className="mt-2.5 flex flex-wrap items-start gap-2">
                <h3 className="min-w-0 break-words font-display text-xl font-semibold leading-tight">
                  {selected.title}
                </h3>
                <span
                  className={`mt-1 rounded-full border px-2 py-0.5 text-[0.6rem] font-medium ${statusBadgeClass(
                    selectedStatus
                  )}`}
                >
                  {STATUS_LABELS[selectedStatus]}
                </span>
              </div>
              <p className="mt-3 break-words text-sm leading-relaxed text-muted">
                {selected.description}
              </p>

              <div className="mt-5">
                <p className="label text-[0.6rem]">What you will cover</p>
                <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
                  {selected.objectives.slice(0, 5).map((objective) => (
                    <li key={objective} className="flex gap-2.5">
                      <span
                        aria-hidden
                        className="mt-2 h-1 w-1 shrink-0 rounded-full bg-faint"
                      />
                      <span className="min-w-0 break-words">{objective}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {selected.services && selected.services.length > 0 && (
                <div className="mt-5">
                  <p className="label text-[0.6rem]">Related services</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {selected.services.map((service) => (
                      <span
                        key={service}
                        className="max-w-full break-words rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-muted"
                      >
                        {service}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selected.exercise && (
                <div className="mt-6">
                  <Link
                    href={selected.exercise.href}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-accent-strong"
                  >
                    <ExerciseIcon className="h-3.5 w-3.5" />
                    Attempt exercise
                  </Link>
                  <p className="mt-2 break-words text-center font-mono text-[0.64rem] text-faint">
                    {selected.exercise.questionCount} questions ·{" "}
                    {selected.exercise.estimatedMinutes} min
                    {selected.exercise.variantCount > 1
                      ? ` · ${selected.exercise.variantCount} tests`
                      : ""}
                  </p>
                </div>
              )}

              <div className="mt-6">
                <p className="label text-[0.6rem]">Set status</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((status) => {
                    const active = selectedStatus === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setStatus(selected.id, status)}
                        aria-pressed={active}
                        title={STATUS_HINTS[status]}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? statusBadgeClass(status)
                            : "border-line text-muted hover:border-line-strong hover:text-ink"
                        }`}
                      >
                        {STATUS_LABELS[status]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selected.href && (
                <div className="mt-5">
                  <Link
                    href={selected.href}
                    title={`Open reference for ${selected.title}`}
                    className="inline-flex max-w-full flex-wrap items-center gap-1.5 text-sm text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                  >
                    Open reference <span aria-hidden>&rarr;</span>
                  </Link>
                </div>
              )}

              {selected.status && (
                <p className="mt-5 break-words text-xs leading-relaxed text-faint">
                  Content status: {selected.status}
                </p>
              )}
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
