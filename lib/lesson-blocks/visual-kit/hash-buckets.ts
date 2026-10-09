import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import { CAPTION_WORDS, MAX_STEPS, caption, panel, shell } from "./chrome";
import { Reader, parseJson, type Obj } from "./read";

/**
 * Hash buckets: a HashMap or HashSet drawn as its bucket array. Each step is
 * one operation: the hash picks a bucket, equals is tried against the entries
 * already there, and the operation lands, finds, or misses. Entries that sit
 * in a bucket their current hash no longer points to can be marked stranded.
 */

const RESULTS = ["added", "found", "missing", "replaced"] as const;
type Result = (typeof RESULTS)[number];

type Entry = { label: string; stranded: boolean };
type Step = {
  op: string;
  hash?: string;
  entries: Map<number, Entry[]>;
  probe?: { bucket: number; compare: string[]; result: Result };
  caption: string;
};
type BucketSpec = { title: string; intro?: string; buckets: number; steps: Step[] };

const RESULT_TEXT: Record<Result, string> = {
  added: "added",
  found: "found",
  missing: "not found",
  replaced: "value replaced",
};

function parseBuckets(source: string): BucketSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", ["title", "intro", "buckets", "steps"]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }
  const title = reader.text(root, "title", "block", { max: 80 });
  const intro = reader.text(root, "intro", "block", { optional: true, max: 200 });
  const buckets = reader.integer(root, "buckets", "block", { min: 2, max: 16 }) ?? 8;

  const steps = reader.array(root, "steps", "block", { min: 1, max: MAX_STEPS }).map((raw, s): Step => {
    const at = `steps[${s}]`;
    const step = reader.object(raw, at, ["op", "hash", "entries", "probe", "caption"]);
    if (!step) return { op: "", entries: new Map(), caption: "" };
    const entries = new Map<number, Entry[]>();
    const record = step.entries === undefined ? {} : reader.record(step.entries, `${at}.entries`);
    Object.entries(record ?? {}).forEach(([bucket, list]) => {
      const bat = `${at}.entries.${bucket}`;
      const n = Number(bucket);
      if (!Number.isInteger(n) || n < 0 || n >= buckets) {
        reader.fail(bat, `bucket must be 0 to ${buckets - 1}`);
        return;
      }
      if (!Array.isArray(list)) {
        reader.fail(bat, "must be an array of entries");
        return;
      }
      entries.set(
        n,
        list.map((item, i): Entry => {
          if (typeof item === "string") {
            return { label: reader.checkText(item, `${bat}[${i}]`, { max: 20 }) ?? "?", stranded: false };
          }
          const entry = reader.object(item, `${bat}[${i}]`, ["label", "stranded"]);
          if (!entry) return { label: "?", stranded: false };
          return {
            label: reader.text(entry, "label", `${bat}[${i}]`, { max: 20 }),
            stranded: reader.boolean(entry, "stranded", `${bat}[${i}]`),
          };
        })
      );
    });

    let probe: Step["probe"];
    if (step.probe !== undefined) {
      const pat = `${at}.probe`;
      const p = reader.object(step.probe, pat, ["bucket", "compare", "result"]) as Obj | null;
      if (p) {
        const bucket = reader.integer(p, "bucket", pat, { min: 0, max: buckets - 1 }) ?? 0;
        const inBucket = (entries.get(bucket) ?? []).map((e) => e.label);
        const compare = reader
          .array(p, "compare", pat, { min: 0, max: 4, optional: true })
          .map((c, i) => {
            const label = reader.checkText(c, `${pat}.compare[${i}]`) ?? "";
            if (!inBucket.includes(label)) {
              reader.fail(`${pat}.compare[${i}]`, `"${label}" is not in bucket ${bucket} this step`);
            }
            return label;
          });
        probe = { bucket, compare, result: reader.oneOf(p, "result", pat, RESULTS) };
      }
    }
    return {
      op: reader.text(step, "op", at, { max: 44 }),
      hash: reader.text(step, "hash", at, { optional: true, max: 60 }),
      entries,
      probe,
      caption: reader.text(step, "caption", at, { maxWords: CAPTION_WORDS }),
    };
  });
  reader.done();
  return { title, intro, buckets, steps };
}

export function hashBuckets(source: string, index: number): Element {
  const spec = parseBuckets(source);

  const panels = spec.steps.map((step, s) => {
    const before = s > 0 ? spec.steps[s - 1].entries : null;
    const rows: ElementContent[] = [];
    for (let b = 0; b < spec.buckets; b += 1) {
      const list = step.entries.get(b) ?? [];
      const previous = before?.get(b)?.map((e) => e.label) ?? [];
      const probed = step.probe?.bucket === b;
      const chain: ElementContent[] = [];
      list.forEach((entry, i) => {
        if (i > 0) chain.push(element("span", { className: ["vk-hb__link"], "aria-hidden": "true" }, [text("→")]));
        const compared = probed && step.probe?.compare.includes(entry.label);
        chain.push(
          element(
            "span",
            {
              className: ["vk-hb__entry"],
              ...(before && !previous.includes(entry.label) ? { "data-vk-change": "new" } : {}),
              ...(compared ? { "data-vk-compared": "" } : {}),
              ...(entry.stranded ? { "data-vk-stranded": "" } : {}),
            },
            [text(entry.label)]
          )
        );
      });
      if (probed && step.probe) {
        chain.push(
          element("span", { className: ["vk-hb__result"], "data-vk-result": step.probe.result }, [
            text(RESULT_TEXT[step.probe.result]),
          ])
        );
      }
      rows.push(
        element("li", { className: ["vk-hb__bucket"], ...(probed ? { "data-vk-probed": "" } : {}) }, [
          element("span", { className: ["vk-hb__index"] }, [text(String(b))]),
          element("span", { className: ["vk-hb__chain"] }, chain.length > 0 ? chain : [element("span", { className: ["vk-hb__empty"] }, [text("empty")])]),
        ])
      );
    }
    return panel(s, "vk-hb__step", [
      element("div", { className: ["vk-hb__op"] }, [
        element("span", { className: ["vk-hb__expr"] }, [text(step.op)]),
        ...(step.hash ? [element("span", { className: ["vk-hb__hash"] }, [text(step.hash)])] : []),
      ]),
      element("ol", { className: ["vk-hb__table"], start: "0" }, rows),
      caption(s, step.caption),
    ]);
  });

  return shell({
    kind: "hash-buckets",
    index,
    title: spec.title,
    intro: spec.intro,
    steps: spec.steps.length,
    wide: false,
    body: [element("div", { className: ["vk-hb", "vk__stack"] }, panels)],
  });
}
