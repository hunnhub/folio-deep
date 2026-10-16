---
title: "Sealed types and exhaustive switch"
description: "A sealed type lists every subtype it allows, so the compiler can check that a switch handles them all. permits, final, sealed and non-sealed, record patterns, and why default hides new cases."
section: "Java's Special Class Forms"
order: 31
---

You have a `Shape` interface with three kinds of shape, and an `area` method built on the type-matching `switch` from [lesson 21](/learn/oop-java/21-casting-and-pattern-matching). The compiler made you add a `default` branch, so you made it throw, since it should never run. Months later a teammate adds `Triangle`. Everything compiles, every test for circles and squares still passes, and the first triangle crashes the program.

Nothing was wrong with the switch on the day you wrote it. The trouble is that the compiler had no way to know which shapes exist, so it couldn't tell you one was now missing. Java 17 added a way to give it the complete list, and once it has the list, it checks every switch for you.

> [!IDEA]
> A sealed type lists every subtype it allows, so the compiler knows them all and can check that a switch handles each one.

## An open interface can't promise a complete switch

Here is that program after the teammate's change. Each shape is a record ([lesson 29](/learn/oop-java/29-records)): `record Circle(double radius)` is a small final class that holds one value, with an accessor `radius()` and a readable `toString()` written for you. Watch the last shape in the array:

```java title="Area.java"
public class Area {
    static double area(Shape shape) {
        return switch (shape) {
            case Circle c -> Math.PI * c.radius() * c.radius();
            case Square s -> s.side() * s.side();
            case Rect r -> r.width() * r.height();
            default -> throw new IllegalArgumentException("no area for " + shape);
        };
    }

    public static void main(String[] args) {
        Shape[] shapes = { new Circle(1), new Square(2), new Triangle(3, 4) };
        for (Shape shape : shapes) {
            System.out.println(area(shape));
        }
    }
}

interface Shape {}
record Circle(double radius) implements Shape {}
record Square(double side) implements Shape {}
record Rect(double width, double height) implements Shape {}
record Triangle(double base, double height) implements Shape {}
```

```text title="Output"
3.141592653589793
4.0
Exception in thread "main" java.lang.IllegalArgumentException: no area for Triangle[base=3.0, height=4.0]
	at Area.area(Area.java:7)
```

The circle and the square print their areas. The triangle falls into `default`, and the program dies while it runs, which in real life means in front of a customer.

Why did the compiler insist on that `default` in the first place? Because `Shape` is an ordinary interface, and anyone can implement it: another class in your project, or code in a library written next year. A switch must have an answer for every possible value, and with an open interface the compiler can't list the possible values, so it makes you write a catch-all. That `default` is a guess about the future, and here the guess was "this never happens".

## `sealed` closes the list

The fix is to tell the compiler the full list. Put `sealed` in front of the interface, and name every type allowed to implement it after `permits`:

```java
sealed interface Shape permits Circle, Square, Rect {}
```

`sealed` means the set of direct subtypes is closed: `Circle`, `Square` and `Rect` may implement `Shape`, and nothing else may. It works on classes too, where `sealed abstract class Shape permits ...` limits who may extend the class. If this reminds you of an enum ([lesson 30](/learn/oop-java/30-enums)), it should: an enum is a closed list of constants, and a sealed type is a closed list of classes, each holding its own kind of data.

Step through the picture and watch which types end up inside the boundary, and which outside it:

