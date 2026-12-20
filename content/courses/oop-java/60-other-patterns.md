---
title: "The other patterns, briefly"
description: "Iterator, Prototype, Flyweight, Bridge, Mediator, Memento and Visitor: the problem each one solves, a short sketch in Java, and where it shows up in the JDK and real code."
section: "Design Patterns"
order: 60
---

An interviewer asks: "Name some behavioral patterns, and tell me where you've seen one." The last six lessons built six of them. The map in [lesson 44](/learn/oop-java/44-thinking-in-patterns) lists seven more patterns that interviewers still ask about, and they come up in two ways: as a name to put on code you're shown, or as a problem to match to a name.

You have used some of them already. Every for-each loop runs an Iterator, and `Integer.valueOf(127)` hands you a Flyweight. Each section below takes one pattern: the problem it solves, a sketch of 30 lines or fewer, and where it shows up in real code.

> [!IDEA]
> For each of these seven patterns, know the problem it solves and one place it appears, because that is how interviewers ask about them. Build one only when asked to.

## Iterator: walk any collection the same way

A `HashSet` has no index, and `get(i)` on a `LinkedList` walks the chain from the start on every call, so a loop that counts indexes can't serve every collection. Iterator gives each collection one small way to be walked: `hasNext()` asks whether anything is left, and `next()` hands over the next element. The collection builds its own iterator, because only it knows how it stores things.

This `Kennel` keeps its dogs in an array, and a for-each walks it like any list:

```java title="Kennel.java"
import java.util.Iterator;
import java.util.NoSuchElementException;

public class Kennel implements Iterable<String> {
    private final String[] dogs = {"Rex", "Bo", "Max"};

    public Iterator<String> iterator() {
        return new Iterator<>() {
            private int position = 0;

            public boolean hasNext() {
                return position < dogs.length;
            }

            public String next() {
                if (!hasNext()) throw new NoSuchElementException();
                return dogs[position++];
            }
        };
    }

    public static void main(String[] args) {
        for (String dog : new Kennel()) {
            System.out.println(dog);
        }
    }
}
```

```text title="Output"
Rex
Bo
Max
```

A for-each loop works on anything that implements `Iterable`, an interface whose one method, `iterator()`, hands out a fresh `Iterator`. The compiler turns the loop in `main` into the equivalent of this:

```java
Iterator<String> it = new Kennel().iterator();
while (it.hasNext()) {
    String dog = it.next();
    System.out.println(dog);
}
```

The loop never learns there's an array inside, so swapping it for a linked list changes only `iterator()`.

**In real code:** every collection in `java.util`. Their iterators are also fail-fast: an `ArrayList` counts every add and remove, its iterator notes that count when it starts, and `next()` throws `ConcurrentModificationException` if the count has moved. That is a safety check, not a promise, as the first two cards below show. To remove while walking, use the iterator's own `remove()`, or `list.removeIf(...)`.

## Prototype: let an object copy itself

A drawing app has a Duplicate button. The selected shape might be a `Circle` or a `Square`, but the button's code holds only a `Shape`, so it can't write `new Circle(...)`: it doesn't know which class to build. The fix, from [lesson 27](/learn/oop-java/27-shallow-and-deep-copy): give the base type a `copy()` method that every subclass overrides, so each object, which knows its own class, builds its own copy. The object being copied is called the prototype. The loop below knows only `Shape`:

```java title="Duplicate.java"
import java.util.List;

public class Duplicate {
    public static void main(String[] args) {
        for (Shape original : List.of(new Circle(5, 0), new Square(3, 0))) {
            Shape copy = original.copy();
            copy.x += 40;
            System.out.println("original " + original + ", copy " + copy);
        }
    }
}

abstract class Shape {
    int x;
    abstract Shape copy();
}

class Circle extends Shape {
    final int radius;
    Circle(int radius, int x) { this.radius = radius; this.x = x; }
    Circle copy() { return new Circle(radius, x); }
    public String toString() { return "Circle(r=" + radius + ", x=" + x + ")"; }
}

class Square extends Shape {
    final int side;
    Square(int side, int x) { this.side = side; this.x = x; }
    Square copy() { return new Square(side, x); }
    public String toString() { return "Square(side=" + side + ", x=" + x + ")"; }
}
```

