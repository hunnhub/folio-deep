---
title: "Abstract classes: shared code with named gaps"
description: "An abstract class holds the code every subclass shares and leaves named gaps each one must fill. Why you can't create one, why it still has a constructor, and why it can't be final."
section: "Abstraction"
order: 22
---

A drawing app has circles and rectangles, and every shape describes itself the same way: its name, then its area. That sentence is the same for every shape, so it belongs in one place, a `Shape` class that `Circle` and `Rectangle` extend. But `describe()` needs the area, and a plain `Shape` doesn't have one. A circle has an area, a rectangle has an area, a "shape" on its own has nothing to measure.

So what should `Shape.area()` return? Every answer you can write is wrong, and the usual one, `return 0`, causes bugs that nobody notices. Java's answer is to write no body at all: you mark `area()` as a gap that each subclass must fill, and you mark `Shape` as unfinished. A class like that is called an abstract class, and it comes up in most Java interviews.

> [!IDEA]
> An abstract class is a partial implementation: it writes the code all its subclasses share, and leaves named gaps, its abstract methods, that every concrete subclass must fill.

## A placeholder method lets mistakes through

Here is the obvious first try. `Shape` gives `area()` a placeholder body that returns 0, and each subclass is supposed to override it. The program compiles and runs, so look at what its last two lines print:

```java title="Placeholder.java"
public class Placeholder {
    public static void main(String[] args) {
        System.out.println(new Circle(1).describe());
        System.out.println(new Square(2).describe());
        System.out.println(new Shape("Blob").describe());
    }
}

class Shape {
    private final String name;
    Shape(String name) { this.name = name; }

    double area() { return 0; }    // placeholder: subclasses override it

    String describe() { return name + " has area " + area(); }
}

class Circle extends Shape {
    private final double radius;
    Circle(double radius) { super("Circle"); this.radius = radius; }
    @Override double area() { return Math.PI * radius * radius; }
}

class Square extends Shape {
    private final double side;
    Square(double side) { super("Square"); this.side = side; }
}
```

```text title="Output"
Circle has area 3.141592653589793
Square has area 0.0
Blob has area 0.0
```

Two of the three lines are wrong, and Java complained about neither. Whoever wrote `Square` forgot to override `area()`, so it inherited the placeholder and quietly reports 0. And `new Shape("Blob")` built a shape that isn't any kind of shape. The placeholder turned a missing answer into a wrong answer, and a wrong answer is much harder to find than an error.

## `abstract` turns the gap into a rule

Java lets you say what you actually mean: a shape has an area, `Shape` doesn't know how to compute it, and every real shape must supply its own. You write that with the keyword `abstract`, once on the method and once on the class:

```java title="Good: area() is a named gap, and Shape is marked unfinished"
abstract class Shape {
    private final String name;

    Shape(String name) {
        this.name = name;
    }

    abstract double area();

    String describe() {
        return name + " has area " + area();
    }
}
```

Two things changed, and each one is a promise the compiler enforces:

- `abstract double area();` is an **abstract method**: a name, parameters and return type, but no body, just a semicolon where the braces would be.
- `abstract class Shape` makes `Shape` an **abstract class**: a class you can't create objects of with `new`. A class with an abstract method must be declared abstract, because an object of it would have a method with no code to run.

A class that isn't abstract is called **concrete**, and the rule is simple: a concrete subclass must override every abstract method it inherits, or it doesn't compile. Here are both bugs from before, written against the abstract `Shape`. The program never runs, because the compiler stops it:

```java title="Broken.java"
public class Broken {
    public static void main(String[] args) {
        Shape blob = new Shape("Blob");
    }
}

abstract class Shape {
    private final String name;
    Shape(String name) { this.name = name; }

    abstract double area();

    String describe() { return name + " has area " + area(); }
}

class Square extends Shape {
    private final double side;
    Square(double side) { super("Square"); this.side = side; }
}
```

```text title="Output"
Broken.java:3: error: Shape is abstract; cannot be instantiated
        Shape blob = new Shape("Blob");
                     ^
Broken.java:16: error: Square is not abstract and does not override abstract method area() in Shape
class Square extends Shape {
^
2 errors
error: compilation failed
```

