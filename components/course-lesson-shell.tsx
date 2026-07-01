"use client";

import { useState, type ReactNode } from "react";
import {
  BookOpenIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
} from "@/components/learn-icons";

export function CourseLessonShell({
  sidebar,
  children,
}: {
  sidebar: ReactNode;
  children: ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const toggleLabel = sidebarOpen
    ? "Collapse guide sidebar"
    : "Expand guide sidebar";

  return (
    <div className="learn-lesson-shell bg-paper lg:h-[calc(100dvh-3.5rem)] lg:overflow-hidden">
      <div className="mx-auto flex max-w-[112rem] flex-col lg:h-full lg:flex-row">
        <aside
          aria-label="Lesson guide"
          className={`hidden shrink-0 border-r border-line bg-paper/90 transition-[width] duration-300 ease-out lg:flex lg:h-full ${
            sidebarOpen ? "lg:w-72 xl:w-80" : "lg:w-[4.75rem]"
          }`}
        >
          <div className="flex min-h-0 w-full flex-col">
            <div
              className={`flex h-14 shrink-0 items-center border-b border-line ${
                sidebarOpen ? "justify-between gap-3 px-4" : "justify-center px-2"
              }`}
            >
              {sidebarOpen && (
                <div className="min-w-0">
                  <p className="label text-[0.58rem] text-faint">Study guide</p>
                </div>
              )}
              <button
                type="button"
                onClick={() => setSidebarOpen((open) => !open)}
                aria-label={toggleLabel}
                aria-expanded={sidebarOpen}
                title={toggleLabel}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-ink focus-visible:text-ink"
              >
                {sidebarOpen ? (
                  <PanelLeftCloseIcon className="h-4 w-4" />
                ) : (
                  <PanelLeftOpenIcon className="h-4 w-4" />
                )}
              </button>
            </div>

            {sidebarOpen ? (
              <div className="scrollbar-slim min-h-0 flex-1 overflow-y-auto px-5 py-6">
                {sidebar}
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col items-center gap-5 px-2 py-6 text-faint">
                <BookOpenIcon className="h-[1.125rem] w-[1.125rem]" />
                <span className="label text-[0.56rem] [writing-mode:vertical-rl]">
                  Guide
                </span>
              </div>
            )}
          </div>
        </aside>

        <section
          data-lesson-scroll="true"
          className="scrollbar-slim min-w-0 flex-1 lg:h-full lg:overflow-y-auto lg:overscroll-contain"
        >
          <div className="px-5 sm:px-8 lg:px-12 xl:px-16">{children}</div>
        </section>
      </div>
    </div>
  );
}