```text title="Output"
original Circle(r=5, x=0), copy Circle(r=5, x=40)
original Square(side=3, x=0), copy Square(side=3, x=40)
```

The loop calls `copy()` on a `Shape`, and each object's own override runs, returning a `Circle` or a `Square`. Each copy is a new object, so moving it leaves the original at `x=0`.

**In real code:** `Object.clone()` is Java's built-in Prototype, and arrays and `ArrayList` support it. Lesson 27 showed why a `copy()` method of your own is the safer version.

## Flyweight: share what many objects have in common

A map shows 100,000 trees. Each has its own position, but every oak has the same name, bark texture and 3D model, and the texture alone can take megabytes. Flyweight splits an object's data in two. The **intrinsic** part, the same for many objects, goes into one shared object. The **extrinsic** part, different for each, stays in the small object that uses it. A factory method hands out the shared objects and builds each one only once:

```java title="Forest.java"
import java.util.HashMap;
import java.util.Map;

public class Forest {
    public static void main(String[] args) {
        Tree a = new Tree(1, 2, TreeKind.of("Oak"));
        Tree b = new Tree(7, 3, TreeKind.of("Oak"));
        Tree c = new Tree(4, 9, TreeKind.of("Pine"));
        System.out.println(a.kind() == b.kind());
        System.out.println(TreeKind.count() + " kinds shared by 3 trees");
    }
}

record Tree(int x, int y, TreeKind kind) {}

final class TreeKind {
    private static final Map<String, TreeKind> CACHE = new HashMap<>();

    private final String name; // and the texture, the 3D model...

    private TreeKind(String name) { this.name = name; }

    static TreeKind of(String name) {
        return CACHE.computeIfAbsent(name, TreeKind::new);
    }

    static int count() { return CACHE.size(); }
}
```

```text title="Output"
true
2 kinds shared by 3 trees
```

Step through the first four lines of `main` and watch which objects the arrows reach:

```heap-view
{
  "title": "Three trees, two shared kinds",
  "code": [
    "Tree a = new Tree(1, 2, TreeKind.of(\"Oak\"));",
    "Tree b = new Tree(7, 3, TreeKind.of(\"Oak\"));",
    "Tree c = new Tree(4, 9, TreeKind.of(\"Pine\"));",
    "System.out.println(a.kind() == b.kind());"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "Nothing is cached yet, so of builds the one Oak kind and stores it. The tree itself keeps only its spot and an arrow.",
      "stack": [{ "frame": "main", "vars": { "a": "@t1" } }],
      "statics": [{ "class": "TreeKind", "fields": { "CACHE": "@cache" } }],
      "heap": [
        { "id": "cache", "class": "HashMap", "fields": { "Oak": "@oak" } },
        { "id": "oak", "class": "TreeKind", "fields": { "name": "\"Oak\"" } },
        { "id": "t1", "class": "Tree", "fields": { "x": 1, "y": 2, "kind": "@oak" } }
      ]
    },
    {
      "line": 2,
      "caption": "The second oak asks for Oak and gets the cached kind back. Two trees, one TreeKind.",
      "stack": [{ "frame": "main", "vars": { "a": "@t1", "b": "@t2" } }],
      "statics": [{ "class": "TreeKind", "fields": { "CACHE": "@cache" } }],
      "heap": [
        { "id": "cache", "class": "HashMap", "fields": { "Oak": "@oak" } },
        { "id": "oak", "class": "TreeKind", "fields": { "name": "\"Oak\"" } },
        { "id": "t1", "class": "Tree", "fields": { "x": 1, "y": 2, "kind": "@oak" } },
        { "id": "t2", "class": "Tree", "fields": { "x": 7, "y": 3, "kind": "@oak" } }
      ]
    },
    {
      "line": 3,
      "caption": "Pine is new, so one more kind is built. Kinds grow with the number of species, never with the number of trees.",
      "stack": [{ "frame": "main", "vars": { "a": "@t1", "b": "@t2", "c": "@t3" } }],
      "statics": [{ "class": "TreeKind", "fields": { "CACHE": "@cache" } }],
      "heap": [
        { "id": "cache", "class": "HashMap", "fields": { "Oak": "@oak", "Pine": "@pine" } },
        { "id": "oak", "class": "TreeKind", "fields": { "name": "\"Oak\"" } },
        { "id": "t1", "class": "Tree", "fields": { "x": 1, "y": 2, "kind": "@oak" } },
        { "id": "t2", "class": "Tree", "fields": { "x": 7, "y": 3, "kind": "@oak" } },
        { "id": "pine", "class": "TreeKind", "fields": { "name": "\"Pine\"" } },
        { "id": "t3", "class": "Tree", "fields": { "x": 4, "y": 9, "kind": "@pine" } }
      ]
    },
    {
      "line": 4,
      "caption": "a.kind() and b.kind() lead to one object, so == prints true.",
      "stack": [{ "frame": "main", "vars": { "a": "@t1", "b": "@t2", "c": "@t3" } }],
      "statics": [{ "class": "TreeKind", "fields": { "CACHE": "@cache" } }],
      "heap": [
        { "id": "cache", "class": "HashMap", "fields": { "Oak": "@oak", "Pine": "@pine" } },
        { "id": "oak", "class": "TreeKind", "fields": { "name": "\"Oak\"" } },
        { "id": "t1", "class": "Tree", "fields": { "x": 1, "y": 2, "kind": "@oak" } },
        { "id": "t2", "class": "Tree", "fields": { "x": 7, "y": 3, "kind": "@oak" } },
        { "id": "pine", "class": "TreeKind", "fields": { "name": "\"Pine\"" } },
        { "id": "t3", "class": "Tree", "fields": { "x": 4, "y": 9, "kind": "@pine" } }
      ],
      "out": ["true"]
    }
  ]
}
```

The shared object must be immutable, or one oak changing its texture would change every oak on the map.

**In real code:** `Integer.valueOf`, which keeps one object for each value from -128 to 127 and hands it to everyone who boxes that number ([lesson 04](/learn/oop-java/04-identity-and-equality)). That's why `==` on two small Integers seems to work.

## Bridge: two hierarchies instead of a class per combination

A drawing library has shapes and two ways to draw them: as SVG for a browser and as text for a terminal. Subclass for every pair and you get `SvgCircle`, `AsciiCircle`, `SvgSquare` and `AsciiSquare`, and each new shape or renderer multiplies the count. The two choices vary independently, so Bridge gives each one its own hierarchy and joins them with a field. Step through the design:

```class-diagram
{
  "title": "Bridge: what to draw and how to draw it, joined by one field",
  "types": [
    { "name": "Shape", "kind": "abstract", "at": [0, 0], "members": ["# renderer : Renderer", "~ abstract draw() : void"] },
    { "name": "Renderer", "kind": "interface", "at": [3, 0], "members": ["+ render(String shape) : void"] },
    { "name": "Circle", "at": [0, 1], "members": ["~ draw() : void"] },
    { "name": "Square", "at": [1, 1], "members": ["~ draw() : void"] },
    { "name": "SvgRenderer", "at": [2, 1], "members": ["+ render(String shape) : void"] },
    { "name": "AsciiRenderer", "at": [3, 1], "members": ["+ render(String shape) : void"] }
  ],
  "relations": [
    { "from": "Circle", "to": "Shape", "type": "extends" },
    { "from": "Square", "to": "Shape", "type": "extends" },
    { "from": "SvgRenderer", "to": "Renderer", "type": "implements" },
    { "from": "AsciiRenderer", "to": "Renderer", "type": "implements" },
    { "from": "Shape", "to": "Renderer", "type": "association", "label": "renderer" }
  ],
  "steps": [
    {
      "show": ["Shape", "Circle", "Square"],
      "caption": "One side says what to draw. Circle and Square extend Shape and hold no drawing code at all."
    },
    {
      "show": ["Shape", "Circle", "Square", "Renderer", "SvgRenderer", "AsciiRenderer"],
      "focus": ["Renderer", "SvgRenderer", "AsciiRenderer"],
      "caption": "The other side says how to draw. The renderers share an interface of their own and know nothing about shapes."
    },
    {
      "focus": ["Shape->Renderer"],
      "caption": "The bridge is this one field. A shape draws through whichever renderer it holds, so any shape pairs with any renderer."
    }
  ]
}
```