The second message offers two ways out: write `area()` in `Square`, or declare `Square` abstract too. A later section takes the second way on purpose.

Abstract doesn't mean you can't use the type. You can declare variables, parameters and arrays of type `Shape`: `Shape s = new Circle(1);` is fine, and so is `new Shape[3]`, which makes an array of three empty slots, not three shapes. Only `new Shape(...)` itself is forbidden.

## Shared code can call the gap

Here is the family again, one class per file. `Shape` has a field, a constructor, a finished method, `describe()`, and the unfinished one, `area()`, which `describe()` calls. Click through the tabs:

```java title="Shape.java"
public abstract class Shape {
    private final String name;

    protected Shape(String name) {
        this.name = name;
    }

    public abstract double area();

    public String describe() {
        return name + " has area " + area();
    }
}
```

```java title="Circle.java"
public class Circle extends Shape {
    private final double radius;

    public Circle(double radius) {
        super("Circle");
        this.radius = radius;
    }

    @Override
    public double area() {
        return Math.PI * radius * radius;
    }
}
```

```java title="Rectangle.java"
public class Rectangle extends Shape {
    private final double width;
    private final double height;

    public Rectangle(double width, double height) {
        super("Rectangle");
        this.width = width;
        this.height = height;
    }

    @Override
    public double area() {
        return width * height;
    }
}
```

```java title="Drawing.java"
public class Drawing {
    public static void main(String[] args) {
        Shape[] shapes = { new Circle(1), new Rectangle(2, 3) };
        for (Shape shape : shapes) {
            System.out.println(shape.describe());
        }
    }
}
```

```text title="Output"
Circle has area 3.141592653589793
Rectangle has area 6.0
```

`describe()` is written once, in `Shape`, and it printed a different area for each object. `Drawing` never learns which shapes it holds: it relies on what every `Shape` promises, not on how each one does it. Depending on what a type promises instead of how it works is called abstraction, and it gives this part of the guide its name.

How does a call that starts in `Shape` end up in `Circle`? Step through `describe()` on the circle, and watch the second call, `area()`, start its run-time search at the object again:

```dispatch-trace
{
  "title": "Shape s = new Circle(1); s.describe()",
  "code": [
    "Shape s = new Circle(1);",
    "s.describe();",
    "",
    "// inside Shape's describe():",
    "return name + \" has area \" + area();"
  ],
  "classes": [
    { "name": "Shape", "members": ["describe()", "abstract area()", "field name"] },
    { "name": "Circle", "extends": "Shape", "members": ["area()", "field radius"] }
  ],
  "declared": "Shape",
  "object": "Circle",
  "steps": [
    {
      "call": "s.describe()",
      "stage": "compile",
      "at": "Shape",
      "find": "describe()",
      "result": "found",
      "caption": "The declared type is Shape, and Shape declares describe(), so the call compiles."
    },
    {
      "stage": "run",
      "at": "Circle",
      "find": "describe()",
      "result": "not-here",
      "caption": "At run time the search starts at the object's class. Circle doesn't override describe(), so it moves up."
    },
    {
      "stage": "run",
      "at": "Shape",
      "find": "describe()",
      "result": "runs",
      "caption": "Shape's describe() runs. Inside it, this is still the Circle."
    },
    {
      "call": "this.area()",
      "stage": "compile",
      "at": "Shape",
      "find": "area()",
      "result": "found",
      "caption": "Inside Shape, this has type Shape. Shape declares area(), abstract but declared, so the call compiles."
    },
    {
      "stage": "run",
      "at": "Circle",
      "find": "area()",
      "result": "runs",
      "caption": "The search starts at the object again, so Circle's area() runs. Code in the base class called down into the subclass."
    }
  ]
}
```

The last step is the whole point of an abstract class. Inside `describe()`, `area()` means `this.area()`, and `this` is the Circle, so Shape's own code reached Circle's code. The base class fixes the steps and each subclass fills in one of them. Used on purpose, this is a design pattern called Template Method ([lesson 58](/learn/oop-java/58-template-method)).