```class-diagram
{
  "title": "The permits list is a closed boundary",
  "types": [
    { "name": "Shape", "kind": "interface", "at": [1, 0] },
    { "name": "Area", "at": [3, 0], "members": ["+ static area(Shape s) : double"] },
    { "name": "Circle", "kind": "record", "at": [0, 1], "members": ["+ radius() : double"] },
    { "name": "Square", "kind": "record", "at": [1, 1], "members": ["+ side() : double"] },
    { "name": "Rect", "kind": "record", "at": [2, 1], "members": ["+ width() : double", "+ height() : double"] },
    { "name": "Triangle", "kind": "record", "at": [3, 1], "members": ["+ base() : double", "+ height() : double"] }
  ],
  "relations": [
    { "from": "Circle", "to": "Shape", "type": "implements" },
    { "from": "Square", "to": "Shape", "type": "implements" },
    { "from": "Rect", "to": "Shape", "type": "implements" },
    { "from": "Area", "to": "Shape", "type": "dependency", "label": "uses" }
  ],
  "packages": [{ "name": "sealed: permits only these", "types": ["Shape", "Circle", "Square", "Rect"] }],
  "steps": [
    {
      "show": ["Shape"],
      "caption": "Shape is sealed. The dashed boundary is its permits list: only the types named there may implement Shape."
    },
    {
      "show": ["Shape", "Circle", "Square", "Rect"],
      "focus": ["Circle", "Square", "Rect"],
      "caption": "Circle, Square and Rect are named in the list, so they sit inside the boundary and implement Shape as usual."
    },
    {
      "show": ["Shape", "Circle", "Square", "Rect", "Triangle"],
      "focus": ["Triangle"],
      "caption": "Triangle is not in the list. Writing implements Shape on it is a compile error, so it stays outside, unconnected."
    },
    {
      "show": ["Shape", "Circle", "Square", "Rect", "Triangle", "Area"],
      "focus": ["Area", "Area->Shape"],
      "caption": "Using Shape is open to every class. Area can switch over a Shape knowing it is one of exactly three types."
    }
  ]
}
```

The boundary limits who may implement `Shape`, not who may use it. And the rule is enforced on the declaration of the type that tries to get in, as soon as it is compiled:

```java title="Sealed.java"
public class Sealed {
    public static void main(String[] args) {
        Shape shape = new Circle(1);
        System.out.println(shape);
    }
}

sealed interface Shape permits Circle, Square, Rect {}
record Circle(double radius) implements Shape {}
record Square(double side) implements Shape {}
record Rect(double width, double height) implements Shape {}
record Triangle(double base, double height) implements Shape {}
```

```text title="Output"
Sealed.java:12: error: class is not allowed to extend sealed class: Shape (as it is not listed in its 'permits' clause)
record Triangle(double base, double height) implements Shape {}
^
1 error
error: compilation failed
```

`main` never touches a triangle, yet the program doesn't build: a type outside the list can't even be declared. The message says "sealed class" although `Shape` is an interface, because javac uses that word for both.

> [!NOTE]
> The permitted types must sit in the same package as the sealed type (or the same module, if you use modules), so the whole hierarchy lives and changes in one place. When they are all in the same file, you may leave out `permits`, and the compiler takes the list from the file.

## The compiler checks the switch against the list

Now the `default` can go. Seal `Shape`, add `Triangle` to its list the way the teammate would, and delete the `default`. Leave the switch otherwise as it was, with no case for triangles:

```java title="Area.java"
public class Area {
    static double area(Shape shape) {
        return switch (shape) {
            case Circle c -> Math.PI * c.radius() * c.radius();
            case Square s -> s.side() * s.side();
            case Rect r -> r.width() * r.height();
        };
    }

    public static void main(String[] args) {
        Shape[] shapes = { new Circle(1), new Square(2), new Triangle(3, 4) };
        for (Shape shape : shapes) {
            System.out.println(area(shape));
        }
    }
}

sealed interface Shape permits Circle, Square, Rect, Triangle {}
record Circle(double radius) implements Shape {}
record Square(double side) implements Shape {}
record Rect(double width, double height) implements Shape {}
record Triangle(double base, double height) implements Shape {}
```

```text title="Output"
Area.java:3: error: the switch expression does not cover all possible input values
        return switch (shape) {
               ^
1 error
error: compilation failed
```

This is the same mistake as in the first program, but now it is a compile error instead of a crash. The compiler knows a `Shape` is one of exactly four types, sees cases for only three, and points at the switch. In a real codebase, adding `Triangle` hands you a list of every switch over `Shape` that needs a new case, before anyone runs anything.

