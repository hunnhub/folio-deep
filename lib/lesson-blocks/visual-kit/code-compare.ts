import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import { javaBlock, kitId, shell } from "./chrome";
import { Reader, lineCount, parseJson } from "./read";

/**
 * Code compare: two or three versions of the same code (before and after, or
 * approach A, B, C) with numbered pins on the lines that matter and an
 * optional printed output. Two panes sit side by side when there is room and
 * become tabs when there is not; three panes are always tabs.
 */

const TONES = ["bad", "good", "neutral"] as const;
type Tone = (typeof TONES)[number];

type Note = { line: number; text: string };
type Pane = {
  label: string;
  tone: Tone;
  code: string;
  notes: Note[];
  output: string[];
};
type CompareSpec = {
  title: string;
  intro?: string;
  panes: Pane[];
  verdict?: string;
};

function parseCompare(source: string): CompareSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", ["title", "intro", "panes", "verdict"]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }
  const title = reader.text(root, "title", "block", { max: 80 });
  const intro = reader.text(root, "intro", "block", { optional: true, max: 200 });
  const panes = reader.array(root, "panes", "block", { min: 2, max: 3 }).map((raw, i): Pane => {
    const at = `panes[${i}]`;
    const pane = reader.object(raw, at, ["label", "tone", "code", "notes", "output"]);
    if (!pane) return { label: "?", tone: "neutral", code: "", notes: [], output: [] };
    const code = reader.code(pane, "code", at, { maxLines: 30 }) ?? "";
    const lines = code ? lineCount(code) : 0;
    const seen = new Set<number>();
    const notes = reader
      .array(pane, "notes", at, { min: 0, max: 4, optional: true })
      .map((rawNote, n): Note => {
        const nat = `${at}.notes[${n}]`;
        const note = reader.object(rawNote, nat, ["line", "text"]);
        if (!note) return { line: 1, text: "" };
        const line = reader.integer(note, "line", nat, { min: 1, max: Math.max(lines, 1) }) ?? 1;
        if (seen.has(line)) reader.fail(`${nat}.line`, `line ${line} already has a note`);
        seen.add(line);
        return { line, text: reader.text(note, "text", nat, { maxWords: 30 }) };
      })
      .sort((a, b) => a.line - b.line);
    const output = reader
      .array(pane, "output", at, { min: 0, max: 6, optional: true })
      .map((line, n) => reader.checkText(line, `${at}.output[${n}]`, { max: 72 }) ?? "");
    return {
      label: reader.text(pane, "label", at, { max: 28 }),
      tone: reader.oneOf(pane, "tone", at, TONES, "neutral"),
      code,
      notes,
      output,
    };
  });
  const verdict = reader.text(root, "verdict", "block", { optional: true, maxWords: 30 });
  reader.done();
  return { title, intro, panes, verdict };
}

function paneBody(pane: Pane, id: string, p: number): Element {
  // Pinned lines carry their note number, drawn as a badge by CSS.
  const meta = pane.notes.map((note, n) => `{${note.line}}#${n + 1}`).join(" ");
  const children: ElementContent[] = [
    element("p", { className: ["vk-cmp__label"], "data-vk-tone": pane.tone }, [text(pane.label)]),
    element("div", { className: ["vk-cmp__code"] }, [javaBlock(pane.code, meta)]),
  ];
  if (pane.notes.length > 0) {
    children.push(
      element(
        "ol",
        { className: ["vk-cmp__notes"] },
        pane.notes.map((note, n) =>
          element("li", {}, [
            element("span", { className: ["vk-cmp__pin"] }, [text(String(n + 1))]),
            element("span", {}, [text(note.text)]),
          ])
        )
      )
    );
  }
  if (pane.output.length > 0) {
    children.push(
      element("div", { className: ["vk-console"] }, [
        element("span", { className: ["vk-console__label"] }, [text("Output")]),
        element(
          "samp",
          { className: ["vk-console__out"] },
          pane.output.map((line) => element("span", { className: ["vk-console__line"] }, [text(line)]))
        ),
      ])
    );
  }
  return element(
    "section",
    {
      className: ["vk-cmp__pane"],
      id: `${id}-pane-${p}`,
      role: "tabpanel",
      "aria-labelledby": `${id}-tab-${p}`,
      "data-vk-pane": String(p),
      "data-vk-tone": pane.tone,
      ...(p === 0 ? { "data-vk-shown": "" } : {}),
    },
    children
  );
}

export function codeCompare(source: string, index: number): Element {
  const spec = parseCompare(source);
  const id = kitId("code-compare", index);

  const tabs = element(
    "div",
    { className: ["vk-cmp__tabs"], role: "tablist", "aria-label": "Versions" },
    spec.panes.map((pane, p) =>
      element(
        "button",
        {
          type: "button",
          role: "tab",
          id: `${id}-tab-${p}`,
          className: ["vk-cmp__tab"],
          "data-vk-tab": String(p),
          "data-vk-tone": pane.tone,
          "aria-selected": p === 0 ? "true" : "false",
          "aria-controls": `${id}-pane-${p}`,
          tabIndex: p === 0 ? 0 : -1,
        },
        [text(pane.label)]
      )
    )
  );

  const body: ElementContent[] = [
    element(
      "div",
      {
        className: ["vk-cmp"],
        "data-vk-tabs": "",
        "data-vk-panes": String(spec.panes.length),
      },
      [tabs, element("div", { className: ["vk-cmp__panes"] }, spec.panes.map((pane, p) => paneBody(pane, id, p)))]
    ),
  ];
  if (spec.verdict) {
    body.push(element("p", { className: ["vk-cmp__verdict"] }, [text(spec.verdict)]));
  }

  return shell({
    kind: "code-compare",
    index,
    title: spec.title,
    intro: spec.intro,
    steps: 1,
    body,
  });
}