## An abstract class still has a constructor

If nobody can write `new Shape(...)`, why does `Shape` have a constructor? Because every Circle is also a Shape. A Circle object holds Shape's `name` field as well as its own `radius` ([lesson 13](/learn/oop-java/13-inheritance)), and something has to set `name`. That is Shape's constructor's job.

It runs every time a subclass object is built, because each subclass constructor calls `super(...)` before anything else ([lesson 14](/learn/oop-java/14-constructors-in-a-hierarchy)). That is how `Circle has area ...` got its name in the output above: `super("Circle")` ran Shape's constructor, which set the field. And since no subclass can be built without running it, the constructor is the right place to check anything every shape must get right, such as a name that isn't blank.

Shape's constructor is `protected`, because subclasses are the only code that will ever call it. A `public` constructor would compile too, but `new Shape(...)` still wouldn't: `abstract` forbids `new` whatever the constructor's access.

> [!WARNING]
> Don't call an abstract method from the constructor. Shape's constructor runs before Circle's constructor sets `radius`, so `area()` would run Circle's version with `radius` still 0.0. The last card below shows it.

## An abstract subclass can pass the gap down

Sometimes a subclass knows more than its parent, but still not enough. Every polygon has a number of sides, yet "polygon" alone has no area. So `Polygon` extends `Shape`, adds what all polygons share, and stays abstract. `Rectangle` now extends `Polygon`. The new files come first in the tabs, and `Shape.java` is unchanged:

```java title="Polygon.java"
public abstract class Polygon extends Shape {
    private final int sides;

    protected Polygon(String name, int sides) {
        super(name);
        this.sides = sides;
    }

    public int sides() {
        return sides;
    }
}
```

```java title="Rectangle.java"
public class Rectangle extends Polygon {
    private final double width;
    private final double height;

    public Rectangle(double width, double height) {
        super("Rectangle", 4);
        this.width = width;
        this.height = height;
    }

    @Override
    public double area() {
        return width * height;
    }
}
```

```java title="Drawing.java"
public class Drawing {
    public static void main(String[] args) {
        Polygon rectangle = new Rectangle(2, 3);
        System.out.println(rectangle.describe());
        System.out.println("Sides: " + rectangle.sides());
    }
}
```

```java title="Shape.java"
public abstract class Shape {
    private final String name;

    protected Shape(String name) {
        this.name = name;
    }

    public abstract double area();

    public String describe() {
        return name + " has area " + area();
    }
}
```

```text title="Output"
Rectangle has area 6.0
Sides: 4
```

`Polygon` writes no `area()`, yet it compiles, and `Rectangle` prints a description and a side count without writing either method. Step through the family to see where each gap is filled:

```class-diagram
{
  "title": "Where each gap gets filled",
  "types": [
    { "name": "Shape", "kind": "abstract", "at": [1, 0], "members": ["- name : String", "+ describe() : String", "+ abstract area() : double"] },
    { "name": "Circle", "at": [0, 1], "members": ["- radius : double", "+ area() : double"] },
    { "name": "Polygon", "kind": "abstract", "at": [2, 1], "members": ["- sides : int", "+ sides() : int"] },
    { "name": "Rectangle", "at": [2, 2], "members": ["- width : double", "- height : double", "+ area() : double"] }
  ],
  "relations": [
    { "from": "Circle", "to": "Shape", "type": "extends" },
    { "from": "Polygon", "to": "Shape", "type": "extends" },
    { "from": "Rectangle", "to": "Polygon", "type": "extends" }
  ],
  "steps": [
    {
      "show": ["Shape", "Circle"],
      "focus": ["Circle"],
      "caption": "Shape's area() is italic: abstract, with no body. Circle is concrete, so it must fill the gap, and it does."
    },
    {
      "show": ["Shape", "Circle", "Polygon"],
      "focus": ["Polygon"],
      "caption": "Polygon adds sides but leaves area() open. That is legal only because Polygon is abstract too, so the gap moves down."
    },
    {
      "show": ["Shape", "Circle", "Polygon", "Rectangle"],
      "focus": ["Rectangle", "Rectangle->Polygon"],
      "caption": "Rectangle is the first concrete class under Polygon, so the gap must be filled here. It inherits describe() and sides()."
    }
  ]
}
```