A switch that has an answer for every possible value is called **exhaustive**. Over a sealed type, a case for each permitted type is enough, so once the triangle case is written (it is, in the next section but one) the switch compiles with no `default` at all.

## A `default` branch hides the new type

It is tempting to keep a `default` anyway, just to be safe. Compare the two versions after `Triangle` joins the list:

```code-compare
{
  "title": "Keep a default, or let the compiler check",
  "panes": [
    {
      "label": "With a default",
      "tone": "bad",
      "code": [
        "static double area(Shape shape) {",
        "    return switch (shape) {",
        "        case Circle c ->",
        "            Math.PI * c.radius() * c.radius();",
        "        case Square s -> s.side() * s.side();",
        "        case Rect r -> r.width() * r.height();",
        "        default -> 0;",
        "    };",
        "}",
        "",
        "System.out.println(area(new Triangle(3, 4)));"
      ],
      "notes": [
        { "line": 7, "text": "Triangle lands here. The code compiles, runs, and says every triangle has an area of 0." }
      ],
      "output": ["0.0"]
    },
    {
      "label": "No default: does not compile",
      "tone": "good",
      "code": [
        "static double area(Shape shape) {",
        "    return switch (shape) {",
        "        case Circle c ->",
        "            Math.PI * c.radius() * c.radius();",
        "        case Square s -> s.side() * s.side();",
        "        case Rect r -> r.width() * r.height();",
        "    };",
        "}",
        "",
        "System.out.println(area(new Triangle(3, 4)));"
      ],
      "notes": [
        { "line": 2, "text": "The compiler stops here: Triangle has no case. The build fails until someone writes one." }
      ]
    }
  ],
  "verdict": "One line apart. The default turns a compile error into a wrong answer at run time; without it, the compiler finds every switch to fix."
}
```

With the `default`, the switch is exhaustive whatever shapes exist, so the compiler has nothing to report. Without it, the program can't be built until the triangle case is written. That compile error is the feature you sealed the type for.

> [!WARNING]
> A `default` on a switch over a sealed type matches every future subtype too, so it switches the compiler's check off. Leave it out unless you truly mean "every other shape, including ones nobody has written yet".

## Record patterns take each shape apart

`c.radius() * c.radius()` asks the record for its value twice. Java 21 adds **record patterns**, which test the type and unpack the record's components in one step. Here is the finished switch, triangle case included, and still with no `default`:

```java title="Area.java"
public class Area {
    static double area(Shape shape) {
        return switch (shape) {
            case Circle(double r) -> Math.PI * r * r;
            case Square(double side) -> side * side;
            case Rect(double w, double h) -> w * h;
            case Triangle(var base, var h) -> base * h / 2;
        };
    }

    public static void main(String[] args) {
        Shape[] shapes = {
            new Circle(1), new Square(2), new Rect(2, 3), new Triangle(3, 4)
        };
        for (Shape shape : shapes) {
            System.out.println(area(shape));
        }
    }
}

sealed interface Shape permits Circle, Square, Rect, Triangle {}
record Circle(double radius) implements Shape {}
record Square(double side) implements Shape {}
record Rect(double width, double height) implements Shape {}
record Triangle(double base, double height) implements Shape {}
```

```text title="Output"
3.141592653589793
4.0
6.0
6.0
```

`case Rect(double w, double h)` matches when the shape is a `Rect`, then calls its accessors and puts the results into two new variables, `w` and `h`. The names are yours to choose, but the types must match the record's components, or you write `var` and let the compiler fill them in, as the triangle case does.

This is why sealed interfaces and records are so often used together. The interface says which kinds of shape exist, each record says what data its kind holds, and a switch with record patterns reads both at once.

## Each subtype chooses final, sealed or non-sealed

A seal on `Shape` controls only its direct subtypes. So Java makes each of them say, in code, what happens one level further down, and a forgotten word can't quietly reopen the hierarchy. Every permitted subtype must be one of these:

| Modifier | Who may extend it | Use it for |
| --- | --- | --- |
| `final` | nobody | a leaf, as every record and enum already is |
| `sealed` | only the types in its own `permits` list | a branch that splits again into a fixed set |
| `non-sealed` | anyone | a deliberate open door below a closed top |

Here are all three in one hierarchy. This time `Shape` is a sealed abstract class, `Polygon` is sealed again, and `Custom` lets anyone extend it. Look at which cases the switch needs:

```java title="Shapes.java"
public class Shapes {
    static String describe(Shape shape) {
        return switch (shape) {
            case Circle c -> "a circle";
            case Square s -> "a square";
            case Rect r -> "a rectangle";
            case Custom c -> "a custom shape: " + c.getClass().getSimpleName();
        };
    }

    public static void main(String[] args) {
        Shape[] shapes = { new Circle(), new Square(), new Rect(), new Star() };
        for (Shape shape : shapes) {
            System.out.println(describe(shape));
        }
    }
}

sealed abstract class Shape permits Circle, Polygon, Custom {}
final class Circle extends Shape {}
sealed abstract class Polygon extends Shape permits Square, Rect {}
final class Square extends Polygon {}
final class Rect extends Polygon {}
non-sealed class Custom extends Shape {}
class Star extends Custom {}
```

```text title="Output"
a circle
a square
a rectangle
a custom shape: Star
```

The switch never mentions `Polygon`. It is abstract and sealed, so every `Polygon` is a `Square` or a `Rect`, and both have cases. `Star` appears in no `permits` list, yet it is handled: it extends `Custom`, and `case Custom c` matches every subclass of `Custom`. So `non-sealed` lets new types in under one branch without breaking a single exhaustive switch.

## Sealed types replace most Visitors

Interviewers often ask how this compares with the Visitor pattern ([lesson 60](/learn/oop-java/60-other-patterns)), which solves the same problem the old way. Visitor adds operations to a fixed set of classes: each class gets an `accept` method that calls back the visitor's method for its own type, and each operation becomes a class with one method per type. Add a type to the visitor interface, and every visitor fails to compile until it handles it. Here is Visitor next to a sealed switch doing the same job:

```code-compare
{
  "title": "The same area operation, as a Visitor and as a sealed switch",
  "panes": [
    {
      "label": "Visitor",
      "tone": "neutral",
      "code": [
        "interface ShapeVisitor<R> {",
        "    R visitCircle(Circle c);",
        "    R visitSquare(Square s);",
        "}",
        "",
        "interface Shape {",
        "    <R> R accept(ShapeVisitor<R> v);",
        "}",
        "",
        "record Circle(double radius) implements Shape {",
        "    public <R> R accept(ShapeVisitor<R> v) {",
        "        return v.visitCircle(this);",
        "    }",
        "}",
        "",
        "record Square(double side) implements Shape {",
        "    public <R> R accept(ShapeVisitor<R> v) {",
        "        return v.visitSquare(this);",
        "    }",
        "}",
        "",
        "class Area implements ShapeVisitor<Double> {",
        "    public Double visitCircle(Circle c) {",
        "        return Math.PI * c.radius() * c.radius();",
        "    }",
        "    public Double visitSquare(Square s) {",
        "        return s.side() * s.side();",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 2, "text": "One visit method per shape. Add visitTriangle here, and every visitor stops compiling until it handles triangles." },
        { "line": 11, "text": "Every shape needs this method, only to call back the visit method for its own type." },
        { "line": 22, "text": "Each operation is a whole class, used as shape.accept(new Area())." }
      ]
    },
    {
      "label": "Sealed switch",
      "tone": "good",
      "code": [
        "sealed interface Shape permits Circle, Square {}",
        "",
        "record Circle(double radius) implements Shape {}",
        "",
        "record Square(double side) implements Shape {}",
        "",
        "class Area {",
        "    static double of(Shape shape) {",
        "        return switch (shape) {",
        "            case Circle(var r) -> Math.PI * r * r;",
        "            case Square(var s) -> s * s;",
        "        };",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 8, "text": "Each operation is one method. Add Triangle to the permits list, and this switch stops compiling too." }
      ]
    }
  ],
  "verdict": "Both make the compiler check that every operation handles every shape. The sealed switch does it without accept methods or a visitor interface."
}
```

