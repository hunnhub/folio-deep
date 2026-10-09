import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import {
  CAPTION_WORDS,
  MAX_STEPS,
  caption,
  javaBlock,
  panel,
  shell,
} from "./chrome";
import { Reader, parseJson } from "./read";

/**
 * Dispatch trace: how one call is resolved, in the two stages every Java call
 * goes through. The compile-time column is the declared type's chain: may this
 * call be written at all, and which signature does it bind to? The run-time
 * column is the object's chain: starting at the object's class, walk up until
 * an implementation is found.
 *
 * Members are written as they read in code, with an optional leading keyword:
 * "speak()", "static describe()", "field name", "private secret()",
 * "abstract area()", "final id()", "default greet()".
 */

const STAGES = ["compile", "run"] as const;
const RESULTS = ["found", "not-here", "missing", "runs", "bound"] as const;
const TAGS = ["static", "private", "final", "abstract", "default", "field"];

type Stage = (typeof STAGES)[number];
type Result = (typeof RESULTS)[number];

type Member = { tag?: string; signature: string };
type ClassInfo = { name: string; parent?: string; members: Member[] };
type Step = {
  call: string;
  stage: Stage;
  at: string;
  find?: string;
  result: Result;
  candidates: string[];
  declared: string;
  object: string;
  caption: string;
};
type DispatchSpec = {
  title: string;
  intro?: string;
  code?: string;
  classes: Map<string, ClassInfo>;
  steps: Step[];
};

const RESULT_TEXT: Record<Result, string> = {
  found: "allowed",
  "not-here": "not here, keep looking",
  missing: "compile error",
  runs: "runs",
  bound: "bound now, no run-time lookup",
};

function parseMember(raw: string): Member {
  const [first, ...rest] = raw.split(/\s+/);
  if (TAGS.includes(first) && rest.length > 0) {
    return { tag: first, signature: rest.join(" ") };
  }
  return { signature: raw };
}

function chain(classes: Map<string, ClassInfo>, leaf: string): ClassInfo[] {
  const out: ClassInfo[] = [];
  let current = classes.get(leaf);
  const seen = new Set<string>();
  while (current && !seen.has(current.name)) {
    seen.add(current.name);
    out.unshift(current);
    current = current.parent ? classes.get(current.parent) : undefined;
  }
  return out;
}