A gap can pass through as many abstract classes as you like, but every concrete class must end up with code for it. Each class writes only what nobody above it could know: `Rectangle` adds just `area()`.

## `abstract` can't team up with final, private or static

An abstract method is a promise that some subclass will override it. So any modifier that stops overriding contradicts it, and the compiler rejects the pair. Here are all four clashes in one file:

```java title="Clash.java"
public class Clash {
    public static void main(String[] args) {
        System.out.println("never runs");
    }
}

abstract final class Shape {
}

abstract class Polygon {
    private abstract int sides();
    static abstract int count();
    final abstract double area();
}
```

```text title="Output"
Clash.java:7: error: illegal combination of modifiers: abstract and final
abstract final class Shape {
               ^
Clash.java:11: error: illegal combination of modifiers: abstract and private
    private abstract int sides();
                         ^
Clash.java:12: error: illegal combination of modifiers: abstract and static
    static abstract int count();
                        ^
Clash.java:13: error: illegal combination of modifiers: abstract and final
    final abstract double area();
                          ^
4 errors
error: compilation failed
```

| Combination | Why it can't work |
| --- | --- |
| `abstract final` class | abstract needs a subclass to be usable; final forbids subclasses |
| `private abstract` method | a subclass can't see a private method, so it can't fill it |
| `static abstract` method | static methods belong to the class and are never overridden ([lesson 16](/learn/oop-java/16-hiding-and-private-methods)) |
| `final abstract` method | final forbids the very override that abstract demands |

## Common mistakes

```predict-output
{
  "title": "A constructor in a class you can't create",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        new Circle();",
    "    }",
    "}",
    "",
    "abstract class Shape {",
    "    Shape() { System.out.println(\"Shape constructor\"); }",
    "}",
    "",
    "class Circle extends Shape {",
    "    Circle() { System.out.println(\"Circle constructor\"); }",
    "}"
  ],
  "options": ["Circle constructor", "Shape constructor, then Circle constructor", "Compile error: an abstract class can't have a constructor"],
  "answer": 1,
  "output": ["Shape constructor", "Circle constructor"],
  "why": "Circle() starts with a hidden super() call, so Shape's constructor runs first. It builds the Shape part of the Circle; no separate Shape object is ever made."
}
```

```predict-output
{
  "title": "Abstract, with no abstract methods",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Shape s = new Shape();",
    "        System.out.println(s.describe());",
    "    }",
    "}",
    "",
    "abstract class Shape {",
    "    String describe() { return \"a shape\"; }",
    "}"
  ],
  "options": ["a shape", "Compile error at class Shape: no abstract methods", "Compile error at new Shape()"],
  "answer": 2,
  "error": "error: Shape is abstract; cannot be instantiated",
  "why": "A class may be abstract with no abstract methods at all, and the keyword alone forbids new. HttpServlet is the classic case: every method has a body, but you must subclass it."
}
```

```predict-output
{
  "title": "Calling the gap from the constructor",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        new Circle(2);",
    "    }",
    "}",
    "",
    "abstract class Shape {",
    "    Shape() { System.out.println(\"area \" + area()); }",
    "    abstract double area();",
    "}",
    "",
    "class Circle extends Shape {",
    "    private final double radius;",
    "    Circle(double radius) { this.radius = radius; }",
    "    double area() { return Math.PI * radius * radius; }",
    "}"
  ],
  "options": ["area 12.566370614359172", "area 0.0", "Compile error: area() is abstract"],
  "answer": 1,
  "output": ["area 0.0"],
  "why": "The call already dispatches to Circle's area(), but Shape's constructor runs before Circle's body, so radius still holds its default, 0.0. Never call an overridable method from a constructor."
}
```

## In the interview

### "Can an abstract class have a constructor? Can you instantiate it? Can it be final?"

