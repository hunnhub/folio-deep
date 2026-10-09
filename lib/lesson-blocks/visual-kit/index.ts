import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";
import { fenceSource } from "../hast";
import type { KitKind } from "./chrome";
import { classDiagram } from "./class-diagram";
import { codeCompare } from "./code-compare";
import { dispatchTrace } from "./dispatch-trace";
import { hashBuckets } from "./hash-buckets";
import { heapView } from "./heap-view";
import { predictOutput } from "./predict-output";
import { sequenceView } from "./sequence-view";
import { stateMachine } from "./state-machine";
import { threadTimeline } from "./thread-timeline";

/**
 * The visual kit: a fixed set of lesson visuals, each written as a JSON fence
 * (```heap-view, ```class-diagram, ...) and rendered to semantic HTML and SVG
 * on the server. Lessons never invent a new kind of visual; they fill in one
 * of these.
 *
 * A block that fails validation throws with every problem listed by path, so
 * the page render (and `next build`) fails instead of shipping a visual with
 * pieces silently missing.
 */

type Builder = (source: string, index: number) => Element;

const BUILDERS: Record<KitKind, Builder> = {
  "heap-view": heapView,
  "dispatch-trace": dispatchTrace,
  "class-diagram": classDiagram,
  "code-compare": codeCompare,
  "sequence-view": sequenceView,
  "predict-output": predictOutput,
  "hash-buckets": hashBuckets,
  "state-machine": stateMachine,
  "thread-timeline": threadTimeline,
};

export const VISUAL_KIT_FENCES = Object.keys(BUILDERS) as KitKind[];

export type KitProblem = { line: number; kind: KitKind; index: number; message: string };

/**
 * Validate every kit block in a Markdown file without rendering the page.
 * Used by scripts/check-oop-lessons.mjs so an author sees each problem with
 * its line number before the lesson ever reaches the build.
 */
export function validateVisualKitMarkdown(markdown: string): KitProblem[] {
  const problems: KitProblem[] = [];
  const counts = new Map<string, number>();
  const fence = /^```([a-z-]+)[^\n]*\n([\s\S]*?)^```[ \t]*$/gm;
  let match: RegExpExecArray | null;
  while ((match = fence.exec(markdown)) !== null) {
    const kind = match[1] as KitKind;
    if (!VISUAL_KIT_FENCES.includes(kind)) continue;
    const index = (counts.get(kind) ?? 0) + 1;
    counts.set(kind, index);
    const line = markdown.slice(0, match.index).split("\n").length;
    try {
      BUILDERS[kind](match[2], index);
    } catch (error) {
      problems.push({
        line,
        kind,
        index,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return problems;
}

/** True when Markdown contains at least one kit fence. */
export function usesVisualKit(markdown: string): boolean {
  return VISUAL_KIT_FENCES.some((kind) => markdown.includes("```" + kind));
}

export function rehypeVisualKit() {
  return (tree: Root) => {
    const counts = new Map<string, number>();
    const problems: string[] = [];

    visit(tree, "element", (node: Element, index, parent) => {
      if (!parent || typeof index !== "number") return;
      const fence = fenceSource(node);
      if (!fence) return;
      const kind = VISUAL_KIT_FENCES.find((k) =>
        fence.classes.includes(`language-${k}`)
      );
      if (!kind) return;

      const number = (counts.get(kind) ?? 0) + 1;
      counts.set(kind, number);
      try {
        parent.children[index] = BUILDERS[kind](
          fence.source,
          number
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        problems.push(`${kind} #${number}\n${message}`);
      }
    });

    if (problems.length > 0) {
      throw new Error(
        `Visual kit: ${problems.length} invalid block${problems.length === 1 ? "" : "s"}\n\n${problems.join("\n\n")}`
      );
    }
  };
}
