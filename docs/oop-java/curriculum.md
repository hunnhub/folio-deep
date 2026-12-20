# Object-Oriented Java, From the Heap Up: Curriculum

Draft 1 for review, 2026-10-10. This is the plan, not a course page: it lives outside `content/` and does not render. Every lesson brief below is what one authoring agent receives, so changes to the course land here first.

- **For:** anyone preparing for Java and OOP interviews, from "I know some Java syntax" to "I can run a machine-coding round".
- **Outcome:** explain every OOP concept with a picture and a snippet, predict the output of the trick questions, and design classes for a 45-minute LLD round.
- **Size:** 72 short lessons in 12 parts, about 17 hours. Most lessons take 10 to 15 minutes. Case studies take 20 to 25.
- **Two tracks:** the full path (four weeks at 40 minutes a day) or the 14-day interview sprint (the `Core` lessons, about 50 minutes a day).
- **Java:** Java 21 is the baseline, since that is what most interview codebases run. Where Java 25 (current LTS) changes an answer, the lesson says so in one line.
- **Lives at:** `content/courses/oop-java/`, status `private` until release. Static figures go in `public/learn/oop-java/`.

---

## Three pictures carry the whole guide

Most OOP interview mistakes come from drawing one of these three pictures wrong. Each one is taught once, early, and then reused in every lesson that needs it, always drawn the same way. Readers learn each notation once.

| Picture | The question it answers | First taught | Reused in |
| --- | --- | --- | --- |
| **Heap view** | What exists, and what points at it? | 02 | aliasing, pass-by-value, static, GC, immutability, copying, inner classes, enums, Strategy, Command, LRU cache |
| **Dispatch trace** | What may I call, and which code actually runs? | 15 | hiding, polymorphism, overloading, abstract classes, the diamond, composition over inheritance, Template Method, LSP |
| **Class diagram** | How are these types related? | 13 | interfaces, relationships, SOLID, every pattern, every case study |

## The shape

The order follows dependencies. You can't understand overriding without references, and you can't understand patterns without interfaces.

```mermaid
flowchart TD
    P0[0 Start here] --> P1[1 Objects and memory]
    P1 --> P2[2 Encapsulation]
    P1 --> P3[3 Inheritance]
    P3 --> P4[4 Polymorphism]
    P4 --> P5[5 Abstraction]
    P2 --> P6[6 What every class must get right]
    P5 --> P6
    P6 --> P7[7 Java's special class forms]
    P7 --> P8[8 Relationships and types]
    P8 --> P9[9 Design principles]
    P9 --> P10[10 Design patterns]
    P10 --> P11[11 LLD interviews]
    P11 --> P12[12 Interview sprint]
```

| Part | Lessons | Time | After it you can |
| --- | --- | --- | --- |
| 0 Start here | 00 | 5 min | read the three pictures |
| 1 Objects and memory | 01–09 | 1 h 45 | draw the stack and heap for any snippet and predict what it prints |
| 2 Encapsulation | 10–12 | 40 min | design a class that cannot be put into an invalid state |
| 3 Inheritance | 13–17 | 1 h | predict which constructor, field and method runs in a hierarchy |
| 4 Polymorphism | 18–21 | 55 min | answer "what can I call, and which code runs" for any call |
| 5 Abstraction | 22–24 | 40 min | choose between an abstract class and an interface, and defend it |
| 6 What every class must get right | 25–28 | 55 min | write equals, hashCode, compareTo, copies and exceptions that don't break callers |
| 7 Java's special class forms | 29–33 | 1 h | use records, enums, sealed types, nested classes and lambdas where they fit |
| 8 Relationships and types | 34–37 | 1 h | model relationships in UML and in code, and type them with generics |
| 9 Design principles | 38–43 | 1 h 15 | spot a design smell and name the principle that fixes it |
| 10 Design patterns | 44–60 | 3 h 25 | implement and compare 15 patterns in full, and recognize 7 more |
| 11 LLD interviews | 61–69 | 3 h 20 | run a machine-coding round from requirements to working Java |
| 12 Interview sprint | 70–71 | 1 h | answer the 60 most-asked questions and 30 trick snippets cold |

---

## Every lesson teaches the same way

Revised 2026-10-10 after Deepak read the first pilots: they were accurate but read like reference notes, not like something you learn from. Lessons now teach in the style of Hello Interview's guides: each idea is explained from the ground up in plain, friendly sentences, with Bad and Good code, multi-file examples in tabs, callouts, and the kit's visuals woven in where they explain something.

| # | Part | What it is |
| --- | --- | --- |
| 1 | **Intro** | the problem, a surprising output or a design that hurts, and why it matters |
| 2 | **The idea** | the one thing to remember, in a `[!IDEA]` callout |
| 3 | **Teaching sections** | two or more `##` sections with their own headings, each adding one step: explanation, Bad and Good code, runnable programs, visuals, tips |
| 4 | **Common mistakes** | 2 to 4 predict-the-output cards: the interview gotchas |
| 5 | **In the interview** | the question as interviewers ask it, a model answer of at most 100 words, the follow-ups |
| 6 | **Key takeaways** | 3 to 6 sentences to remember |
| 7 | **Test your knowledge** | 3 quick lesson checks |

Hard limits, enforced by the lesson gate before any lesson merges (the full contract, with the exact skeleton and the voice, is [authoring.md](authoring.md)):

- Prose is capped at 1,800 words per lesson (2,600 for case studies). Code and visual data don't count toward it.
- Banned: "in this lesson we will", "let's dive in", filler, exclamation marks, em-dashes. Analogies only when they map onto the mechanism.
- Every claim about how Java behaves is backed by a snippet that was compiled and run. Every printed output shown in a lesson is the real output.

## The visual kit

Every visual in the guide is built from these nine pieces, and anything else is a plain Markdown table. They are built (`lib/lesson-blocks/visual-kit/`): JSON in a fenced block, rendered to HTML and SVG on the server, with one small client script that only steps through it. Agents write the data and never invent a new kind of visual. The data format for each block is in [visual-kit.md](visual-kit.md), and every block is live at `/learn/oop-java/visual-kit` (private).

| Visual | Shows | Used in |
| --- | --- | --- |
| **Heap view** | Java code with the current line marked, stack frames, heap objects, a class area (statics, String pool), console output. Stepped. | ~25 lessons |
| **Dispatch trace** | one call resolved in two stages: the compile-time check against the declared type, then the run-time search from the object's class upward. Stepped. | ~12 lessons |
| **Class diagram** | UML classes, interfaces, enums and records with members and correct arrows, plus optional package boxes. Steps can reveal or highlight parts. The author sets grid positions, so layouts stay clean. | ~35 lessons |
| **Code compare** | 2 or 3 versions of the same code (before/after, approach A/B/C) with pinned notes and optional output. Side by side on desktop, tabs on mobile. | ~20 lessons |
| **Sequence view** | objects as lifelines, calls and returns appearing one step at a time | patterns, case studies |
| **Predict card** | a snippet and choices (or a typed answer), then the real output and a one-line reason. Extends the existing `lesson-check`. | every lesson |
| **Hash buckets** | a HashMap/HashSet as buckets: hashing, collisions, lookups that miss | 25, 65 |
| **State machine** | states and transitions, with the current state lit | 57, 63, 67 |
| **Thread timeline** | two threads side by side, interleaving step by step | 45, 69 |

What the three main pictures look like:

```
HEAP VIEW
┌ code ─────────────────────┐  ┌ stack ──────┐   ┌ heap ──────────────┐
│   Dog a = new Dog("Rex"); │  │ main        │   │ Dog                │
│   Dog b = a;              │  │  a  ●───────┼──▶│  name  "Max"  ◀    │
│ ▶ b.name = "Max";         │  │  b  ●───────┼──▶│  age   3           │
└───────────────────────────┘  └─────────────┘   └────────────────────┘
 step 3 of 4 · a and b point at one Dog, so the rename shows through both.


DISPATCH TRACE                     Animal a = new Dog();   a.speak();

 1 · COMPILE TIME  (declared type: Animal)    2 · RUN TIME  (object: Dog)
     Object                                       Object
     Animal   speak()   ✓ exists, allowed         Animal   speak()
     Dog                                          Dog      speak()   ◀ runs, search starts here


CLASS DIAGRAM ARROWS (taught in 00, deepened in 34)

 A ───▷ B    A extends B          solid line, hollow triangle
 A ┄┄┄▷ B    A implements B       dashed line, hollow triangle
 A ───> B    A has a field of B   association
 A ◇─── B    A aggregates B       shared part
 A ◆─── B    A is composed of B   owned part, dies with A
 A ┄┄┄> B    A uses B             dependency: a parameter or local


SEQUENCE VIEW                      new Milk(new Sugar(new Espresso())).cost()

 :Client        :Milk          :Sugar         :Espresso
    │── cost() ──▶│              │               │
    │             │── cost() ───▶│               │
    │             │              │── cost() ────▶│
    │             │              │◀──── 2.00 ────│
    │             │◀──── 2.25 ───│               │
    │◀─── 2.75 ───│              │               │
```

Motion rules (motion is only allowed when it explains something):

- Motion shows a change of state and nothing else: an object created, a reference re-pointed, a method called or returned, an object collected. Nothing loops, floats, pulses or bounces.
- One change per step. The changed element is highlighted for that step only.
- Transitions run 150 to 300 ms with ease-out. `prefers-reduced-motion` jumps straight to the end state.
- At most 8 steps per visual, at most 25 words of caption per step. If it needs more, it is two visuals.
- With no JavaScript, every step renders top to bottom and the page prints in full.
- Color carries meaning, with one legend for the whole guide: steel blue `#3a6b8a` = class or object, teal `#2f7a6e` = interface, gold `#9a8638` = what just changed, green `#2f7e63` = compiles, reachable or correct, rust `#9c3b27` = error, garbage or broken. Everything else is ink on paper. Colors come from CSS tokens, so visuals follow light and dark mode.

## The cast

Instead of every lesson inventing classes, the guide reuses a small cast. These are also the examples interviewers reach for.

| Classes | Carries | Parts |
| --- | --- | --- |
| `Dog`, `Animal`, `Cat` | references, inheritance, dispatch traps | 1, 3, 4 |
| `Account` | state, invariants, constructors, static, exceptions | 1, 2, 6 |
| `Point` | identity vs equality, equals/hashCode, records | 1, 6, 7 |
| `Shape` → `Circle`, `Rectangle`, `Square` | polymorphism, abstraction, sealed types, LSP | 4, 5, 7, 9 |
| `Order`, `Payment`, `Checkout` | relationships, SOLID, most patterns | 8, 9, 10 |

---

## The lessons

Each lesson lists its filename slug, interview weight, time and main visual. **Core** means it comes up in most Java or OOP interviews. **Common** means it comes up often, especially in LLD or senior rounds. **Depth** means it makes your other answers better but is rarely asked directly. "Callback" marks a deliberate link back to an earlier lesson.

### Part 0 · Start here

#### 00 · How to use this guide
`00-how-to-use-this-guide` · 5 min · all three pictures
- **Idea:** three pictures carry this guide. Learn to read them once here.
- **Show:** a 30-second tour of the heap view, the dispatch trace and the class diagram, each on a 3-line example. Then the arrow legend.
- **Also:** how to run any snippet with `java Main.java` (no build tool), the two tracks, how checks and progress work.

### Part 1 · Objects and memory

The stack-and-heap picture that every later lesson builds on.