The same design in code:

```java title="Drawing.java"
public class Drawing {
    public static void main(String[] args) {
        Renderer svg = new SvgRenderer(), ascii = new AsciiRenderer();
        new Circle(svg).draw();
        new Circle(ascii).draw();
        new Square(ascii).draw();
    }
}

interface Renderer { void render(String shape); }
class SvgRenderer implements Renderer {
    public void render(String shape) { System.out.println("<" + shape + "/>"); }
}
class AsciiRenderer implements Renderer {
    public void render(String shape) { System.out.println("[" + shape + "]"); }
}

abstract class Shape {
    protected final Renderer renderer;
    Shape(Renderer renderer) { this.renderer = renderer; }
    abstract void draw();
}
class Circle extends Shape {
    Circle(Renderer renderer) { super(renderer); }
    void draw() { renderer.render("circle"); }
}
class Square extends Shape {
    Square(Renderer renderer) { super(renderer); }
    void draw() { renderer.render("square"); }
}
```

```text title="Output"
<circle/>
[circle]
[square]
```

Two shapes and two renderers take four classes, and a `Triangle` would be one more, where subclassing would add one per renderer. The `renderer` field looks like a strategy, and the difference is intent: Bridge splits one hierarchy into two at design time, so both sides can grow.

**In real code:** `java.util.logging`. A `Handler` decides where log records go (`ConsoleHandler`, `FileHandler`) and holds a `Formatter` that decides how they look (`SimpleFormatter`, `XMLFormatter`), so any handler works with any formatter.

## Mediator: route the talk through one coordinator

A signup form enables its Submit button only when the email is filled in and the terms box is ticked. If the checkbox checks the email box and the email box checks the checkbox, every widget knows the others, and each new rule edits several classes. Mediator gives them one object to report to. Each widget says "I changed", and the mediator, which knows them all, applies the rule. Here the form is the mediator:

```java title="SignupForm.java"
public class SignupForm {
    final TextBox email = new TextBox(this);
    final CheckBox terms = new CheckBox(this);

    void changed() {
        boolean ready = terms.checked && !email.text.isEmpty();
        System.out.println("Submit enabled: " + ready);
    }

    public static void main(String[] args) {
        SignupForm form = new SignupForm();
        form.email.type("asha@example.com");
        form.terms.toggle();
        form.email.type("");
    }
}

class TextBox {
    private final SignupForm form;
    String text = "";
    TextBox(SignupForm form) { this.form = form; }
    void type(String s) { text = s; form.changed(); }
}

class CheckBox {
    private final SignupForm form;
    boolean checked;
    CheckBox(SignupForm form) { this.form = form; }
    void toggle() { checked = !checked; form.changed(); }
}
```

```text title="Output"
Submit enabled: false
Submit enabled: true
Submit enabled: false
```

`TextBox` and `CheckBox` never mention each other, and the rule lives in one method, `SignupForm.changed()`. The cost: a mediator can grow into a class that knows everything, so keep it to coordinating.

**In real code:** Swing's `ButtonGroup`. Radio buttons don't know each other: selecting one tells the group, and the group turns the rest off.

## Memento: save state without exposing it

Undo needs a copy of an editor's state to go back to. If the undo history reads the editor's private fields to make that copy, encapsulation is gone, and every new field breaks the history. With Memento, the editor packs its own state into an object, the **memento**, that only the editor can read. The code that keeps the history, called the **caretaker**, stores mementos and hands them back without looking inside. Here `Snapshot` is the memento and `main` is the caretaker:

```java title="Notes.java"
public class Notes {
    public static void main(String[] args) {
        Editor editor = new Editor();
        editor.type("Hello");
        Editor.Snapshot saved = editor.save();
        editor.type(" world");
        System.out.println(editor);
        editor.restore(saved);
        System.out.println(editor);
    }
}

class Editor {
    private String text = "";
    private int cursor;

    void type(String s) { text += s; cursor = text.length(); }
    Snapshot save() { return new Snapshot(text, cursor); }
    void restore(Snapshot s) { text = s.text; cursor = s.cursor; }
    public String toString() { return text + " (cursor at " + cursor + ")"; }

    static final class Snapshot {
        private final String text;
        private final int cursor;

        private Snapshot(String text, int cursor) {
            this.text = text;
            this.cursor = cursor;
        }
    }
}
```

```text title="Output"
Hello world (cursor at 11)
Hello (cursor at 5)
```

`Snapshot` is nested in `Editor`, and a nested class's private fields are open to the class around it ([lesson 32](/learn/oop-java/32-nested-and-inner-classes)). So `Editor` reads them, while `Notes` can hold a `Snapshot` but can't open it: `saved.text` in `main` would not compile. These fields are a `String` and an `int`, which can't change. A memento of mutable state, such as a list, has to copy it, or later edits would change the saved state too.

**In real code:** undo in text editors, and save slots in games. The commands in [lesson 56](/learn/oop-java/56-command) can keep a memento, so that undo puts back exactly what was there.

## Visitor: add operations without editing the classes

A drawing file has a fixed set of shapes, but the jobs to do with them keep coming: area, describe, export to SVG, export to JSON. Adding each as a method edits every shape class, and fills them with code that isn't about shapes. Visitor moves each operation into a class of its own, with one `visit` method per shape type. Each shape gets one method, `accept`, which calls the `visit` method for its own type. Here `Describe` is one operation, written as a visitor:

```java title="Shapes.java"
public class Shapes {
    public static void main(String[] args) {
        Describe describe = new Describe();
        for (Shape shape : new Shape[] {new Circle(1), new Square(2)}) {
            System.out.println(shape.accept(describe));
        }
    }
}

interface ShapeVisitor<R> {
    R visitCircle(Circle c);
    R visitSquare(Square s);
}

interface Shape {
    <R> R accept(ShapeVisitor<R> v);
}

record Circle(int radius) implements Shape {
    public <R> R accept(ShapeVisitor<R> v) { return v.visitCircle(this); }
}

record Square(int side) implements Shape {
    public <R> R accept(ShapeVisitor<R> v) { return v.visitSquare(this); }
}

class Describe implements ShapeVisitor<String> {
    public String visitCircle(Circle c) { return "circle, radius " + c.radius(); }
    public String visitSquare(Square s) { return "square, side " + s.side(); }
}
```

```text title="Output"
circle, radius 1
square, side 2
```

Why not write two overloads, `visit(Circle)` and `visit(Square)`, and call `describe.visit(shape)`? Java picks an overload at compile time from the declared type ([lesson 20](/learn/oop-java/20-overloading)), and `shape` is declared `Shape`, so it can't choose between them. `accept` solves that. Step through the two hops:

```sequence-view
{
  "title": "shape.accept(describe): two hops pick the code",
  "participants": [
    { "id": "client", "label": ":Client" },
    { "id": "circle", "label": ":Circle" },
    { "id": "square", "label": ":Square" },
    { "id": "visitor", "label": "describe:Describe" }
  ],
  "steps": [
    {
      "messages": [{ "from": "client", "to": "circle", "label": "accept(describe)" }],
      "caption": "The loop holds a Shape. Java checks the object's class at run time, so Circle's accept runs. That is the first dispatch."
    },
    {
      "messages": [{ "from": "circle", "to": "visitor", "label": "visitCircle(this)" }],
      "caption": "Inside Circle, this is known to be a Circle, so accept can name visitCircle. The visitor's class picks its version: the second dispatch."
    },
    {
      "messages": [
        { "from": "visitor", "to": "circle", "label": "\"circle, radius 1\"", "return": true },
        { "from": "circle", "to": "client", "label": "\"circle, radius 1\"", "return": true }
      ],
      "caption": "The answer travels back out through accept, and the loop prints it."
    },
    {
      "messages": [
        { "from": "client", "to": "square", "label": "accept(describe)" },
        { "from": "square", "to": "visitor", "label": "visitSquare(this)" }
      ],
      "caption": "The same line in the loop reaches a Square. Its accept names visitSquare, so the other method of Describe runs."
    },
    {
      "messages": [
        { "from": "visitor", "to": "square", "label": "\"square, side 2\"", "return": true },
        { "from": "square", "to": "client", "label": "\"square, side 2\"", "return": true }
      ],
      "caption": "Neither shape holds any describing code. The whole operation lives in Describe."
    }
  ]
}
```