Both give you the same guarantee: a compile error for every operation that misses a type. The sealed switch gets it with a plain method, and the shapes stay plain records that know nothing about the operations run on them.

This is also the trade-off from [lesson 40](/learn/oop-java/40-open-closed). An abstract method on `Shape` makes a new shape cheap (one class) and a new operation expensive (every class). A sealed switch reverses that: a new operation is one method, and a new shape is a list of switches the compiler hands you. Seal a hierarchy when the set of types is fixed by the problem and the operations keep coming: shapes in a drawing file, the results of a payment (approved, declined, pending), the nodes of a parsed expression.

## Common mistakes

```predict-output
{
  "title": "A permitted class with no modifier",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new Circle().name());",
    "    }",
    "}",
    "",
    "sealed abstract class Shape permits Circle, Square {",
    "    abstract String name();",
    "}",
    "",
    "class Circle extends Shape {",
    "    String name() { return \"circle\"; }",
    "}",
    "",
    "final class Square extends Shape {",
    "    String name() { return \"square\"; }",
    "}"
  ],
  "options": ["circle", "Compile error", "IllegalStateException at run time"],
  "answer": 1,
  "error": "error: sealed, non-sealed or final modifiers expected",
  "why": "Circle is in the list, but every permitted class must also say what comes below it: final, sealed or non-sealed. Records and enums are final already, so they never need the word."
}
```

```predict-output
{
  "title": "A switch statement over a sealed type",
  "code": [
    "public class Main {",
    "    static void print(Shape shape) {",
    "        switch (shape) {",
    "            case Circle c -> System.out.println(\"circle\");",
    "            case Square s -> System.out.println(\"square\");",
    "        }",
    "    }",
    "",
    "    public static void main(String[] args) {",
    "        print(new Circle(1));",
    "    }",
    "}",
    "",
    "sealed interface Shape permits Circle, Square, Rect {}",
    "record Circle(double radius) implements Shape {}",
    "record Square(double side) implements Shape {}",
    "record Rect(double width, double height) implements Shape {}"
  ],
  "options": ["circle", "Compile error", "Nothing is printed"],
  "answer": 1,
  "error": "error: the switch statement does not cover all possible input values",
  "why": "A switch that uses patterns must be exhaustive even as a statement that returns nothing. Rect has no case, so it fails to compile, although this run never passes a Rect."
}
```

```predict-output
{
  "title": "Exhaustive, and given null",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Shape shape = null;",
    "        String s = switch (shape) {",
    "            case Circle c -> \"circle\";",
    "            case Square q -> \"square\";",
    "        };",
    "        System.out.println(s);",
    "    }",
    "}",
    "",
    "sealed interface Shape permits Circle, Square {}",
    "record Circle(double radius) implements Shape {}",
    "record Square(double side) implements Shape {}"
  ],
  "options": ["null", "NullPointerException", "MatchException", "Compile error: no case null"],
  "answer": 1,
  "error": "java.lang.NullPointerException",
  "why": "Exhaustive means every Shape, and null is not a Shape. As in lesson 21, a switch without case null throws a NullPointerException. Write case null when null is a real possibility."
}
```

## In the interview

### "What are sealed classes for?"

A sealed class or interface names, in a `permits` clause, the only types allowed to extend it, and any other subtype fails to compile. That gives two things. The author controls the hierarchy, so outside code can't add a subtype the design never planned for. And the compiler knows the complete list, so a switch over the type can be checked: it needs no `default`, and adding a subtype makes every switch that misses it a compile error. Each permitted subtype must be `final`, `sealed` or `non-sealed`. Records make natural leaves: `sealed interface Shape permits Circle, Square, Rect`.

