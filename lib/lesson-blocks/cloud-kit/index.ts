import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";
import { fenceSource } from "../hast";
import { capacityLab } from "./capacity-lab";
import { conceptCards } from "./concept-cards";
import { groupQuestionDecks } from "./deck";
import { definitionBlock } from "./definition";
import { examBlueprint } from "./exam-blueprint";
import { examQuestion } from "./exam-question";
import { scene } from "./scene";

/**
 * The cloud kit: the blocks the CLF-C02 guide is built from, each written as
 * a JSON fence in a lesson and rendered to semantic HTML on the server.
 *
 *   ```exam-question   an exam-style question with every option explained
 *   ```capacity-lab    demand against paid-for capacity, by strategy
 *   ```concept-cards   a set of named ideas with their exam trigger words
 *   ```definition      a definition taken apart, phrase by phrase
 *   ```exam-blueprint  the shape of the exam: questions, time, domains
 *   ```scene           drawn artwork with a small cast, picked by name
 *
 * Two or more exam-style questions in a row become a deck (deck.ts): one
 * card at a time, unlocked by answering, with a score card at the end.
 *
 * Like the visual kit, a block that fails validation throws with every
 * problem listed by path, so a broken block fails the page and `next build`
 * instead of shipping with pieces silently missing.
 */

type Builder = (source: string, index: number) => Element;

const BUILDERS = {
  "exam-question": examQuestion,
  "capacity-lab": capacityLab,
  "concept-cards": conceptCards,
  definition: definitionBlock,
  "exam-blueprint": examBlueprint,
  scene,
} satisfies Record<string, Builder>;

type CloudKind = keyof typeof BUILDERS;

export const CLOUD_KIT_FENCES = Object.keys(BUILDERS) as CloudKind[];

export type CloudKitProblem = { line: number; kind: CloudKind; index: number; message: string };

/** Validate every cloud-kit block in a Markdown file, with line numbers. */
export function validateCloudKitMarkdown(markdown: string): CloudKitProblem[] {
  const problems: CloudKitProblem[] = [];
  const counts = new Map<string, number>();
  const fence = /^```([a-z-]+)[^\n]*\n([\s\S]*?)^```[ \t]*$/gm;
  let match: RegExpExecArray | null;
  while ((match = fence.exec(markdown)) !== null) {
    const kind = match[1] as CloudKind;
    if (!CLOUD_KIT_FENCES.includes(kind)) continue;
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

/** True when Markdown contains at least one cloud-kit fence. */
export function usesCloudKit(markdown: string): boolean {
  return CLOUD_KIT_FENCES.some((kind) => markdown.includes("```" + kind));
}

export function rehypeCloudKit() {
  return (tree: Root) => {
    const counts = new Map<string, number>();
    const problems: string[] = [];

    visit(tree, "element", (node: Element, index, parent) => {
      if (!parent || typeof index !== "number") return;
      const fence = fenceSource(node);
      if (!fence) return;
      const kind = CLOUD_KIT_FENCES.find((k) => fence.classes.includes(`language-${k}`));
      if (!kind) return;

      const number = (counts.get(kind) ?? 0) + 1;
      counts.set(kind, number);
      try {
        parent.children[index] = BUILDERS[kind](fence.source, number);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        problems.push(`${kind} #${number}\n${message}`);
      }
    });

    if (problems.length > 0) {
      throw new Error(
        `Cloud kit: ${problems.length} invalid block${problems.length === 1 ? "" : "s"}\n\n${problems.join("\n\n")}`
      );
    }

    groupQuestionDecks(tree);
  };
}