Two calls chose the code, one by the shape's class and one by the visitor's, so this is called **double dispatch**. A new operation is one new visitor class, and no shape is edited. A new shape adds a method to `ShapeVisitor`, and the compiler then lists every visitor that must handle it.

**In real code:** the JDK's compiler API. Every `Element` in `javax.lang.model`, the compiler's view of a class, method or field, has an `accept` method that takes an `ElementVisitor`. On Java 21, a sealed interface with a pattern-matching switch does the same job without any `accept` methods ([lesson 31](/learn/oop-java/31-sealed-types)):

```java
static String describe(Shape shape) {
    return switch (shape) {
        case Circle c -> "circle, radius " + c.radius();
        case Square s -> "square, side " + s.side();
    };
}
```

With `Shape` sealed, the compiler checks that the switch covers every shape, the check Visitor existed to give.

## Common mistakes

Try each before you reveal the answer.

```predict-output
{
  "title": "Removing inside a for-each",
  "code": [
    "List<String> dogs = new ArrayList<>(List.of(\"Rex\", \"Bo\", \"Max\"));",
    "for (String dog : dogs) {",
    "    if (dog.equals(\"Rex\")) dogs.remove(dog);",
    "}",
    "System.out.println(dogs);"
  ],
  "options": ["[Bo, Max]", "ConcurrentModificationException", "Compile error"],
  "answer": 1,
  "error": "java.util.ConcurrentModificationException",
  "why": "dogs.remove changed the list's count behind the loop's hidden iterator. The next call to next() saw the count had moved and threw. Use it.remove() or dogs.removeIf(...) instead."
}
```

```predict-output
{
  "title": "Removing the second-to-last element",
  "code": [
    "List<String> dogs = new ArrayList<>(List.of(\"Rex\", \"Bo\", \"Max\"));",
    "for (String dog : dogs) {",
    "    System.out.println(dog);",
    "    if (dog.equals(\"Bo\")) dogs.remove(dog);",
    "}",
    "System.out.println(dogs);"
  ],
  "options": [
    "Rex, Bo, Max, then [Rex, Max]",
    "Rex, Bo, then ConcurrentModificationException",
    "Rex, Bo, then [Rex, Max]"
  ],
  "answer": 2,
  "output": ["Rex", "Bo", "[Rex, Max]"],
  "why": "After the remove the list has 2 elements and the iterator is at position 2, so hasNext() says false. next() never runs its check, and Max is skipped without a word."
}
```

```predict-output
{
  "title": "Overloads can't see the object",
  "code": [
    "static String visit(Shape s) { return \"some shape\"; }",
    "static String visit(Circle c) { return \"circle\"; }",
    "",
    "public static void main(String[] args) {",
    "    Shape shape = new Circle(1);",
    "    System.out.println(visit(shape));",
    "}"
  ],
  "options": ["circle", "some shape", "Compile error"],
  "answer": 1,
  "output": ["some shape"],
  "why": "The overload is chosen at compile time from the declared type, Shape, before any object exists. Only overriding looks at the object, which is why Visitor bounces through accept."
}
```

## In the interview

### "Name some behavioral patterns."