function parseDispatch(source: string): DispatchSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", [
    "title",
    "intro",
    "code",
    "classes",
    "declared",
    "object",
    "call",
    "steps",
  ]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }

  const title = reader.text(root, "title", "block", { max: 80 });
  const intro = reader.text(root, "intro", "block", { optional: true, max: 200 });
  const code = reader.code(root, "code", "block", { maxLines: 8, optional: true });

  const classes = new Map<string, ClassInfo>();
  reader.array(root, "classes", "block", { min: 1, max: 6 }).forEach((raw, i) => {
    const at = `classes[${i}]`;
    const info = reader.object(raw, at, ["name", "extends", "members"]);
    if (!info) return;
    const name = reader.text(info, "name", at, { max: 22 });
    const parent = reader.text(info, "extends", at, { optional: true, max: 22 });
    const members = reader
      .array(info, "members", at, { min: 0, max: 5, optional: true })
      .map((member, m) => parseMember(reader.checkText(member, `${at}.members[${m}]`, { max: 30 }) ?? "?"));
    if (classes.has(name)) reader.fail(`${at}.name`, `"${name}" is declared twice`);
    classes.set(name, { name, parent, members });
  });
  classes.forEach((info) => {
    if (info.parent && !classes.has(info.parent)) {
      reader.fail(`classes.${info.name}.extends`, `"${info.parent}" is not one of the classes`);
    }
  });

  const isSubtype = (child: string, parent: string) =>
    chain(classes, child).some((c) => c.name === parent);

  let declared = reader.text(root, "declared", "block", { max: 22 });
  let object = reader.text(root, "object", "block", { max: 22 });
  let call = reader.text(root, "call", "block", { optional: true, max: 40 }) ?? "";

  const steps = reader
    .array(root, "steps", "block", { min: 1, max: MAX_STEPS })
    .map((raw, s): Step => {
      const at = `steps[${s}]`;
      const step = reader.object(raw, at, [
        "call",
        "stage",
        "at",
        "find",
        "result",
        "candidates",
        "declared",
        "object",
        "caption",
      ]);
      if (!step) {
        return { call, stage: "compile", at: "", result: "found", candidates: [], declared, object, caption: "" };
      }
      call = reader.text(step, "call", at, { optional: true, max: 40 }) ?? call;
      if (!call) reader.fail(`${at}.call`, "no call yet: set call on the block or on this step");
      declared = reader.text(step, "declared", at, { optional: true, max: 22 }) ?? declared;
      object = reader.text(step, "object", at, { optional: true, max: 22 }) ?? object;
      if (!classes.has(declared)) reader.fail(`${at}`, `declared type "${declared}" is not one of the classes`);
      if (!classes.has(object)) reader.fail(`${at}`, `object class "${object}" is not one of the classes`);
      if (classes.has(declared) && classes.has(object) && !isSubtype(object, declared)) {
        reader.fail(at, `a ${object} cannot sit behind a ${declared} reference (not a subtype)`);
      }

      const stage = reader.oneOf(step, "stage", at, STAGES);
      const where = reader.text(step, "at", at, { max: 22 });
      const result = reader.oneOf(step, "result", at, RESULTS);
      const find = reader.text(step, "find", at, { optional: true, max: 30 });
      const candidates = reader
        .array(step, "candidates", at, { min: 0, max: 4, optional: true })
        .map((c, i) => reader.checkText(c, `${at}.candidates[${i}]`, { max: 30 }) ?? "");

      const lane = chain(classes, stage === "compile" ? declared : object).map((c) => c.name);
      if (where && !lane.includes(where)) {
        reader.fail(
          `${at}.at`,
          `"${where}" is not on the ${stage === "compile" ? `declared type's (${declared})` : `object's (${object})`} chain: ${lane.join(" > ")}`
        );
      }
      const members = classes.get(where)?.members ?? [];
      const has = (signature: string) => members.some((m) => m.signature === parseMember(signature).signature);
      if (find && ["found", "runs", "bound"].includes(result) && !has(find)) {
        reader.fail(`${at}.find`, `${where} has no member "${find}" (it has: ${members.map((m) => m.signature).join(", ") || "none"})`);
      }
      if (find && ["not-here", "missing"].includes(result) && has(find)) {
        reader.fail(`${at}.result`, `${where} does declare "${find}", so "${result}" is wrong here`);
      }
      candidates.forEach((c, i) => {
        if (!has(c)) reader.fail(`${at}.candidates[${i}]`, `${where} has no member "${c}"`);
      });

      return {
        call,
        stage,
        at: where,
        find,
        result,
        candidates,
        declared,
        object,
        caption: reader.text(step, "caption", at, { maxWords: CAPTION_WORDS }),
      };
    });

  reader.done();
  return { title, intro, code, classes, steps };
}

/* ------------------------------------------------------------- rendering */

function memberItem(member: Member, state?: { mark: string; label?: string }): Element {
  const children: ElementContent[] = [];
  if (member.tag) {
    children.push(element("span", { className: ["vk-dt__tag"] }, [text(member.tag)]));
  }
  children.push(element("span", { className: ["vk-dt__sig"] }, [text(member.signature)]));
  if (state?.label) {
    children.push(element("span", { className: ["vk-dt__result"] }, [text(state.label)]));
  }
  return element(
    "li",
    {
      className: ["vk-dt__member"],
      ...(state ? { "data-vk-mark": state.mark } : {}),
    },
    children
  );
}