**Next they ask:** "Why not add a `default` to be safe?" Because `default` matches every new subtype too, so adding `Triangle` would compile and quietly take that branch. Leaving it out is what lets the compiler find every switch that needs a new case.

### "How do sealed types change the Visitor pattern?"

Visitor adds operations to a fixed set of classes without editing them: each class has an `accept` method that calls back the visitor's method for its own type, and each operation is a visitor class with one method per type. Its real value is that the compiler forces every operation to handle every type. A sealed interface with a pattern-matching switch gives the same check with far less code: each operation is one method with a switch, with no `accept` methods and no visitor interface. Visitor still earns its place when the hierarchy can't be sealed.

**Next they ask:** "What if a new subtype reaches a switch compiled before it existed?" The compiler gives every exhaustive switch over a sealed type a hidden default that throws a `MatchException`. You only meet it when classes are compiled separately, such as a library upgraded without recompiling the code that calls it.

> [!INTERVIEW]
> When a design has a fixed set of variants, such as payment results or expression nodes, say "a sealed interface with a record per variant" and write the switch without a `default`. Then say why the `default` is missing: that sentence is what shows you understand the feature.

## Key takeaways

- A sealed class or interface names every allowed direct subtype in its `permits` clause, and any other subtype fails to compile.
- Because the list is closed, a switch over a sealed type is exhaustive with one case per permitted type, and needs no `default`.
- Adding a permitted subtype makes every switch that misses it a compile error, while a `default` would swallow the new type silently, so leave it out.
- Each permitted subtype must be `final`, `sealed` or `non-sealed`; records and enums are final already.
- A record pattern such as `case Rect(double w, double h)` tests the type and unpacks the components in one step.
- A sealed interface with records gives Visitor's compile-time safety with plain methods: seal when the types are fixed and the operations keep coming.

## Test your knowledge

```lesson-check
{
  "id": "oop-31-what-sealing-buys",
  "label": "Quick check",
  "question": "Shape is declared sealed interface Shape permits Circle, Square, Rect. What does that let the compiler do?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Make Circle, Square and Rect final automatically", "feedback": "No. Each permitted class must choose final, sealed or non-sealed itself. Records happen to be final already." },
    { "id": "b", "text": "Stop other classes from calling Shape's methods", "feedback": "No. Sealing limits who may implement Shape, not who may use it. Any class can take a Shape as a parameter." },
    { "id": "c", "text": "Accept a switch over Shape with one case per type and no default", "feedback": "Correct. The compiler knows every possible Shape, so it can check the switch is exhaustive." }
  ]
}
```

```lesson-check
{
  "id": "oop-31-default-hides",
  "label": "Quick check",
  "question": "You add Triangle to a sealed Shape. A switch over Shape has cases for the old shapes and a default. What happens?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "That switch no longer compiles", "feedback": "No. The default already covers every other shape, so the compiler has nothing to report." },
    { "id": "b", "text": "It compiles, and every Triangle takes the default branch", "feedback": "Correct. That is why a default on a sealed switch hides new cases instead of catching them." },
    { "id": "c", "text": "A MatchException is thrown when a Triangle arrives", "feedback": "No. MatchException comes from the hidden default of a switch without one, after separate compilation. This switch has its own default." }
  ]
}
```

```lesson-check
{
  "id": "oop-31-non-sealed",
  "label": "Quick check",
  "question": "sealed interface Shape permits Circle, Custom, and Custom is declared non-sealed. Someone writes class Star extends Custom. What follows?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Star compiles, and a switch with case Custom still covers it", "feedback": "Correct. non-sealed opens only that branch, and every Star is a Custom, so the switch stays exhaustive." },
    { "id": "b", "text": "Star fails to compile, because Shape does not permit it", "feedback": "No. permits limits Shape's direct subtypes. Star extends Custom, which anyone may extend." },
    { "id": "c", "text": "Every switch over Shape now needs a default", "feedback": "No. The compiler still knows each Shape is a Circle or a Custom, so two cases are enough." }
  ]
}
```
