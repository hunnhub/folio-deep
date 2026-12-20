import type { SearchDocType } from "@/lib/search-index";

/**
 * Every word the search launcher and palette show, so the portfolio can hand
 * them a German set. English is the default for headers that pass nothing
 * (Deepak Guides). Kept in its own small module so the client bundle does not
 * pull in the whole site dictionary.
 */
export type SearchStrings = {
  button: string;
  buttonLabel: string;
  /** The Control key's name on this language's keyboards ("Strg" in German). */
  ctrl: string;
  placeholder: string;
  clear: string;
  close: string;
  results: string;
  warming: string;
  nothingFor: string;
  nothingHint: string;
  move: string;
  open: string;
  closeHint: string;
  noMatches: string;
  match: string;
  matches: string;
  groups: {
    recent: string;
    goTo: string;
    latestWriting: string;
    guides: string;
  };
  typeLabel: Record<SearchDocType, string>;
  typeBadge: Record<SearchDocType, string>;
};

export const searchStringsEn: SearchStrings = {
  button: "Search",
  buttonLabel: "Search this site",
  ctrl: "Ctrl",
  placeholder: "Search essays, guides, lessons, projects",
  clear: "Clear search",
  close: "Close search",
  results: "Search results",
  warming: "Warming up…",
  nothingFor: "Nothing for",
  nothingHint: "Try the name of an essay, guide, lesson, project, or tag.",
  move: "move",
  open: "open",
  closeHint: "close",
  noMatches: "no matches",
  match: "match",
  matches: "matches",
  groups: {
    recent: "Recent",
    goTo: "Go to",
    latestWriting: "Latest writing",
    guides: "Guides",
  },
  typeLabel: {
    page: "Pages",
    post: "Writing",
    guide: "Guides",
    lesson: "Lessons",
    project: "Projects",
    tag: "Tags",
    section: "Inside the essays",
  },
  typeBadge: {
    page: "Page",
    post: "Essay",
    guide: "Guide",
    lesson: "Lesson",
    project: "Project",
    tag: "Tag",
    section: "Section",
  },
};