function lane(
  spec: DispatchSpec,
  step: Step,
  stage: Stage,
  trail: Map<string, Result>
): Element {
  const leaf = stage === "compile" ? step.declared : step.object;
  const classes = chain(spec.classes, leaf);
  const active = step.stage === stage;
  const cards: ElementContent[] = [];

  classes.forEach((info, i) => {
    const isAt = active && info.name === step.at;
    const visited = active ? trail.get(info.name) : undefined;
    const badge =
      info.name === leaf
        ? stage === "compile"
          ? "declared type"
          : "object's class"
        : null;
    const members = info.members.map((member) => {
      const findSig = step.find ? parseMember(step.find).signature : null;
      if (isAt && findSig && member.signature === findSig) {
        return memberItem(member, { mark: step.result, label: RESULT_TEXT[step.result] });
      }
      if (isAt && step.candidates.some((c) => parseMember(c).signature === member.signature)) {
        return memberItem(member, { mark: "candidate", label: "applies" });
      }
      return memberItem(member);
    });
    if (isAt && step.find && (step.result === "not-here" || step.result === "missing")) {
      members.push(
        element("li", { className: ["vk-dt__member", "vk-dt__member--absent"], "data-vk-mark": step.result }, [
          element("span", { className: ["vk-dt__sig"] }, [text(parseMember(step.find).signature)]),
          element("span", { className: ["vk-dt__result"] }, [text(RESULT_TEXT[step.result])]),
        ])
      );
    }

    if (i > 0) {
      cards.push(element("div", { className: ["vk-dt__link"], "aria-hidden": "true" }, []));
    }
    cards.push(
      element(
        "div",
        {
          className: ["vk-dt__class"],
          ...(isAt ? { "data-vk-here": step.result } : {}),
          ...(!isAt && visited ? { "data-vk-visited": visited } : {}),
        },
        [
          element("div", { className: ["vk-dt__class-head"] }, [
            element("span", { className: ["vk-dt__name"] }, [text(info.name)]),
            ...(badge ? [element("span", { className: ["vk-dt__badge"] }, [text(badge)])] : []),
          ]),
          members.length > 0
            ? element("ul", { className: ["vk-dt__members"] }, members)
            : element("p", { className: ["vk-dt__empty"] }, [text("no members shown")]),
        ]
      )
    );
  });

  return element(
    "section",
    {
      className: ["vk-dt__lane"],
      "data-vk-stage": stage,
      ...(active ? { "data-vk-active-lane": "" } : {}),
    },
    [
      element("p", { className: ["vk-dt__lane-head"] }, [
        element("span", { className: ["vk-dt__lane-title"] }, [
          text(stage === "compile" ? "1 · Compile time" : "2 · Run time"),
        ]),
        element("span", { className: ["vk-dt__lane-rule"] }, [
          text(
            stage === "compile"
              ? `checks ${step.declared}, the declared type`
              : `starts at ${step.object}, walks up`
          ),
        ]),
      ]),
      element("div", { className: ["vk-dt__chain"] }, cards),
    ]
  );
}

export function dispatchTrace(source: string, index: number): Element {
  const spec = parseDispatch(source);

  const panels = spec.steps.map((step, s) => {
    // Earlier steps of the same lookup leave a trail on the classes they checked.
    const trail = new Map<string, Result>();
    for (let k = s - 1; k >= 0; k -= 1) {
      const earlier = spec.steps[k];
      if (earlier.call !== step.call || earlier.stage !== step.stage) break;
      if (!trail.has(earlier.at)) trail.set(earlier.at, earlier.result);
    }
    return panel(s, "vk-dt__step", [
      element("p", { className: ["vk-dt__call"] }, [
        element("span", { className: ["vk-dt__call-label"] }, [text("Call")]),
        element("span", { className: ["vk-dt__expr"] }, [text(step.call)]),
      ]),
      element("div", { className: ["vk-dt__lanes"] }, [
        lane(spec, step, "compile", trail),
        lane(spec, step, "run", trail),
      ]),
      caption(s, step.caption),
    ]);
  });

  const body: ElementContent[] = [];
  if (spec.code) {
    body.push(element("div", { className: ["vk-dt__code"] }, [javaBlock(spec.code)]));
  }
  body.push(element("div", { className: ["vk-dt", "vk__stack"] }, panels));

  return shell({
    kind: "dispatch-trace",
    index,
    title: spec.title,
    intro: spec.intro,
    steps: spec.steps.length,
    body,
  });
}
