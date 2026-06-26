"use client";

import { useMemo, useState } from "react";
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

const STATUS_DOTS: Record<TopicStatus, string> = {
  todo: "",
  "in-progress": "IP",
  done: "D",
};

const STATUS_HINTS: Record<TopicStatus, string> = {
  todo: "Move this topic back to the study queue.",
  "in-progress": "Save this topic as the place to resume from.",
  done: "Mark this topic as completed.",
};

function ButtonHint({ children }: { children: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-max max-w-[15rem] -translate-x-1/2 whitespace-normal rounded-md border border-line bg-ink px-2.5 py-1.5 text-center font-sans text-[0.68rem] font-medium leading-snug tracking-normal text-paper opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
    >
      {children}
    </span>
  );
}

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
  return "border-line bg-surface/60 text-muted";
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

  const visibleTopics = topics.filter((topic) => {
    const topicStatus = getStatus(topic.id);
    const matchesGroup = groupFilter === "all" || topic.groupId === groupFilter;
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
    return matchesGroup && matchesStatus && haystack.includes(normalizedQuery);
  });

  const selected =
    topics.find((topic) => topic.id === selectedId) ??
    resumeTopic ??
    topics.find((topic) => !isComplete(topic.id)) ??
    topics[0];
  const selectedStatus = selected ? getStatus(selected.id) : "todo";

  return (
    <section
      aria-labelledby="course-topic-tracker"
      className="border-y border-line py-10"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="label">Study tracker</p>
              <h2
                id="course-topic-tracker"
                className="mt-3 font-display text-3xl font-semibold leading-tight"
              >
                {tracker.title}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
                {tracker.description}
              </p>
            </div>

            <div className="min-w-48">
              <div className="label flex items-center justify-between">
                <span>Progress</span>
                <span className="text-ink">
                  {hydrated ? `${done}/${total}` : total}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-500"
                  style={{ width: hydrated ? `${pct}%` : "0%" }}
                />
              </div>
              {hydrated && inProgressCount > 0 && (
                <p className="mt-2 text-xs text-faint">
                  {inProgressCount} in progress
                </p>
              )}
              {resumeTopic && (
                <button
                  type="button"
                  onClick={() => setSelectedId(resumeTopic.id)}
                  title={`Resume ${resumeTopic.title}`}
                  className="group relative mt-3 rounded-full border border-line-strong px-3 py-1.5 text-xs text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  Resume current
                  <ButtonHint>Jump to your in-progress topic.</ButtonHint>
                </button>
              )}
            </div>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-[1fr_12rem]">
            <label className="block">
              <span className="label mb-2 block text-[0.62rem]">
                Search topics
              </span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="RAG, Bedrock, governance..."
                className="h-11 w-full rounded-lg border border-line bg-paper px-3 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-accent"
              />
            </label>

            <label className="block">
              <span className="label mb-2 block text-[0.62rem]">Area</span>
              <select
                value={groupFilter}
                onChange={(event) => setGroupFilter(event.target.value)}
                className="h-11 w-full rounded-lg border border-line bg-paper px-3 text-sm text-ink outline-none transition-colors focus:border-accent"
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

          <div className="mt-4 flex flex-wrap gap-2">
            {STATUS_FILTERS.map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  aria-pressed={active}
                  title={filterHint(status)}
                  className={`group relative rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-accent bg-accent text-paper"
                      : "border-line text-muted hover:border-line-strong hover:text-ink"
                  }`}
                >
                  {filterLabel(status)}
                  <ButtonHint>{filterHint(status)}</ButtonHint>
                </button>
              );
            })}
          </div>

          <ol className="mt-6 grid gap-3">
            {visibleTopics.map((topic) => {
              const topicStatus = getStatus(topic.id);
              const active = selected?.id === topic.id;

              return (
                <li
                  key={topic.id}
                  className={`rounded-lg border bg-paper transition-colors ${
                    active
                      ? "border-line-strong"
                      : "border-line hover:border-line-strong"
                  }`}
                  style={{ borderLeftColor: topic.accent }}
                >
                  <div className="grid grid-cols-[2.75rem_1fr] gap-1 p-3 sm:grid-cols-[2.75rem_1fr_auto] sm:items-start">
                    <button
                      type="button"
                      onClick={() => toggle(topic.id)}
                      aria-label={quickActionHint(topicStatus)}
                      title={quickActionHint(topicStatus)}
                      className={`group relative mt-0.5 grid h-9 w-9 place-items-center rounded-full border text-[0.62rem] font-semibold transition-colors ${statusBadgeClass(
                        topicStatus
                      )}`}
                    >
                      <span aria-hidden>{STATUS_DOTS[topicStatus]}</span>
                      <ButtonHint>{quickActionHint(topicStatus)}</ButtonHint>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedId(topic.id)}
                      title={`Preview ${topic.title}`}
                      className="group relative text-left"
                    >
                      <span className="label text-[0.58rem] text-faint">
                        {topic.groupTitle}
                        {topic.weight ? ` / ${topic.weight}` : ""}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="font-display text-lg font-medium leading-snug text-ink">
                          {topic.title}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[0.62rem] font-medium ${statusBadgeClass(
                            topicStatus
                          )}`}
                        >
                          {STATUS_LABELS[topicStatus]}
                        </span>
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-muted">
                        {topic.description}
                      </span>
                    </button>

                    <div className="col-span-2 flex items-center gap-2 pl-11 sm:col-span-1 sm:pl-0">
                      {topic.href && (
                        <Link
                          href={topic.href}
                          title={`Open reference for ${topic.title}`}
                          className="group relative rounded-full border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                        >
                          Open
                          <ButtonHint>Open the merged reference section.</ButtonHint>
                        </Link>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {visibleTopics.length === 0 && (
            <p className="mt-6 rounded-lg border border-line bg-surface/50 p-4 text-sm text-muted">
              No topics match this filter.
            </p>
          )}
        </div>

        {selected && (
          <aside className="lg:sticky lg:top-20 lg:self-start">
            <div className="rounded-lg border border-line bg-surface/50 p-5">
              <p className="label text-[0.6rem]">
                {selected.groupTitle}
                {selected.weight ? ` / ${selected.weight}` : ""}
              </p>
              <div className="mt-3 flex flex-wrap items-start gap-2">
                <h3 className="font-display text-2xl font-semibold leading-tight">
                  {selected.title}
                </h3>
                <span
                  className={`mt-1 rounded-full border px-2 py-0.5 text-[0.62rem] font-medium ${statusBadgeClass(
                    selectedStatus
                  )}`}
                >
                  {STATUS_LABELS[selectedStatus]}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {selected.description}
              </p>

              <div className="mt-5">
                <p className="label text-[0.6rem]">Preview</p>
                <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
                  {selected.objectives.slice(0, 5).map((objective) => (
                    <li key={objective} className="flex gap-2">
                      <span
                        aria-hidden
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                      />
                      <span>{objective}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {selected.services && selected.services.length > 0 && (
                <div className="mt-5">
                  <p className="label text-[0.6rem]">AWS touchpoints</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selected.services.map((service) => (
                      <span
                        key={service}
                        className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-muted"
                      >
                        {service}
                      </span>
                    ))}
                  </div>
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
                        className={`group relative rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? statusBadgeClass(status)
                            : "border-line text-muted hover:border-line-strong hover:text-ink"
                        }`}
                      >
                        {STATUS_LABELS[status]}
                        <ButtonHint>{STATUS_HINTS[status]}</ButtonHint>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {selected.href && (
                  <Link
                    href={selected.href}
                    title={`Open reference for ${selected.title}`}
                    className="group relative rounded-full border border-line-strong px-4 py-2 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
                  >
                    Open reference
                    <ButtonHint>Open the source section in the merged hub.</ButtonHint>
                  </Link>
                )}
              </div>

              {selected.status && (
                <p className="mt-4 text-xs leading-relaxed text-faint">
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