#### 01 · Why objects exist
`01-why-objects` · **Core** · 14 min · code compare (three stages) + history table
- **Idea:** an object keeps data and the rules about that data together, so no outside code can put it into an invalid state.
- **Show:** the same bank account written three ways, in the order programming found them: procedural (a `long[] balances` plus static functions, where any line can set a balance to -500; pin that line), object-based (an `Account` whose `withdraw` refuses), and object-oriented (kinds of account answering one `withdraw` differently).
- **History (Deepak's request, 2026-10-10):** how programming got here, as one table: unstructured code and GOTO, structured and procedural programming, modules and abstract data types (object-based), object-oriented languages from Simula to Java, and Java today mixing objects with lambdas, records and sealed types. Each row says what the stage added and what still went wrong, which is what the next stage fixed. Not the opener: the lesson still opens with the problem.
- **Code:** `Account` with a private `balance`, plus `deposit` and a `withdraw` that throws on overdraft.
- **Trap:** using classes is not OOP. A class with public fields and static helpers is procedural code wearing a class.
- **Asked as:** "What is OOP and why use it?" Ends with the four pillars in one table, each mapped to the part of this guide that teaches it.

#### 02 · Classes and objects
`02-classes-and-objects` · **Core** · 10 min · heap view
- **Idea:** a class is code and an object is memory. `new` makes a fresh object on the heap and hands back a way to reach it.
- **Show:** step through `new Dog("Rex", 3)` twice. Two separate objects appear, each with its own fields. Fields start at defaults (0, false, null) and the constructor then fills them.
- **Code:** `Dog` with two fields, one constructor and one method, and a `main` that creates two dogs.
- **Trap:** fields get default values but local variables don't. Reading an unassigned local is a compile error.
- **Asked as:** "Difference between a class and an object?"

#### 03 · References: the arrow, not the box
`03-references` · **Core** · 12 min · heap view
- **Idea:** a variable of a class type holds a reference (an arrow) to an object, never the object itself. Assignment copies the arrow.
- **Show:** `Dog a = new Dog("Rex"); Dog b = a; b.name = "Max";` Both arrows land on one object, and the name changes for both. Then `b = null;` removes only b's arrow. Then `b.bark()` fails with NullPointerException, shown in the console.
- **Code:** an aliasing demo, a null check, and a helpful NPE message (Java 14+).
- **Trap:** `b = a` does not copy the dog. There is still one dog.
- **Asked as:** "What happens when you assign one object variable to another?" "What causes a NullPointerException?"

#### 04 · Identity and equality: `==` vs `equals`
`04-identity-and-equality` · **Core** · 12 min · heap view + predict cards
- **Idea:** `==` asks "same object?". `equals` asks "same meaning?", and only does that if the class defines it.
- **Show:** two `new Point(1, 2)`: `==` is false, and so is the default `equals`, which falls back to identity. Then the String pool region: two literals share one object, while `new String("hi")` makes a second one. Then the Integer cache: `127` gives the same object, `128` gives two.
- **Code:** the four comparisons and their printed results.
- **Trap:** `Integer x = 128, y = 128; x == y` is false. `"a" + "b" == "ab"` is true (a compile-time constant), but with a variable it's false.
- **Asked as:** "Difference between `==` and `equals()`?" "Why does `==` sometimes work for Strings?" Writing a correct `equals` comes in lesson 25.

#### 05 · Methods and `this`
`05-methods-and-this` · **Core** · 10 min · heap view
- **Idea:** an instance method is a function with a hidden first parameter, `this`, which points at the object the method was called on.
- **Show:** `rex.bark()` and `fido.bark()` run the same code, and the stack frame's `this` slot points at a different object each time.
- **Code:** shadowing with `this.name = name`, and returning `this` to chain calls.
- **Trap:** without `this.`, `name = name;` assigns the parameter to itself, so the field stays null.
- **Asked as:** "What is `this`? Where can't you use it?" (In static code. Forward link to 08.)

#### 06 · Java is always pass-by-value
`06-pass-by-value` · **Core** · 12 min · heap view
- **Idea:** every argument is copied into the method. For objects the copy is the arrow, so a method can change the object but can never make the caller's variable point somewhere else.
- **Show:** two frames. `rename(dog)` follows the copied arrow and changes the name, and the caller sees it. `replace(dog)` re-points its own copy at a new Dog, and the caller doesn't see it. Then the classic `swap(a, b)`, which swaps only the copies.
- **Code:** `rename`, `replace`, `swap`, plus an `int` increment for contrast.
- **Trap:** "Objects are passed by reference." No: references are passed by value. The swap that does nothing proves it.
- **Asked as:** "Is Java pass-by-value or pass-by-reference?"

#### 07 · Constructors and initialization order
`07-constructors` · **Core** · 14 min · heap view + console
- **Idea:** building an object is a fixed sequence: default values first, then field initializers and instance blocks in source order, then the constructor body.
- **Show:** step through `new Account("Asha")`, including `this(...)` chaining between two constructors. Each step fills one field and prints one line.
- **Code:** two overloaded constructors joined by `this(name, 0)`, an instance initializer block, and a field initializer that prints.
- **Trap:** declaring any constructor removes the free no-arg one, so `new Account()` stops compiling. Before Java 25, `this(...)` had to be the very first statement. Java 25 allows plain statements such as argument checks before it, but still no use of the object being built.
- **Asked as:** "Can a constructor be private, final or static? Can it return a value?" "What is constructor chaining?"

#### 08 · `static`: belongs to the class
`08-static` · **Core** · 12 min · heap view (class area)
- **Idea:** a static member exists once, on the class, and is shared by every instance. A static method has no `this`.
- **Show:** a class-area box `Account.class { count }` above the heap. Each `new Account` bumps the one shared counter, while each object keeps its own balance. Then `main` tries to read `balance` and gets a compile error, because there is no "which account?".
- **Code:** an instance counter, a static factory `Account.open(...)`, and a static block that prints once when the class loads.
- **Trap:** calling an instance method from `main` without an object. Also, static mutable state is shared by every thread and test, a first look at why Singleton is controversial.
- **Asked as:** "Why is `main` static?" (One line: Java 25 also allows an instance `void main()`.) "Can you override a static method?" (Forward link to 16.) "When do static blocks run?"

#### 09 · Object lifetime and garbage collection
`09-object-lifetime-and-gc` · **Common** · 12 min · heap view
- **Idea:** an object lives as long as some path from a GC root reaches it. The collector reclaims everything else.
- **Show:** GC roots marked (stack variables, static fields). Re-pointing and nulling references turns orphaned objects grey. A cycle of two objects pointing at each other is still garbage once nothing outside reaches it.
- **Code:** a leak through a `static List<byte[]>` that only grows, and try-with-resources for cleanup, which is explicit and not the GC's job.
- **Trap:** Java can leak (static collections, listeners never removed). `System.gc()` is a hint, not a command. `finalize()` was never a destructor and has been deprecated for removal since Java 18.
- **Asked as:** "Can Java have memory leaks?" "How does GC decide what to collect?"

### Part 2 · Encapsulation

#### 10 · Access modifiers
`10-access-modifiers` · **Core** · 12 min · visibility table + class diagram with packages
- **Idea:** four levels decide who can see a member: private (the class), package-private (the package), protected (the package plus subclasses), public (everyone).
- **Show:** the 4×4 table (same class, same package, subclass elsewhere, anywhere). Then a two-package class diagram whose steps light up which classes can reach a `protected` member, and which cannot.
- **Code:** one probing class per package, with the exact compiler errors as comments.
- **Trap:** protected includes the whole package. And a subclass in another package can reach a protected member only through its own type, not through a `Parent` reference.
- **Asked as:** "Default vs protected?" "Can a top-level class be private?"

#### 11 · Encapsulation means protecting invariants
`11-encapsulation-and-invariants` · **Core** · 12 min · code compare
- **Idea:** encapsulation is not getters and setters. It means making invalid states impossible to reach from outside.
- **Show:** `Account` with `getBalance/setBalance`, where any caller can set -500, next to `deposit/withdraw` enforcing the rule. Then a getter that returns the internal `List<Transaction>`, which a caller clears.
- **Code:** validation in the constructor (so invalid objects never exist), an unmodifiable view returned, and tell-don't-ask.
- **Trap:** a getter and a setter for every field is a struct with extra steps. Returning a mutable internal collection silently breaks encapsulation.
- **Asked as:** "What is encapsulation? Is a class with private fields and public getters/setters encapsulated?" "Encapsulation vs abstraction?"

#### 12 · Immutability
`12-immutability` · **Core** · 14 min · heap view
- **Idea:** an immutable object can't change after construction, so it is safe to share, cache, use as a map key and pass between threads.
- **Show:** a `final List` field: the arrow is locked but the list still grows. Then a constructor that stores the caller's list, which the caller then mutates from outside. Fix it with `List.copyOf` on the way in and no setter on the way out.
- **Code:** the five rules applied to `Money`: final class, private final fields, no setters, defensive copies in and out, no `this` escaping.
- **Trap:** `final` is not immutable. `Collections.unmodifiableList(list)` is a view, so changes to `list` still show through. `List.copyOf` is a real copy.
- **Asked as:** "How do you make a class immutable?" "Why is String immutable?" (The pool, security, a cached hash, thread safety.)

### Part 3 · Inheritance

#### 13 · Inheritance: is-a, with Object at the top
`13-inheritance` · **Core** · 12 min · class diagram + heap view
- **Idea:** a subclass object is a superclass object with more added. It gets every accessible member, and it can add behavior or replace it.
- **Show:** `Dog extends Animal`. A Dog on the heap has an Animal layer inside it, including Animal's private field: present, but unreachable from Dog's code. Above everything sits `Object` with its methods listed.
- **Code:** `Animal`, `Dog`, `Cat`; a `toString` override; `super.toString()`.
- **Trap:** private fields are inherited as storage, not as access. Constructors are not inherited at all.
- **Asked as:** "Why no multiple inheritance of classes?" (The diamond, and shared state.) "What methods does Object have?"

#### 14 · Constructors in a hierarchy
`14-constructors-in-a-hierarchy` · **Core** · 14 min · heap view + console
- **Idea:** every constructor calls a superclass constructor first, so objects are built from the top of the hierarchy down.
- **Show:** `new Dog()` filling the Object layer, then the Animal layer, then the Dog layer. The console prints the classic order: parent static, child static, parent instance block, parent constructor, child instance block, child constructor.
- **Code:** a class pair with six prints, and a parent without a no-arg constructor, which forces `super(name)`.
- **Trap:** a superclass constructor that calls an overridable method runs the subclass version before the subclass fields are set, so it prints null or 0. Java 25 lets the subclass check its arguments and assign its own fields before `super(...)`, which fixes exactly this.
- **Asked as:** "In what order do constructors and initializer blocks run?" "Can you call `super()` and `this()` in the same constructor?"

#### 15 · Overriding
`15-overriding` · **Core** · 12 min · dispatch trace (first full appearance)
- **Idea:** a subclass replaces an inherited method by declaring the same signature, and the object's class decides which version runs.
- **Show:** `Animal a = new Dog(); a.speak();` The compiler checks that Animal has `speak()`. At run time the search starts at Dog and stops there.
- **Code:** `@Override`, `super.speak()`, and a covariant return type.
- **Rules:** same name and parameters; return type the same or a subtype; access the same or wider; checked exceptions the same, narrower or none. Static, private and final methods can't be overridden.
- **Trap:** `public boolean equals(Dog other)` overloads instead of overriding. `@Override` turns that mistake into a compile error.
- **Asked as:** "Rules of method overriding?" "Can an overriding method throw a new checked exception?"

#### 16 · What doesn't override: hiding and private methods
`16-hiding-and-private-methods` · **Core** · 12 min · dispatch trace + predict cards
- **Idea:** only instance methods are chosen at run time. Fields and static methods are picked from the declared type at compile time.
- **Show:** one reference, three answers. `a.name` and the static `a.describe()` stop at compile time. `a.speak()` walks up from the object's class at run time.
- **Code:** a `Parent` and `Child` that each have a field `name`, a static `describe()` and an instance `speak()`. Also a parent private method that the child redeclares.
- **Trap:** `Parent p = new Child(); p.name` prints the parent's value. Static methods "work" through an instance but ignore the object.
- **Asked as:** "Can static methods be overridden?" "What is method hiding?" Four predict cards.

#### 17 · `final`, and final vs finally vs finalize
`17-final` · **Core** · 10 min · heap view
- **Idea:** `final` means "can't be changed again". On a variable that means assign once, on a method it means no override, and on a class it means no subclass.
- **Show:** a final reference: the arrow is locked, but the object behind it still mutates. A final array whose elements change.
- **Code:** a blank final assigned in each constructor branch; "effectively final" for lambdas; `String` and `Integer` as final classes.
- **Trap:** final does not mean immutable (callback to 12).
- **Asked as:** "final vs finally vs finalize?" "Why is String final?"

### Part 4 · Polymorphism

#### 18 · Polymorphism: one call, many behaviors
`18-polymorphism` · **Core** · 12 min · dispatch trace (in a loop)
- **Idea:** code written against a supertype works with every subtype, including subtypes written later.
- **Show:** a loop over `{circle, rectangle, square}` calling `area()`, landing in a different class on each pass. Then a new `Triangle` joins without the loop changing.
- **Code:** `Shape` with `Circle` and `Rectangle`, and a `totalArea(List<Shape>)` method.
- **Trap:** polymorphism applies to methods, not fields (callback to 16).
- **Asked as:** "What is polymorphism, and what are its types?" (Compile-time is overloading. Run-time is overriding.)

#### 19 · Static type vs dynamic type: how a call is resolved
`19-static-and-dynamic-type` · **Core** · 14 min · dispatch trace (both stages, full)
- **Idea:** every call answers two questions. The declared type decides what you may call, at compile time. The object's class decides which code runs, at run time.
- **Show:** both stages, including a call that fails stage 1 (`a.fetch()` on an Animal reference to a Dog is a compile error). Then a short look at how the JVM finds methods fast: each class has a method table, and the call compiles to `invokevirtual`.
- **Code:** the same object behind `Object`, `Animal` and `Dog` references, and what compiles with each.
- **Trap:** the object being a Dog does not let an Animal reference call Dog-only methods.
- **Asked as:** "Static vs dynamic binding? Which methods are bound at compile time?" (Static, private and constructors. Final methods are bound early in effect.)

#### 20 · Overloading
`20-overloading` · **Core** · 14 min · dispatch trace (overload mode) + predict cards
- **Idea:** overloads are different methods that share a name. The compiler picks one from the declared argument types, before the program runs.
- **Show:** resolution in three phases: exact match or widening, then boxing, then varargs. The first phase that finds a match wins, and within it the most specific method wins.
- **Code:** `print(Object)`, `print(String)`, `print(Integer)`; `m(long)` vs `m(Integer)` called with an int; `feed(Animal)` vs `feed(Dog)` called through an Animal reference.
- **Trap:** `print(null)` picks String over Object, but String vs Integer is ambiguous and fails to compile. With `Animal a = new Dog()`, `feed(a)` calls `feed(Animal)`, because overloads never look at the object.
- **Asked as:** "Overloading vs overriding?" (Comparison table.) "Can you overload by return type? Overload `main`?"

#### 21 · Casting, instanceof and pattern matching
`21-casting-and-pattern-matching` · **Common** · 12 min · heap view (reference as a lens)
- **Idea:** a cast changes the type of the reference you look through, never the object. A wrong downcast fails at run time.
- **Show:** one Dog viewed through `Object`, `Animal` and `Dog` references, each exposing different members. A cast to Cat throws ClassCastException.
- **Code:** `if (a instanceof Dog d) d.fetch();`, a `switch` with type patterns (Java 21), and the compile error when casting between unrelated classes.
- **Trap:** a long instanceof chain usually means a missing polymorphic method, or a missing sealed type (lesson 31).
- **Asked as:** "Upcasting vs downcasting?" "When does ClassCastException happen?"

### Part 5 · Abstraction

#### 22 · Abstract classes
`22-abstract-classes` · **Core** · 12 min · class diagram + dispatch trace
- **Idea:** an abstract class is a partial implementation. It fixes what all subclasses share and leaves named gaps they must fill.
- **Show:** `Shape` with a concrete `describe()` that calls an abstract `area()`. The trace goes from the base method down into the subclass.
- **Code:** an abstract class with a constructor and a field, one concrete subclass, and one abstract subclass that defers the work again.
- **Trap:** abstract classes have constructors, which run during subclass construction. An abstract class can have zero abstract methods. `abstract final` is a compile error.
- **Asked as:** "Can an abstract class have a constructor? Can you instantiate it? Can it be final?"

#### 23 · Interfaces
`23-interfaces` · **Core** · 12 min · class diagram
- **Idea:** an interface is a contract for a capability. A class can sign many of them, and callers depend on the contract instead of the class.
- **Show:** a `Payment` interface with `CardPayment`, `UpiPayment` and `WalletPayment`. `Checkout` depends only on the interface.
- **Code:** abstract methods (implicitly public), constants, and `default`, `static` and `private` interface methods; `List<String> items = new ArrayList<>()`.
- **Trap:** implementing an interface method without `public` fails to compile, because that's weaker access. Interface fields are always `public static final`.
- **Asked as:** "What can an interface contain since Java 8 and 9?" "Why program to an interface?"

#### 24 · Abstract class or interface, and the diamond
`24-abstract-class-vs-interface` · **Core** · 14 min · comparison table + class diagram (stepped)
- **Idea:** use an interface for a capability that many unrelated classes share. Use an abstract class for a family that shares state and code.
- **Show:** a comparison table (state, constructors, multiple inheritance, access, how it evolves) and three questions that decide it. Then the default-method diamond as a class diagram whose steps light up each resolution rule in turn: the class wins; otherwise the more specific interface wins; otherwise you must override and choose with `A.super.hello()`.
- **Code:** a diamond that fails to compile, then the fix.
- **Trap:** two interfaces with the same default method cause a compile error in the implementing class until it overrides.
- **Asked as:** "Abstract class vs interface?" "How does Java handle the diamond problem?"

### Part 6 · What every class must get right

#### 25 · equals and hashCode
`25-equals-and-hashcode` · **Core** · 15 min · hash buckets
- **Idea:** equal objects must have equal hash codes, because hash-based collections use the hash to decide where to look before they ever call equals.
- **Show:** a HashSet as buckets. Add `new Point(1,2)`, then look up another `new Point(1,2)` with only equals overridden: the hash points at the wrong bucket and the lookup returns false. Fix hashCode and watch it land. Then mutate a key after insertion: the entry is stranded in the wrong bucket.
- **Code:** a correct equals in five steps and `Objects.hash`; `getClass()` vs `instanceof` inside equals.
- **Trap:** overriding equals without hashCode. Mutable fields inside the hashCode of a map key.
- **Asked as:** "What is the equals/hashCode contract? What happens if you override only one?"

#### 26 · Ordering: Comparable and Comparator
`26-comparable-and-comparator` · **Core** · 12 min · code compare with output
- **Idea:** Comparable gives a class one natural order. Comparator lets callers sort it any other way without touching the class.
- **Show:** one list of employees re-sorted by three comparators (by name; by salary descending, then name; by department), with the resulting order shown next to each.
- **Code:** `implements Comparable<Employee>`; `Comparator.comparing(Employee::salary).reversed().thenComparing(Employee::name)`.
- **Trap:** `return a.age - b.age` overflows for large values, so use `Integer.compare`. A TreeSet treats `compareTo == 0` as a duplicate and silently drops the element.
- **Asked as:** "Comparable vs Comparator?"

#### 27 · Copying objects: shallow and deep
`27-shallow-and-deep-copy` · **Core** · 12 min · heap view (three tabs)
- **Idea:** a shallow copy duplicates the outer object but shares everything it points to. A deep copy duplicates the whole graph that the object owns.
- **Show:** three tabs over one `Order` holding a `List<Item>`. Assignment gives one object. A shallow copy gives two orders sharing one list. A deep copy gives two orders with two lists. Mutating an item shows which copies feel it.
- **Code:** a copy constructor, and why `clone()` with `Cloneable` is a broken design: clone is protected and shallow, it throws CloneNotSupportedException, and it fights final fields.
- **Trap:** a cloned object that shares a mutable list with the original.
- **Asked as:** "Shallow vs deep copy?" "How does clone() work, and why avoid it?"

#### 28 · Exceptions are objects too
`28-exceptions` · **Core** · 14 min · class diagram + heap view (stack unwinding)
- **Idea:** an exception is an object thrown up the call stack until some frame catches it. Its class decides whether the compiler forces you to handle it.
- **Show:** the Throwable tree (Error, Exception, RuntimeException) colored checked vs unchecked. Then three frames unwinding until a catch, with `finally` blocks running on the way.
- **Code:** a custom `InsufficientFundsException` (with the checked-vs-unchecked choice explained), try-with-resources, and chaining with a cause.
- **Trap:** a `return` inside `finally` swallows the exception. `finally` doesn't run after `System.exit`. Overriding methods can't add broader checked exceptions (callback to 15).
- **Asked as:** "Checked vs unchecked?" "Does finally always run?" "throw vs throws?"

### Part 7 · Java's special class forms

#### 29 · Records
`29-records` · **Common** · 12 min · code compare + class diagram
- **Idea:** a record is a class whose whole meaning is its data. Java writes the constructor, accessors, equals, hashCode and toString, and the fields are final.
- **Show:** a 45-line `Point` class next to `record Point(int x, int y) {}`, with the generated members listed in the diagram.
- **Code:** a compact constructor that validates, a static factory, and a record implementing an interface.
- **Trap:** accessors are `x()`, not `getX()`. A record holding a `List` is only shallowly immutable (callback to 12). Records can't extend classes.
- **Asked as:** "What are records? When would you not use one?" (JPA entities, mutable state.)

#### 30 · Enums are full classes
`30-enums` · **Common** · 12 min · heap view + class diagram
- **Idea:** each enum constant is a single object created when the class loads, so enums can have fields, constructors and per-constant behavior.
- **Show:** `enum Coin { PENNY(1), NICKEL(5), ... }` loading, with one object per constant in the class area. `==` is safe because there is only ever one of each.
- **Code:** fields and a constructor; constant-specific bodies (an `Operation` enum); `EnumMap`; an enum implementing an interface; an enum singleton.
- **Trap:** persisting `ordinal()` breaks when someone reorders the constants. Enum constructors can't be public.
- **Asked as:** "Can enums have constructors and methods? Can an enum extend a class?" "Why is an enum the safest singleton?"

#### 31 · Sealed types and exhaustive switch
`31-sealed-types` · **Depth** · 12 min · class diagram (closed boundary)
- **Idea:** a sealed type lists every allowed subtype, so the compiler can check that a switch handles all of them.
- **Show:** `sealed interface Shape permits Circle, Square, Rect` drawn with a closed boundary. Adding a fourth type turns every non-exhaustive switch into a compile error.
- **Code:** records, a sealed interface, a switch with record patterns (Java 21), and the final / sealed / non-sealed subclass options.
- **Trap:** a `default` branch hides new cases. Leaving it out is the whole point.
- **Asked as:** "What are sealed classes for?" "How do they change the Visitor pattern?" (Forward link to 60.)

#### 32 · Nested, inner, local and anonymous classes
`32-nested-and-inner-classes` · **Common** · 12 min · heap view (the hidden outer reference)
- **Idea:** a static nested class is just a class declared inside another. An inner class belongs to an instance of the outer class, and can keep that instance alive.
- **Show:** an inner object holding a hidden arrow back to its outer object, and a long-lived listener that keeps both alive.
- **Code:** all four kinds side by side (`Outer.Nested`, `outer.new Inner()`, a local class, an anonymous `Comparator`), with `Map.Entry` and `LinkedList.Node` as JDK examples.
- **Trap:** an inner object held by something long-lived keeps its outer object alive. Default to `static` nested.
- **Asked as:** "Static nested vs inner class?" "What is an anonymous class?"

#### 33 · Lambdas and functional interfaces
`33-lambdas-and-functional-interfaces` · **Common** · 12 min · code compare + heap view
- **Idea:** a lambda is a short way to create an object that implements an interface with one abstract method.
- **Show:** the same `Comparator` as an anonymous class, a lambda and a method reference. The heap view shows the lambda as an object holding its captured values.
- **Code:** `@FunctionalInterface`; Function, Predicate, Supplier, Consumer; a strategy as a lambda (forward link to 54).
- **Trap:** captured locals must be effectively final. Inside a lambda, `this` is the enclosing object. Inside an anonymous class, it's the anonymous object.
- **Asked as:** "What is a functional interface?" "Lambda vs anonymous class?"

### Part 8 · Relationships and types

#### 34 · Association, aggregation, composition, dependency
`34-association-aggregation-composition` · **Core** · 14 min · class diagram + heap view (lifetimes)
- **Idea:** "has-a" comes in four strengths, set by ownership and lifetime: uses (dependency), knows (association), shares (aggregation), owns (composition).
- **Show:** all four arrows on one diagram: an Order owns its OrderLines, refers to a Customer, and uses a PaymentGateway in one method. Then, in the heap view, drop the Order and watch its lines become garbage while the Customer survives.
- **Code:** a parameter (dependency), a field set from outside (association or aggregation), and a field created inside and never shared (composition).
- **Trap:** aggregation and composition look the same in Java syntax. The difference is who creates the part and whether anyone else holds it.
- **Asked as:** "Aggregation vs composition, with an example?" "How do you show them in UML?"

#### 35 · Composition over inheritance
`35-composition-over-inheritance` · **Core** · 14 min · dispatch trace + code compare
- **Idea:** inheritance ties you to how the parent is implemented, not just to what it promises. Wrapping and delegating ties you only to the interface.
- **Show:** `InstrumentedHashSet extends HashSet` counting adds. `addAll` of 3 items reports 6, because HashSet's `addAll` calls the overridden `add`. The trace shows the self-call bouncing back down. Then the forwarding version, which reports 3.
- **Code:** a forwarding wrapper implementing `Set<E>`, and when inheritance is right (a true is-a, and a class designed for extension).
- **Trap:** overriding a method that the parent also calls internally.
- **Asked as:** "Why favor composition over inheritance?" "When is inheritance the right choice?"

#### 36 · Generics: type parameters and invariance
`36-generics-and-invariance` · **Common** · 14 min · class diagram (subtype lattice) + predict cards
- **Idea:** generics let a class work with any type while the compiler still checks every use. And `List<Dog>` is not a `List<Animal>`.
- **Show:** `Dog → Animal` holds, but `List<Dog> → List<Animal>` is crossed out, with the counterexample of adding a Cat. Arrays are drawn as covariant, with the ArrayStoreException that this costs at run time.
- **Code:** a generic `Box<T>`, a generic method `<T extends Comparable<T>> T max(List<T>)`, and bounded types.
- **Trap:** `Object[] arr = new String[1]; arr[0] = 1;` compiles, then fails at run time. The List version doesn't compile at all.
- **Asked as:** "Why is `List<String>` not a `List<Object>`?" "What are bounded type parameters?"

#### 37 · Generics: wildcards, PECS and erasure
`37-wildcards-and-erasure` · **Depth** · 14 min · code compare + predict cards
- **Idea:** `? extends T` lets you read Ts out (a producer) and `? super T` lets you put Ts in (a consumer). At run time, generic types are erased.
- **Show:** `Collections.copy(List<? super T> dest, List<? extends T> src)` as the PECS picture: arrows out of src, into dest. Then an "after erasure" pane showing what the JVM actually sees.
- **Code:** `sum(List<? extends Number>)`, `addDogs(List<? super Dog>)`, and the consequences of erasure.
- **Trap:** no `new T()`, no `instanceof List<String>`, and `m(List<String>)` with `m(List<Integer>)` clash after erasure.
- **Asked as:** "What is type erasure?" "Explain PECS."

### Part 9 · Design principles

#### 38 · Coupling and cohesion
`38-coupling-and-cohesion` · **Common** · 12 min · class diagram (what has to change)
- **Idea:** good design keeps things that change together in one place (high cohesion) and keeps the connections between places few and thin (low coupling). Every principle after this lesson is a special case of it.
- **Show:** two designs of one checkout. For one requirement ("add a discount"), the classes that must change light up: five in one design, one in the other.
- **Code:** the Law of Demeter (`order.getCustomer().getAddress().getCity()` vs `order.shippingCity()`), and tell, don't ask.
- **Also:** DRY, KISS and YAGNI as a 3-row table, with one Java example each.
- **Asked as:** "What are coupling and cohesion?" "What is the Law of Demeter?"

#### 39 · Single Responsibility
`39-single-responsibility` · **Core** · 12 min · code compare + class diagram
- **Idea:** a class should have one reason to change, meaning one group of people whose requests change it.
- **Show:** an `Invoice` that calculates, formats and saves. Requests from finance, design and the DBA all land on the same file. Split it into `Invoice`, `InvoicePrinter` and `InvoiceRepository`.
- **Trap:** SRP is not "one method per class". Over-splitting creates coupling of its own.
- **Asked as:** "Explain SRP with an example."

#### 40 · Open/Closed
`40-open-closed` · **Core** · 12 min · code compare
- **Idea:** add new behavior by adding new code, not by editing code that already works.
- **Show:** a `switch (paymentType)` that must be edited for every new type, next to a `Payment` interface where adding crypto means one new class. A "files touched" count runs for each approach.
- **Trap:** OCP doesn't mean nothing is ever edited. It means the part that changes often sits behind an abstraction.
- **Asked as:** "Explain OCP. How does polymorphism help?"

#### 41 · Liskov Substitution
`41-liskov-substitution` · **Core** · 14 min · predict cards + dispatch trace
- **Idea:** a subtype must keep every promise its supertype makes, so code written for the parent works unchanged with the child.
- **Show:** a test written for Rectangle (set width 5 and height 4, expect area 20) passes for Rectangle and fails for Square. Then the contract rules: preconditions can't get stricter, postconditions can't get weaker, and invariants must still hold.
- **Code:** Rectangle and Square, and the fix (separate types, or immutable shapes). Also `List.of(...).add(x)` throwing UnsupportedOperationException, as an LSP debate inside the JDK itself.
- **Trap:** "is-a" in English is not enough. Behavior decides.
- **Asked as:** "Explain LSP. Is a Square a Rectangle?"

#### 42 · Interface Segregation
`42-interface-segregation` · **Core** · 10 min · class diagram (before and after)
- **Idea:** clients shouldn't be forced to depend on methods they don't use, so split fat interfaces by who calls them.
- **Show:** `Machine { print(); scan(); fax(); }`, with a `BasicPrinter` that throws on scan and fax. Split into `Printer`, `Scanner` and `Fax`.
- **Trap:** empty or throwing implementations are the smell to look for.
- **Asked as:** "Explain ISP with an example."

#### 43 · Dependency Inversion and Dependency Injection
`43-dependency-inversion` · **Core** · 14 min · class diagram (the arrow flips)
- **Idea:** high-level policy shouldn't depend on low-level details. Both should depend on an abstraction, and the details get handed in from outside.
- **Show:** `OrderService → MySqlOrderRepository`, an arrow pointing down at a detail. Introduce an `OrderRepository` interface and watch the detail's arrow flip to point up at the abstraction. Then construction moves into `main` (manual DI), with one note on what Spring automates.
- **Code:** constructor injection, and a fake repository in a unit test.
- **Trap:** DIP (a principle), DI (a technique) and IoC (the general idea) are three different answers.
- **Asked as:** "DIP vs DI vs IoC?" "Why constructor injection over field injection?"

### Part 10 · Design patterns

#### 44 · How to think in patterns
`44-thinking-in-patterns` · **Common** · 10 min · pattern table
- **Idea:** a pattern is a named, proven answer to a recurring design problem. Learn the problem first and the class diagram second.
- **Show:** a table of the 23 GoF patterns grouped by family, with the 15 this guide teaches in full in bold. Each is labeled with the problem it solves, e.g. "too many constructor parameters → Builder".
- **Also:** the three ways interviewers ask about patterns: recognize it in code, implement it, justify it against the alternative.
- **Asked as:** "Which design patterns have you used, and why?"

#### 45 · Singleton
`45-singleton` · **Core** · 15 min · thread timeline + code compare
- **Idea:** exactly one instance and one global access point. The hard parts are thread safety and keeping it from becoming a hidden global.
- **Show:** two threads racing through a lazy `getInstance()` and creating two objects. Then the fixes: synchronized, double-checked locking with `volatile`, the holder idiom, and enum.
- **Code:** all five versions as tabs, each labeled thread-safe or not and lazy or not.
- **Trap:** double-checked locking without `volatile` is broken. Reflection, serialization and cloning can all break a class-based singleton, and an enum resists all three. Singletons also make testing hard, so prefer one instance managed through DI.
- **Asked as:** "Implement a thread-safe singleton." "How can a singleton be broken?"

#### 46 · Factory Method and static factories
`46-factory-method` · **Core** · 12 min · class diagram + code compare
- **Idea:** move the decision about which class to instantiate out of the code that uses the object.
- **Show:** `new` scattered across callers, then a `NotificationFactory.create(type)` (a simple factory), then subclasses overriding `createNotifier()` (the factory method pattern).
- **Code:** static factories in the JDK (`List.of`, `Integer.valueOf`, `Path.of`) and why they beat constructors: they have names, can cache and can return subtypes.
- **Trap:** a simple factory with a growing switch breaks OCP (callback to 40). Factory Method trades that switch for subclasses.
- **Asked as:** "Factory vs Factory Method vs Abstract Factory?" (Starts here, finishes in 47.)

#### 47 · Abstract Factory
`47-abstract-factory` · **Common** · 12 min · class diagram (two parallel families)
- **Idea:** create families of related objects that must match, without naming their concrete classes.
- **Show:** a `UiFactory` producing a Button and a Checkbox, with DarkFactory and LightFactory as two parallel columns. The client sees only interfaces, so swapping the factory swaps the whole family.
- **Trap:** adding a new product kind (a Slider) changes every factory. Adding a new family is cheap.
- **Asked as:** "Abstract Factory vs Factory Method?" (Completes the comparison table.)

#### 48 · Builder
`48-builder` · **Core** · 12 min · code compare + heap view
- **Idea:** build a complex immutable object step by step with named setters, then validate once in `build()`.
- **Show:** telescoping constructors (`new Pizza(12, true, false, true, null)`) next to `Pizza.builder().size(12).cheese().build()`. The heap view shows a mutable builder producing an immutable Pizza.
- **Code:** a static nested Builder, required fields in the builder's constructor, validation in `build()`, and one note on Lombok `@Builder` and records.
- **Trap:** a builder that hands out the same mutable object it keeps editing.
- **Asked as:** "Builder vs constructors? Builder vs Factory?"

#### 49 · Adapter
`49-adapter` · **Common** · 10 min · sequence view
- **Idea:** make an existing class fit an interface it wasn't written for, by wrapping it and translating the calls.
- **Show:** a `PaymentProcessor.pay(amount)` call arriving at `StripeAdapter` and being translated into `stripe.charge(cents, currency)`.
- **Code:** an object adapter built with composition, plus `Arrays.asList` and `InputStreamReader` as JDK adapters.
- **Asked as:** "What is Adapter? Class adapter vs object adapter?"

#### 50 · Decorator
`50-decorator` · **Core** · 12 min · sequence view (nested wrappers)
- **Idea:** add responsibilities to an object at run time by wrapping it in objects that share its interface.
- **Show:** `new Milk(new Sugar(new Espresso()))`. `cost()` travels in through each layer and the price builds up on the way out. Contrast it with the subclass explosion (`EspressoWithMilkAndSugar`, ...).
- **Code:** the coffee example, and `new BufferedReader(new InputStreamReader(new FileInputStream(f)))` labeled decorator, adapter, source.
- **Asked as:** "Decorator vs inheritance?" "Where is Decorator in the JDK?"

#### 51 · Proxy
`51-proxy` · **Common** · 12 min · sequence view
- **Idea:** stand in for another object behind the same interface to control access to it: lazily, remotely, securely, or with logging.
- **Show:** a caller talking to `ImageProxy`, which creates the real `HighResImage` only on the first `display()`.
- **Code:** a virtual proxy, and a JDK dynamic proxy (`java.lang.reflect.Proxy`) that logs every call.
- **Trap:** Spring's `@Transactional` works through a proxy, so a method calling another `@Transactional` method on `this` skips the proxy.
- **Asked as:** "Proxy vs Decorator?" (Same shape, different intent.)

#### 52 · Facade, and the four wrappers compared
`52-facade-and-the-wrappers` · **Common** · 10 min · class diagram + comparison table
- **Idea:** give a messy subsystem one simple front door.
- **Show:** `HomeTheaterFacade.watchMovie()` calling five subsystem objects. Then the comparison table interviewers want: Adapter changes the interface, Decorator adds behavior, Proxy controls access, Facade simplifies many classes.
- **Asked as:** "Adapter vs Decorator vs Proxy vs Facade?"

#### 53 · Composite
`53-composite` · **Common** · 12 min · class diagram + sequence view (recursive calls)
- **Idea:** treat one object and a group of objects through the same interface, so trees can be processed recursively.
- **Show:** a file system where `Directory.size()` recurses into its children, with the call tree expanding step by step.
- **Code:** a `FileSystemNode` interface, `File`, and a `Directory` holding a `List<FileSystemNode>`.
- **Asked as:** "Explain Composite with a real example."

#### 54 · Strategy
`54-strategy` · **Core** · 12 min · heap view (re-pointing the strategy) + class diagram
- **Idea:** put each interchangeable algorithm behind one interface and choose one at run time.
- **Show:** a `Checkout` whose `pricing` field re-points from `RegularPricing` to `FestivalPricing` while the program runs. Same call, different result.
- **Code:** the interface and its classes, then the same strategies as lambdas; `Comparator` as the JDK's most-used strategy.
- **Trap:** Strategy vs State: the client picks a strategy, while a state picks the next state itself (finished in 57).
- **Asked as:** "Explain Strategy. How is it different from State?"

#### 55 · Observer
`55-observer` · **Core** · 12 min · sequence view (fan-out)
- **Idea:** when one object changes, it notifies a list of subscribers without knowing what they are.
- **Show:** `StockTicker.setPrice()` fanning out to three subscribers, then one unsubscribing. Then a forgotten subscriber keeping a closed screen alive (a leak, callback to 09).
- **Code:** a generic listener interface, push vs pull of the data, and why `java.util.Observer` was deprecated in Java 9.
- **Asked as:** "Explain Observer. Observer vs pub-sub?"

#### 56 · Command
`56-command` · **Common** · 12 min · heap view (undo stack)
- **Idea:** turn a request into an object, so it can be queued, logged and undone.
- **Show:** a text editor pushing each `TypeCommand` onto an undo stack. Undo pops it and reverses it, and the redo stack fills.
- **Code:** `Command { execute(); undo(); }`, and `Runnable` as the JDK's command.
- **Asked as:** "How would you implement undo/redo?"

#### 57 · State
`57-state` · **Core** · 14 min · state machine + class diagram
- **Idea:** when behavior depends on a mode, give each mode its own class and let the object switch between them.
- **Show:** a vending machine (Idle → HasMoney → Dispensing) with the current state lit. The same `pressButton()` does something different in each state.
- **Code:** a switch-based version that grows with every state times every action, next to the state classes.
- **Trap:** who owns the transitions: the states (the State pattern) or the context.
- **Asked as:** "State vs Strategy?" (Completes the table from 54.)

#### 58 · Template Method
`58-template-method` · **Common** · 10 min · dispatch trace
- **Idea:** a base class fixes the steps of an algorithm and lets subclasses fill in some of them.
- **Show:** a final `DataExporter.export()` calling `fetch()`, the abstract `format()`, and `save()`. The trace goes down into the subclass for each hook.
- **Code:** CSV and JSON exporters; `AbstractList` from the JDK and `HttpServlet.service()` from the servlet API.
- **Trap:** Template Method uses inheritance and Strategy uses composition. Which to prefer, and why.
- **Asked as:** "Template Method vs Strategy?"

#### 59 · Chain of Responsibility
`59-chain-of-responsibility` · **Common** · 12 min · sequence view (hand-off)
- **Idea:** pass a request along a chain of handlers until one deals with it, so the sender doesn't need to know which one will.
- **Show:** expense approval going Manager (≤ 1,000) → Director (≤ 10,000) → CFO, with requests of different sizes stopping at different links.
- **Code:** an abstract `Handler` with a `next`; servlet filters and logging levels as real chains.
- **Asked as:** "Where have you seen Chain of Responsibility?" (It often comes up inside the Logger LLD.)

#### 60 · The other patterns, briefly
`60-other-patterns` · **Depth** · 15 min · one short section per pattern
- **Idea:** know the intent and one real use of each remaining pattern. Implement them only if asked.
- **Show:** for each pattern, a 10-line Java sketch and one JDK or real-world sighting: Iterator (for-each and the fail-fast ConcurrentModificationException), Prototype (callback to 27), Flyweight (the `Integer.valueOf` cache, callback to 04), Bridge, Mediator, Memento, and Visitor (plus how sealed types with pattern matching replace it, callback to 31).
- **Trap:** removing from a list inside a for-each throws ConcurrentModificationException (predict card).
- **Asked as:** "Name some behavioral patterns."

### Part 11 · Low-level design interviews

Each case study adds one new design pressure, and every one uses the same layout. The class diagram builds up step by step, a sequence or state view covers the key flow, the full solution is one runnable program with a tab per main type (≤ 250 lines in all), and it ends with "what the interviewer asks next" and how the design absorbs it.

#### 61 · The LLD interview, step by step
`61-the-lld-interview` · **Core** · 15 min · timeline table + class diagram (stepped)
- **Idea:** machine-coding rounds reward a process the interviewer can see: clarify, model, design, code the core, then extend.
- **Show:** the 45 minutes as a table (5 clarify, 10 model and class diagram, 20 code, 10 extend and test). Then a requirement turned into classes by pulling out its nouns and verbs, built up step by step in a class diagram.
- **Also:** what interviewers grade (naming, separation, extensibility, correctness, awareness of concurrency) and the usual mistakes (coding before modeling, god classes, no interfaces, ignoring concurrency).

#### 62 · Parking Lot
`62-lld-parking-lot` · **Core** · 25 min · new pressure: modeling entities and pricing rules (Strategy, Factory)
- **Model:** ParkingLot, Level, Spot (by size), vehicle types, Ticket, FeeStrategy, and spot allocation.
- **Asked next:** several entry gates (concurrent allocation), EV charging spots, hourly vs flat pricing.

#### 63 · Vending Machine
`63-lld-vending-machine` · **Core** · 25 min · new pressure: behavior that depends on mode (State)
- **Model:** states Idle, HasMoney, Dispensing and OutOfStock; inventory; coins and change.
- **Asked next:** refunds, card payment, admin restock.

#### 64 · Tic-Tac-Toe
`64-lld-tic-tac-toe` · **Core** · 20 min · new pressure: a game loop with extensible rules
- **Model:** an N×N Board, Player (human or bot, via Strategy), Move, and O(1) win checks per move using row, column and diagonal counters.
- **Asked next:** more than two players, undo (Command, callback to 56).

#### 65 · LRU Cache
`65-lld-lru-cache` · **Core** · 20 min · new pressure: keeping two data structures consistent, plus generics
- **Model:** `LRUCache<K, V>` built from a HashMap plus a doubly linked list, with O(1) get and put, and the invariant that the map and the list always agree.
- **Show:** heap view of map entries pointing into the list as nodes move to the front, plus hash buckets.
- **Asked next:** thread safety (a lock vs ConcurrentHashMap trade-offs), and the `LinkedHashMap(accessOrder = true)` shortcut and why interviewers forbid it.

#### 66 · Logger
`66-lld-logger` · **Common** · 20 min · new pressure: configurable handling and outputs (Chain of Responsibility, Strategy for sinks, a critique of Singleton)
- **Model:** Level, Logger, a handler chain by level, and appenders (console, file).
- **Asked next:** async logging, custom formats.

#### 67 · Elevator System
`67-lld-elevator` · **Common** · 25 min · new pressure: scheduling policy and state over time (State and Strategy)
- **Model:** an Elevator (idle, moving up, moving down, doors open), requests (internal and external), and a controller with a pluggable dispatch strategy (nearest car, SCAN).
- **Show:** state machine, plus a timeline of requests being served.
- **Asked next:** several elevators, a peak-hour strategy.

#### 68 · Splitwise
`68-lld-splitwise` · **Common** · 25 min · new pressure: money and domain correctness (Strategy for split types, validation)
- **Model:** User, Group, Expense, Split (equal, exact, percent), BalanceSheet. Amounts are held in integer cents.
- **Trap:** using `double` for money.
- **Asked next:** simplifying debts (greedy), several currencies.

#### 69 · BookMyShow
`69-lld-bookmyshow` · **Common** · 25 min · new pressure: concurrency on shared state (seat locking)
- **Model:** Movie, Theatre, Screen, Show, Seat, Booking, Payment, and a seat hold with a timeout.
- **Show:** thread timeline of two users booking the same seat, first without a lock, then with one.
- **Asked next:** rolling back on payment failure, notifications (Observer).

### Part 12 · Interview sprint

#### 70 · OOP and Java rapid fire
`70-rapid-fire` · **Core** · 30 min · recall cards
- 60 of the most-asked questions grouped by part. Each answer is two sentences at most and links to the lesson that explains it. Self-graded with the existing recall reveal.

#### 71 · Predict the output: the gauntlet
`71-predict-the-output` · **Core** · 30 min · predict cards
- 30 trick snippets from across the guide (initialization order, hiding, overloading with null, the Integer cache, the String pool, pass-by-value, return in finally, ConcurrentModificationException, equals without hashCode, TreeSet "duplicates"). Each shows the real output and a one-line reason.

---

## Tracks

**Full path:** lessons 00 to 71 in order, about 17 hours, or four weeks at 40 minutes a day.

**14-day interview sprint:** the `Core` lessons plus the pattern map (44), about 50 minutes a day. Tic-Tac-Toe (64) is the optional extra if day 13 goes fast.

| Day | Lessons | Day | Lessons |
| --- | --- | --- | --- |
| 1 | 01–04 objects, references, `==` | 8 | 34, 35, 39, 40 relationships, SRP, OCP |
| 2 | 05–08 this, pass-by-value, constructors, static | 9 | 41–43 LSP, ISP, DIP |
| 3 | 10–12 access, invariants, immutability | 10 | 44–46, 48 patterns, Singleton, Factory, Builder |
| 4 | 13–17 the whole inheritance part | 11 | 50, 54, 55, 57 Decorator, Strategy, Observer, State |
| 5 | 18–20 polymorphism, dispatch, overloading | 12 | 61–62 LLD method, Parking Lot |
| 6 | 22–24 abstract classes, interfaces, the diamond | 13 | 63, 65 Vending Machine, LRU Cache |
| 7 | 25–28 equals/hashCode, ordering, copying, exceptions | 14 | 70–71 rapid fire and the gauntlet |

## Deliberately out of scope

Each of these is its own guide, and here it is touched only where OOP design needs it: Java concurrency in depth (it appears in Singleton, immutability and BookMyShow), JVM internals beyond the heap picture, reflection and annotations, serialization (only as a way to break a Singleton), the module system, and the Streams API beyond lambdas as objects.

## How it gets built

1. **Lock this curriculum.** Deepak reviews it, and changes land here before anything is written.
2. **Build the visual kit once.** Done (2026-10-10). The nine visuals, their strict validators (a bad block fails the build, nothing is silently dropped), the authoring reference [visual-kit.md](visual-kit.md), the showcase page, and the lesson gate `scripts/check-oop-lessons.mjs`.
3. **Write pilot lessons to set the bar.** Done (2026-10-10): 01 Why objects exist, 03 References (heap view), 19 Static vs dynamic type (dispatch trace), 40 Open/Closed (Bad and Good code, tabs, class diagram). The pilots were rewritten the same day in the friendlier teaching style above. With them came the authoring contract, [authoring.md](authoring.md), which holds the voice, the lesson shape, the code features, the Java rules, the brief each lesson agent receives and the reviewer's checklist, and the guide's curriculum page (`checklist.json`, generated from this file by `scripts/oop-checklist.mjs`), which marks every lesson that is not written yet.
4. **Fan out, one agent per lesson.** Each agent gets the brief in [authoring.md](authoring.md#brief-for-a-lesson-agent), its lesson brief from this file, the four pilots and the cast. Slugs are fixed here, so agents can link forward to lessons that don't exist yet. No lesson merges until it passes these gates:
   - every Java program, predict card, heap view and code compare compiles and runs, and its printed output matches the lesson. The lesson gate does this (`scripts/oop-java-runner.mjs`) with `--release 21` on any JDK 21 or newer; this machine has JDK 22 in `~/.jdks`. Snippets flagged `java25` are skipped with a warning until JDK 25 is installed;
   - every visual fence validates with zero dropped items, and code lines fit their box without scrolling;
   - the lesson shape, lesson checks, links, word budget and banned-phrase lint;
   - a reviewer agent checks the lesson against its brief and verifies the interview answer;
   - screenshots at 375 px and 1280 px, in light and dark.
5. **Course chrome:** `tracker.json` generated from this map, a `checklist.json` interview checklist (one tickable line per Asked as), a practice set per part in the existing exercise runner, then flip `status` to public.

## Decisions to confirm

1. **Title and slug:** "Object-Oriented Java, From the Heap Up", `oop-java`.
2. **Java baseline:** 21, with one-line Java 25 notes where an answer changed (constructor prologues, instance `main`).
3. **Case studies:** the eight above. Possible swaps: ATM, Library Management, Snake and Ladder, Rate Limiter, Chess.
4. **Size:** 72 lessons in one guide. If that's too big for a first release, the natural cut is Parts 0–9 plus the sprint (about 10 hours) as "OOP in Java", with patterns and LLD shipping second as their own guide.
