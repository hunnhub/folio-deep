# Visual kit: authoring reference

Every diagram in the OOP guide is one of nine blocks. A lesson writes the data as a JSON fence; the site renders it on the server (`lib/lesson-blocks/visual-kit/`) and a small script steps through it (`components/visual-kit.tsx`). Lessons never add a new kind of visual and never hand-draw an SVG.

See every block working at `/learn/oop-java/visual-kit` (a private page: in dev, or in production once unlocked at `/learn/unlock`). Its source, `content/courses/oop-java/visual-kit.md`, is the best set of examples.

## Pick the block by the question

| The lesson needs to show | Block |
| --- | --- |
| what exists in memory: objects, references, aliasing, copies, statics, GC | `heap-view` |
| which method or field a call actually uses, overriding, hiding, overloads | `dispatch-trace` |
| how types relate: inheritance, interfaces, has-a, any design | `class-diagram` |
| two or three versions of the same code: before and after, approach A or B | `code-compare` |
| a trap whose output surprises people | `predict-output` |
| who calls whom, in order: wrappers, observers, chains, proxies | `sequence-view` |
| behaviour that depends on a mode | `state-machine` |
| equals and hashCode, how a HashMap finds things | `hash-buckets` |
| a race between threads | `thread-timeline` |

## Rules for every block