Behavioral patterns decide how objects share work and talk to each other. Strategy puts interchangeable algorithms behind one interface, like the `Comparator` you pass to `sort`. Observer tells subscribers about a change, the way UI listeners hear clicks. Command turns a request into an object that can be queued or undone; `Runnable` is one. Iterator walks a collection without showing how it's stored, which is every for-each loop. The rest are State, Template Method, Chain of Responsibility, Mediator, Memento and Visitor. Then I'd pick the one I've used most and explain the problem it solved.

**Next they ask:** "How is Mediator different from Observer?" An observed subject broadcasts to subscribers it knows nothing about, and each subscriber decides what to do. A mediator knows every participant and holds the rule itself, like the form that decides when Submit is enabled.

### "Why does Visitor need an accept method?"

Because Java chooses an overload at compile time from the declared type, so with a `Shape` variable, `visitor.visit(shape)` can't pick `visit(Circle)`. Instead the shape's `accept` runs first, chosen at run time by the object's class, and calls `visitor.visitCircle(this)`, where `this` is known to be a `Circle`. Which `visitCircle` runs is then chosen by the visitor's class. Two run-time choices, so it's called double dispatch.

**Next they ask:** "What does Visitor make expensive?" A new shape type, which edits every visitor. Use it when the types are fixed and the operations keep coming.

## Key takeaways

- Iterator gives every collection one way to be walked, and for-each runs on any `Iterable`. Changing an `ArrayList` during a for-each usually throws `ConcurrentModificationException`, and can silently skip an element instead.
- Prototype lets an object copy itself through an overridden `copy()`, so code that knows only the base type can still duplicate it.
- Flyweight shares the immutable data that many objects have in common, as `Integer.valueOf` does for -128 to 127.
- Bridge splits two things that vary independently into two hierarchies joined by one field, so a new shape or renderer is one class, not one per combination.
- Mediator routes the talk between objects through one coordinator, and Memento saves an object's state in an object that only its owner can read.
- Visitor adds operations to a fixed set of classes through double dispatch; on Java 21 a sealed switch does the same with less code.

## Test your knowledge

```lesson-check
{
  "id": "oop-60-markers",
  "label": "Quick check",
  "question": "A map app shows 50,000 markers. Each has its own position, and all of them share a handful of large icon images. Which pattern keeps the memory down?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Memento", "feedback": "No. Memento saves and restores one object's state. It doesn't share anything between objects." },
    { "id": "b", "text": "Prototype", "feedback": "No. Prototype makes copies, and 50,000 copies would each carry their own icon data." },
    { "id": "c", "text": "Flyweight", "feedback": "Correct. Each icon is one shared, immutable object, and each marker keeps only its position and an arrow to it." }
  ]
}
```

```lesson-check
{
  "id": "oop-60-remove-while-walking",
  "label": "Quick check",
  "question": "You need to remove every cancelled order from an ArrayList while walking it. Which way is safe?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Call list.remove(order) inside a for-each loop", "feedback": "No. The list changes behind the loop's hidden iterator, so next() throws ConcurrentModificationException, or an element is silently skipped." },
    { "id": "b", "text": "Call it.remove() on an explicit Iterator, or use list.removeIf(...)", "feedback": "Correct. The iterator's own remove keeps its count in step with the list, and removeIf does the whole walk inside the list." },
    { "id": "c", "text": "Catch ConcurrentModificationException and carry on", "feedback": "No. Once the list changed under it, the iterator can skip elements, and the check is not guaranteed to fire at all." }
  ]
}
```

```lesson-check
{
  "id": "oop-60-why-accept",
  "label": "Quick check",
  "question": "In Visitor, why does each shape need an accept method?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Java picks overloads from the declared type, so the shape must call back with this, whose type is its own class", "feedback": "Correct. accept is chosen by the object's class at run time, and inside it this has the shape's exact type." },
    { "id": "b", "text": "accept stores the visitor in a field of the shape", "feedback": "No. accept only passes the shape to the visitor and returns the answer. The shape keeps nothing." },
    { "id": "c", "text": "Without accept, the visitor couldn't read the shape's fields", "feedback": "No. A record's accessors are public. The problem is choosing which visit method to call, not access." }
  ]
}
```