Yes, it can have constructors, and it usually needs one to set the fields it declares. They run whenever a subclass object is built, because every subclass constructor calls `super(...)` first. No, you can't instantiate it: `new Shape()` is a compile error even when the class has no abstract methods, though you can declare variables and arrays of type `Shape`. And no, it can't be final: abstract means "finish me in a subclass" and final means "no subclasses", so `abstract final` doesn't compile. For the same reason an abstract method can't be private, static or final.

**Next they ask:** "Why not a normal class with an empty `area()`?" Because a subclass that forgets to override it still compiles and silently returns a wrong answer, and anyone can create a meaningless `Shape`. `abstract` turns both mistakes into compile errors.

**And then:** "When would you use an interface instead?" When unrelated classes share a capability but no state. A class can implement many interfaces but extend only one class ([lesson 24](/learn/oop-java/24-abstract-class-vs-interface)).

### "What is abstraction, and how does Java support it?"

Abstraction means code depends on what a type promises, not on how each implementation does it. A drawing loop calls `shape.describe()` on every `Shape` without knowing whether it holds a circle or a rectangle, so new shapes need no change to the loop. Java supports it with abstract classes, which share state and code and leave abstract methods for subclasses to fill, and with interfaces, which describe a capability that any class can sign up for ([lesson 23](/learn/oop-java/23-interfaces)).

> [!INTERVIEW]
> Sketch `Shape` as you answer: one finished method calling one abstract method. It shows why abstract classes exist, not only the rules about them, and it leads straight into Template Method if they ask about patterns.

## Key takeaways

- An abstract class is a partial implementation: it holds shared fields and code, and declares abstract methods that subclasses must fill.
- You can't create an abstract class with `new`, even when it has no abstract methods, but you can use it as a variable, parameter or array type.
- A concrete subclass must implement every abstract method it inherits or it doesn't compile; an abstract subclass may pass the gap further down.
- A concrete method in the abstract class can call an abstract one, and at run time the call lands in the subclass.
- Abstract classes have constructors, which run as part of building every subclass object.
- `abstract` can't be combined with `final`, `private` or `static`, because each of those stops the override that `abstract` requires.

## Test your knowledge

```lesson-check
{
  "id": "oop-22-what-compiles",
  "label": "Quick check",
  "question": "Shape is an abstract class. Which line compiles?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Shape[] shapes = new Shape[3];", "feedback": "Correct. This makes an array of three empty slots of type Shape. No Shape object is created." },
    { "id": "b", "text": "Shape blob = new Shape(\"Blob\");", "feedback": "No. new on an abstract class is a compile error, whatever constructors it has." },
    { "id": "c", "text": "Neither: an abstract class can't be used as a type.", "feedback": "No. Abstract only forbids new. Variables, parameters and arrays of type Shape are fine." }
  ]
}
```

```lesson-check
{
  "id": "oop-22-forgotten-override",
  "label": "Quick check",
  "question": "Square extends the abstract Shape but writes no area(). What happens?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "It compiles, and area() returns 0.", "feedback": "No. That is the placeholder design. An abstract method has no body to inherit." },
    { "id": "b", "text": "It doesn't compile, unless Square is declared abstract too.", "feedback": "Correct. A concrete class must fill every abstract method it inherits." },
    { "id": "c", "text": "It compiles, and calling area() throws at run time.", "feedback": "No. The compiler catches the missing method before the program can run." }
  ]
}
```

```lesson-check
{
  "id": "oop-22-why-constructor",
  "label": "Quick check",
  "question": "You can't write new Shape(...). So why does the abstract Shape have a constructor?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "It doesn't need one; only concrete classes may declare constructors.", "feedback": "No. Abstract classes can declare constructors, and Shape's sets its name field." },
    { "id": "b", "text": "So that code in the same package can still create a Shape with new.", "feedback": "No. Abstract forbids new everywhere, whatever the constructor's access." },
    { "id": "c", "text": "To set Shape's own fields when a subclass object is built.", "feedback": "Correct. Every subclass constructor calls super(...) first, which runs it." }
  ]
}
```