- A block that breaks a rule fails the page render and the build, with every problem listed by path. Nothing is silently dropped. Unknown keys are errors, so a typo cannot vanish.
- `title` at most 80 characters. Captions at most **25 words**. At most **8 steps**. If you need more, it is two visuals.
- One change per step. The caption says what changed and why it matters, not what the reader can already see.
- No em-dashes anywhere, including code and captions.
- Code is given as an array of lines (preferred) or one string with `\n`. Indent with spaces. Every snippet must compile and every output shown must be the real output: the lesson gate compiles and runs the code in every `heap-view`, `predict-output` and `code-compare` block (how, and what it borrows from the lesson's programs: [authoring.md](authoring.md#java)).
- Code lines must fit without scrolling: 48 characters in a `heap-view`, 50 in a two-pane `code-compare`, 84 everywhere else. The gate checks.
- Colour is automatic and means the same thing everywhere: steel = class or object, teal = interface, gold = what this step changed, green = compiles / reachable / correct, rust = error / garbage / broken. You never choose colours.
- Use the guide's cast (`Dog`/`Animal`, `Account`, `Point`, `Shape`, `Order`/`Payment`) unless the lesson's brief names others.

Check a lesson before handing it in (the full contract is [authoring.md](authoring.md)):

```bash
node --import ./scripts/ts-loader.mjs scripts/check-oop-lessons.mjs content/courses/oop-java/06-pass-by-value.md
```

---

## heap-view

Java code beside the stack, the heap, the class area and the String pool. One full snapshot per step; the renderer works out what changed and animates only that. Objects keep their place for the whole walk-through. Objects nothing reaches turn grey and say "unreachable" on their own: reachability is computed, never authored.

```heap-view
{
  "title": "Two variables, one Dog",
  "code": ["Dog a = new Dog(\"Rex\", 3);", "Dog b = a;"],
  "steps": [
    {
      "line": 1,
      "caption": "new builds one Dog. a holds an arrow to it, not the Dog itself.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 3 } }]
    },
    {
      "line": 2,
      "caption": "Assignment copies the arrow. There is still one Dog.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 3 } }]
    }
  ]
}
```

| Field | Rules |
| --- | --- |
| `title`, `intro` | title required; intro optional, 200 characters |
| `code` | 25 lines at most |
| `steps[].line` | the line that just ran; the diagram shows memory after it |
| `steps[].caption` | 25 words |
| `steps[].stack` | 1 to 4 frames in call order, outermost first: `{ "frame": "rename(Dog d)", "vars": { ... } }` |
| `steps[].heap` | 0 to 10 objects: `{ "id", "class", "fields": { ... } }`, or `"items": [ ... ]` for an array, plus `"pool": true` for a String pool literal |
| `steps[].statics` | 0 to 3 classes in the class area: `{ "class": "Account", "fields": { "count": 2 } }` |
| `steps[].out` | lines printed by this step (they accumulate in the console) |
| `steps[].error` | an exception thrown by this step, shown in rust in the console |

Values in `vars`, `fields` and `items`: `"@id"` is a reference to a heap object in the same step, `null` is a null reference, numbers and booleans print as they are, and any other string is shown verbatim, so write Java strings with their quotes: `"\"Rex\""`. An object keeps its class across steps. Variable and field names stay under 18 characters, values under 24.

Include `this` as a variable when the lesson is about `this`. Keep a frame's variables in declaration order. When a method returns, drop its frame in the next step.

## dispatch-trace

How one call is resolved, as two stages side by side. Compile time walks the declared type's chain: may this call be written, and which signature binds? Run time starts at the object's class and walks up until an implementation is found. Earlier steps of the same call leave a trail.

```dispatch-trace
{
  "title": "Animal a = new Dog(); a.speak()",
  "classes": [
    { "name": "Animal", "members": ["speak()", "static describe()", "field name"] },
    { "name": "Dog", "extends": "Animal", "members": ["speak()", "fetch()"] }
  ],
  "declared": "Animal",
  "object": "Dog",
  "steps": [
    { "call": "a.speak()", "stage": "compile", "at": "Animal", "find": "speak()", "result": "found", "caption": "Animal declares speak(), so the call compiles." },
    { "stage": "run", "at": "Dog", "find": "speak()", "result": "runs", "caption": "The search starts at the object's class. Dog's version runs." }
  ]
}
```

| Field | Rules |
| --- | --- |
| `code` | optional setup code, 8 lines |
| `classes` | 1 to 6, each `{ "name", "extends"?, "members" }`, up to 5 members |
| members | written as in code, with an optional leading keyword: `static`, `private`, `final`, `abstract`, `default`, `field` (`"field name"`, `"static describe()"`) |
| `declared`, `object` | the reference's type and the object's class; can change per step (polymorphic loops) |
| `steps[].call` | the expression; carries forward until changed |
| `steps[].stage` | `compile` or `run` |
| `steps[].at` | the class being checked; must be on that stage's chain |
| `steps[].find` | the member looked for |
| `steps[].result` | `found` (allowed), `not-here` (keep walking up), `missing` (compile error), `runs` (this implementation runs), `bound` (fixed at compile time, no run-time lookup: static, private, fields, overload choice) |
| `steps[].candidates` | overloads that apply, marked before one is chosen |

The validator checks the claims: a `found`, `runs` or `bound` member must exist in `at`; a `not-here` or `missing` one must not.

## class-diagram

UML boxes on a grid you choose, with the six relationship arrows drawn as UML defines them. Routing is automatic. On phones the boxes show names only and the members fold into a list.

```class-diagram
{
  "title": "Checkout depends on an interface",
  "types": [
    { "name": "Checkout", "at": [0, 0], "members": ["+ total(Payment p) : Money"] },
    { "name": "Payment", "kind": "interface", "at": [1, 0], "members": ["+ fee(Money amount) : Money"] },
    { "name": "CardPayment", "at": [1, 1], "members": ["+ fee(Money amount) : Money"] }
  ],
  "relations": [
    { "from": "Checkout", "to": "Payment", "type": "dependency", "label": "uses" },
    { "from": "CardPayment", "to": "Payment", "type": "implements" }
  ]
}
```

| Field | Rules |
| --- | --- |
| `types` | 1 to 9: `{ "name", "kind"?, "at": [column, row], "members"? }`; columns and rows 0 to 3, one type per cell |
| `kind` | `class` (default), `abstract`, `interface`, `enum`, `record` |
| members | UML style, up to 7: `"- balance : long"`, `"+ deposit(long amount) : void"`, `"# log(String event) : void"`; the word `static` underlines, `abstract` italicises |
| `relations[].type` | `extends`, `implements`, `association`, `aggregation`, `composition`, `dependency` |
| direction | `from` is the subclass, the implementer, the user, or the whole (for aggregation and composition the diamond sits on `from`) |
| `label`, `ends` | optional: a role name, and multiplicities `["1", "*"]` |
| pairs | two relations may join the same two types (a decorator implements `Coffee` and holds a `Coffee`; a two-way association) and draw as two arrows. Not allowed: a third, an exact repeat, or two `extends`/`implements` between one pair |
| `packages` | optional dashed frames: `{ "name": "com.shop.pay", "types": [ ... ] }` |
| `steps` | optional: `show` (the types visible from this step; carries forward), `focus` (types or `"From->To"` relations to light up; `"From->To:type"`, such as `"Milk->Coffee:aggregation"`, lights one of a pair), `caption` |

Layout: put a parent above its children so inheritance arrows point up and merge into one tree. Keep connected boxes in adjacent cells, and never leave a third box sitting between two connected boxes in the same row or column, because arrows do not route around boxes.

Two relations between one pair (Decorator, Composite, Chain of Responsibility). In one column or one row the two arrows run side by side; an `implements` or `extends` arrow keeps the centre, so it still joins its siblings' tree, and the second one takes the side with fewer siblings. Placed diagonally, the second arrow goes around the outside: up the far side of the lower box and into the upper box from the side, through the empty cell at the corner. That is the cleanest shape, so put each wrapper at an end of the row below its interface, with the cell above it empty, and the plain class in the middle:

```class-diagram
{
  "title": "Milk is a Coffee and has a Coffee",
  "types": [
    { "name": "Coffee", "kind": "interface", "at": [1, 0], "members": ["+ cost() : long"] },
    { "name": "Milk", "at": [0, 1], "members": ["- inner : Coffee", "+ cost() : long"] },
    { "name": "Espresso", "at": [1, 1], "members": ["+ cost() : long"] }
  ],
  "relations": [
    { "from": "Milk", "to": "Coffee", "type": "implements" },
    { "from": "Espresso", "to": "Coffee", "type": "implements" },
    { "from": "Milk", "to": "Coffee", "type": "aggregation", "label": "inner" }
  ]
}
```

A wrapper in the middle of a row of siblings works too, but its second arrow has to cross the inheritance tree's branch.

## code-compare

Two or three versions of the same code with numbered pins on the lines that matter. Two panes sit side by side when there is room and become tabs when there is not; three are always tabs.

```code-compare
{
  "title": "Edit the switch, or add a class",
  "panes": [
    { "label": "Switch on type", "tone": "bad", "code": ["switch (type) {", "    case \"CARD\": return 0.02;", "}"], "notes": [{ "line": 1, "text": "Every new type edits this method." }] },
    { "label": "One class per type", "tone": "good", "code": ["interface Payment {", "    double rate();", "}"], "notes": [{ "line": 2, "text": "Each type answers for itself." }] }
  ],
  "verdict": "Same behaviour; only the second is closed for modification."
}
```

| Field | Rules |
| --- | --- |
| `panes` | 2 or 3: `{ "label", "tone", "code", "notes"?, "output"? }` |
| `tone` | `bad`, `good`, or `neutral` |
| `code` | 30 lines per pane |
| `notes` | up to 4 per pane, `{ "line", "text" }`, 30 words each, one per line |
| `output` | printed lines, if the comparison is about behaviour |
| `verdict` | optional takeaway, 30 words |

## predict-output

The interview-trap card. With `options` the reader picks one and the card grades it; without options it is a think-then-reveal card. Without script the answer sits behind a plain disclosure.

```predict-output
{
  "code": ["Integer c = 128, d = 128;", "System.out.println(c == d);"],
  "options": ["true", "false", "Compile error"],
  "answer": 1,
  "output": ["false"],
  "why": "Only -128 to 127 are cached. 128 boxes into two objects, and == compares references."
}
```

| Field | Rules |
| --- | --- |
| `title` | optional |
| `code` | 20 lines |
| `question` | optional, defaults to "What does this print?" |
| `options`, `answer` | 2 to 5 distinct options and the 0-based index of the right one; leave both out for a reveal card |
| `output`, `error` | the real output lines, the exception, or both; at least one is required |
| `why` | 40 words: the reason, not a restatement of the output |

## sequence-view

Objects as lifelines; each step adds one to four messages. Calls are solid with a filled head, returns are dashed (`"return": true`), a message to yourself loops, and `"create": true` draws the new object's box where it is born.

```sequence-view
{
  "title": "milk.cost() asks the coffee it wraps",
  "participants": [{ "id": "client", "label": ":Client" }, { "id": "milk", "label": ":Milk" }, { "id": "coffee", "label": ":Espresso" }],
  "steps": [
    { "messages": [{ "from": "client", "to": "milk", "label": "cost()" }], "caption": "The outer wrapper gets the call." },
    { "messages": [{ "from": "milk", "to": "coffee", "label": "cost()" }], "caption": "It passes the call inward." },
    { "messages": [{ "from": "coffee", "to": "milk", "label": "2.00", "return": true }, { "from": "milk", "to": "client", "label": "2.50", "return": true }], "caption": "Each layer adds its own cost on the way out." }
  ]
}
```

| Field | Rules |
| --- | --- |
| `participants` | 2 to 5: `{ "id", "label" }`; label in UML instance style, `":Client"` or `"rex:Dog"`, 20 characters |
| `steps[].messages` | 1 to 4: `{ "from", "to", "label", "return"?, "create"? }`; label 28 characters |

## state-machine

States on a grid you choose, transitions labelled with the event. Each step lights the current state and the transition just taken. Opposite transitions bow apart, an arrow that would cross a state bows around it, and labels sit on the outside.

| Field | Rules |
| --- | --- |
| `states` | 2 to 8: `{ "id", "label", "at": [column, row] }`; columns and rows 0 to 3 |
| `initial` | optional state id; draws the UML start dot |
| `transitions` | 1 to 12: `{ "from", "to", "label", "labelAt"? }`; `from` equal to `to` draws a loop; `labelAt` (0.2 to 0.8) slides a label along its arrow if two labels meet |
| `steps` | `{ "state", "via"?, "caption" }`, where `via` is `"from->to"` and must end in `state` |

## hash-buckets

A HashMap or HashSet as its bucket array, one operation per step: the hash picks a bucket, equals is tried against what is there, and the operation is added, found, missing or replaced.

| Field | Rules |
| --- | --- |
| `buckets` | 2 to 16 |
| `steps[].op` | the operation, as code: `"set.contains(new Point(1, 2))"` |
| `steps[].hash` | optional: how the bucket was chosen, `"Objects.hash(1, 2) = 994 → bucket 2"` |
| `steps[].entries` | full snapshot of non-empty buckets: `{ "2": ["Point(1,2)"] }`; an entry may be `{ "label", "stranded": true }` when a mutated key sits in the wrong bucket |
| `steps[].probe` | `{ "bucket", "compare"?, "result" }`; `compare` lists entries equals was called on; `result` is `added`, `found`, `missing` or `replaced` |

New entries are detected and animated automatically. Bucket numbers must be real: compute them (`(h ^ (h >>> 16)) & (n - 1)` for HashMap) rather than inventing them.

## thread-timeline

Two or three threads side by side, one action per step, with the shared state in the last column. Rows arrive one at a time, so the interleaving that causes the bug is what the reader watches.

| Field | Rules |
| --- | --- |
| `threads` | 2 or 3 names |
| `shared` | optional label for the shared-state column, e.g. `"instance"` |
| `steps[].thread` | 0-based thread index |
| `steps[].action` | the code this thread runs now, 40 characters |
| `steps[].note` | optional result, `"true"`, `"overwrites #1"` |
| `steps[].shared` | the shared value after this action; carries forward when left out |
| `steps[].mark` | optional: `bad` (the bug happens here), `ok`, `wait` (blocked) |
