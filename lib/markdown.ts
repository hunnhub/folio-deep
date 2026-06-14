import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkSmartypants from "remark-smartypants";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypePrettyCode, { type Options as PrettyCodeOptions } from "rehype-pretty-code";
import rehypeStringify from "rehype-stringify";
import { visit } from "unist-util-visit";
import { toString as mdastToString } from "mdast-util-to-string";
import GithubSlugger from "github-slugger";
import type { Root } from "mdast";

export type Heading = {
  depth: 2 | 3;
  text: string;
  id: string;
};

const prettyCodeOptions: PrettyCodeOptions = {
  // Two real Shiki themes, emitted as CSS variables so the code block
  // follows the site theme. Calm, editorial palettes — not neon.
  theme: { light: "github-light", dark: "github-dark-dimmed" },
  // We paint the code surface ourselves in CSS for a cohesive look.
  keepBackground: false,
  defaultLang: { block: "text", inline: "text" },
};

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkSmartypants, { dashes: "oldschool" })
  .use(remarkRehype)
  .use(rehypeSlug)
  .use(rehypeAutolinkHeadings, {
    behavior: "prepend",
    properties: {
      className: ["heading-anchor"],
      "aria-label": "Permalink to this section",
      tabIndex: -1,
    },
    // The glyph itself is drawn with CSS ::before so the anchor stays empty
    // and screen-reader friendly via aria-label.
    content: [],
  })
  .use(rehypePrettyCode, prettyCodeOptions)
  .use(rehypeStringify);

/** Render trusted Markdown (our own content files) to an HTML string. */
export async function renderMarkdown(markdown: string): Promise<string> {
  const file = await processor.process(markdown);
  return String(file);
}

/**
 * Collect h2/h3 headings for a table of contents. Slugs are generated with
 * the same algorithm rehype-slug uses, so anchors line up exactly.
 */
export function collectHeadings(markdown: string): Heading[] {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown) as Root;
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];

  visit(tree, "heading", (node) => {
    if (node.depth !== 2 && node.depth !== 3) return;
    const text = mdastToString(node).trim();
    if (!text) return;
    headings.push({ depth: node.depth, text, id: slugger.slug(text) });
  });

  return headings;
}
