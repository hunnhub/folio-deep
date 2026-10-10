---
title: "Polymorphism: one call, many behaviours"
description: "How one line, shape.area(), runs different code for each kind of shape, why code written against a supertype works with subtypes added later, and the two kinds interviewers ask about."
section: "Polymorphism"
order: 18
---

Say you're building a drawing app. A drawing holds circles, rectangles and squares, and you need a method that adds up the area of everything on the page. Next month the designer asks for triangles, and the month after that, hexagons. How do you write `totalArea` so it never has to change when a new kind of shape arrives?

Polymorphism is the answer, and it's one of the ideas interviewers probe most, because it is what makes a design easy to extend. The word is Greek for "many forms": one call in your code, many behaviours when it runs.

> [!IDEA]
> Code written against a supertype works with every subtype, including subtypes written after it.

## Code that asks each shape what it is

The first version most people write puts all the knowledge in the caller. `totalArea` takes a list of objects, asks each one what kind of shape it is, and does that kind's sum:

```java title="Bad: totalArea has to know every kind of shape"
static double totalArea(List<Object> shapes) {
    double total = 0;
    for (Object shape : shapes) {
        if (shape instanceof Circle c) {
            total += Math.PI * c.radius * c.radius;
        } else if (shape instanceof Rectangle r) {
            total += r.width * r.height;
        }
    }
    return total;
}
```

`shape instanceof Circle c` asks whether the object is a Circle and, if it is, gives you a variable `c` of type `Circle` ([lesson 21](/learn/oop-java/21-casting-and-pattern-matching)). Read the method again with next month in mind, and three problems show up:

1. The formula for each shape lives here, far from the shape, and the shapes' fields have to be open so this method can read them.
2. Every new shape means opening this method and adding a branch. Squares already slipped through: nobody added a branch for them, so a square adds nothing to the total, and nothing warns you.
3. It's never one method. `perimeter`, `draw` and `describe` each grow the same chain, and every one of them has to be found and edited.

## Each shape answers for itself

The fix is to move each formula into the class it belongs to. Every shape gets an `area()` method, and a common parent class, `Shape`, promises that every shape has one. Click through the files:

```java title="Shape.java"
public abstract class Shape {
    public abstract double area();
}
```

```java title="Circle.java"
public class Circle extends Shape {
    private final double radius;

    public Circle(double radius) {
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
        this.width = width;
        this.height = height;
    }

    @Override
    public double area() {
        return width * height;
    }
}
```

```java title="Square.java"
public class Square extends Shape {
    private final double side;

    public Square(double side) {
        this.side = side;
    }

    @Override
    public double area() {
        return side * side;
    }
}
```

```java title="Geometry.java"
import java.util.List;

public class Geometry {
    static double totalArea(List<Shape> shapes) {
        double total = 0;
        for (Shape shape : shapes) {
            total += shape.area();
        }
        return total;
    }
}
```

```java title="Drawing.java"
import java.util.List;

public class Drawing {
    public static void main(String[] args) {
        List<Shape> shapes = List.of(
                new Circle(1), new Rectangle(2, 3), new Square(2));
        for (Shape shape : shapes) {
            String kind = shape.getClass().getSimpleName();
            System.out.println(kind + ": " + shape.area());
        }
        System.out.println("Total: " + Geometry.totalArea(shapes));
    }
}
```

```text title="Output"
Circle: 3.141592653589793
Rectangle: 6.0
Square: 4.0
Total: 13.141592653589793
```

Look at `Geometry.totalArea`. It is written against `Shape`, the supertype that all three classes extend (each of them is a subtype of `Shape`), and it never mentions Circle, Rectangle or Square. It asks each shape for its area, and each shape answers with its own formula, which is why the square now counts. One call that runs different methods depending on the object it's made on is polymorphism.

`Shape` is `abstract`, which means two things here. You can't create a plain `new Shape()`, because a shape with no particular form has no area to report. And `area()` has no body in `Shape`, so every class that extends it must write one or it doesn't compile, which makes the forgotten-square bug impossible. Abstract classes get their own lesson ([lesson 22](/learn/oop-java/22-abstract-classes)).

Two ingredients make this work:

- **A Circle can sit behind a Shape reference.** `Circle extends Shape`, so a Circle is a Shape ([lesson 13](/learn/oop-java/13-inheritance)), and Java lets you use it anywhere a Shape is expected, with no cast. Treating a subclass object as its supertype is called upcasting, and it's why one `List<Shape>` can hold all three kinds.
- **Each subclass overrides `area()`.** It declares a method with the same name and parameters as Shape's, which is called overriding ([lesson 15](/learn/oop-java/15-overriding)). When the call runs, Java uses the version from the object's own class.

> [!NOTE]
> The supertype doesn't have to be a class. With `interface Shape { double area(); }` the loop works exactly the same, and that's what you'd usually write when shapes share no code ([lesson 23](/learn/oop-java/23-interfaces)).

## Watch one line run three different methods

Here is the loop inside `totalArea` as a dispatch trace. The left lane is the compiler, which knows only the declared type of `shape`, the type written in its declaration: `Shape`. The right lane is the running program, which sees the real object on each pass. Step through it and watch where the right lane lands each time:

```dispatch-trace
{
  "title": "One line in a loop, three different area() methods",
  "code": [
    "List<Shape> shapes = List.of(",
    "        new Circle(1), new Rectangle(2, 3), new Square(2));",
    "for (Shape shape : shapes) {",
    "    total += shape.area();",
    "}"
  ],
  "classes": [
    { "name": "Shape", "members": ["abstract area()"] },
    { "name": "Circle", "extends": "Shape", "members": ["area()", "field radius"] },
    { "name": "Rectangle", "extends": "Shape", "members": ["area()", "field width", "field height"] },
    { "name": "Square", "extends": "Shape", "members": ["area()", "field side"] }
  ],
  "declared": "Shape",
  "object": "Circle",
  "steps": [
    {
      "call": "shape.area()",
      "stage": "compile",
      "at": "Shape",
      "find": "area()",
      "result": "found",
      "caption": "The compiler checks once, against the declared type. Shape declares area(), so the line is allowed for any shape at all."
    },
    {
      "stage": "run",
      "object": "Circle",
      "at": "Circle",
      "find": "area()",
      "result": "runs",
      "caption": "Pass 1: shape points at a Circle. The search starts at the object's class, and Circle's area() runs."
    },
    {
      "stage": "run",
      "object": "Rectangle",
      "at": "Rectangle",
      "find": "area()",
      "result": "runs",
      "caption": "Pass 2: the same variable now points at a Rectangle, so Rectangle's area() runs."
    },
    {
      "stage": "run",
      "object": "Square",
      "at": "Square",
      "find": "area()",
      "result": "runs",
      "caption": "Pass 3: a Square. One line of source code has now run three different methods."
    }
  ]
}
```

The compiler did its job once: `Shape` has `area()`, so the line compiles. The choice of which `area()` runs was made three times, once per pass, from the object in hand. Choosing the method from the object at run time is called dynamic dispatch, and [lesson 19](/learn/oop-java/19-static-and-dynamic-type) shows exactly how Java does it.

The left lane is also why `Shape` must declare `area()` at all. If it didn't, the compiler would find nothing, and `shape.area()` wouldn't compile, whatever objects the list holds.

## A new shape joins, and the loop never changes

Now the triangles arrive. Here is the design as a class diagram, before and after. Step through it and watch which arrows change:

```class-diagram
{
  "title": "Geometry depends on Shape and nothing else",
  "types": [
    { "name": "Geometry", "at": [0, 0], "members": ["+ static totalArea(List<Shape>)"] },
    { "name": "Shape", "kind": "abstract", "at": [1, 0], "members": ["+ abstract area() : double"] },
    { "name": "Circle", "at": [0, 1], "members": ["+ area() : double"] },
    { "name": "Rectangle", "at": [1, 1], "members": ["+ area() : double"] },
    { "name": "Square", "at": [2, 1], "members": ["+ area() : double"] },
    { "name": "Triangle", "at": [3, 1], "members": ["+ area() : double"] }
  ],
  "relations": [
    { "from": "Geometry", "to": "Shape", "type": "dependency", "label": "uses" },
    { "from": "Circle", "to": "Shape", "type": "extends" },
    { "from": "Rectangle", "to": "Shape", "type": "extends" },
    { "from": "Square", "to": "Shape", "type": "extends" },
    { "from": "Triangle", "to": "Shape", "type": "extends" }
  ],
  "steps": [
    {
      "show": ["Geometry", "Shape", "Circle", "Rectangle", "Square"],
      "caption": "Geometry's only arrow points at Shape. It has never heard of Circle, Rectangle or Square."
    },
    {
      "show": ["Geometry", "Shape", "Circle", "Rectangle", "Square", "Triangle"],
      "focus": ["Triangle", "Triangle->Shape"],
      "caption": "Triangle arrives with one arrow, up to Shape. Nothing that points into or out of Geometry changed."
    }
  ]
}
```

Here is all the code it took. `Triangle.java` is new, and `Drawing.java` gained one line to put a triangle on the page. The other five tabs are the files from above, unchanged, so the program runs as shown:

```java title="Triangle.java"
public class Triangle extends Shape {
    private final double base;
    private final double height;

    public Triangle(double base, double height) {
        this.base = base;
        this.height = height;
    }

    @Override
    public double area() {
        return base * height / 2;
    }
}
```

```java title="Drawing.java"
import java.util.List;

public class Drawing {
    public static void main(String[] args) {
        List<Shape> shapes = List.of(
                new Circle(1), new Rectangle(2, 3), new Square(2),
                new Triangle(4, 3));
        for (Shape shape : shapes) {
            String kind = shape.getClass().getSimpleName();
            System.out.println(kind + ": " + shape.area());
        }
        System.out.println("Total: " + Geometry.totalArea(shapes));
    }
}
```

```java title="Geometry.java"
import java.util.List;

public class Geometry {
    static double totalArea(List<Shape> shapes) {
        double total = 0;
        for (Shape shape : shapes) {
            total += shape.area();
        }
        return total;
    }
}
```

```java title="Shape.java"
public abstract class Shape {
    public abstract double area();
}
```

```java title="Circle.java"
public class Circle extends Shape {
    private final double radius;

    public Circle(double radius) {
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
        this.width = width;
        this.height = height;
    }

    @Override
    public double area() {
        return width * height;
    }
}
```

```java title="Square.java"
public class Square extends Shape {
    private final double side;

    public Square(double side) {
        this.side = side;
    }

    @Override
    public double area() {
        return side * side;
    }
}
```

```text title="Output"
Circle: 3.141592653589793
Rectangle: 6.0
Square: 4.0
Triangle: 6.0
Total: 19.141592653589793
```

`totalArea` counted the triangle correctly without being edited. It doesn't even need recompiling: last month's `Geometry.class` works with a `Triangle` it has never seen, because all it ever asks for is "this Shape's `area()`", and the object answers. That is the payoff of polymorphism. Designing so that new behaviour arrives as new classes is the Open/Closed Principle ([lesson 40](/learn/oop-java/40-open-closed)).

## You've used it since your first println

The JDK is built on the same idea, which is how its code works with classes written long after it. `System.out.println(Object x)` was compiled years before you wrote your first class, and it turns the object into text by calling its `toString()`. Override `toString()`, and the JDK runs your code:

```java title="Printing.java"
public class Printing {
    public static void main(String[] args) {
        Object thing = new Point(3, 4);
        System.out.println(thing);
    }
}

class Point {
    private final int x;
    private final int y;

    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public String toString() {
        return "(" + x + ", " + y + ")";
    }
}
```

```text title="Output"
(3, 4)
```

`println` only knows it has an `Object`, and `Object` declares `toString()`, so the call is allowed. The object is a Point, so Point's version runs. The same happens when `Collections.sort` calls your `compareTo` ([lesson 26](/learn/oop-java/26-comparable-and-comparator)), and when you write `List<String> names = new ArrayList<>()`: code that only uses `names` as a `List` works with any kind of list, so you can swap in a `LinkedList` without touching it.

## Two kinds: overriding at run time, overloading at compile time

Interviewers usually follow "what is polymorphism?" with "what are its types?". In Java there are two that people mean:

| | Run-time polymorphism | Compile-time polymorphism |
| --- | --- | --- |
| Done with | overriding: a subclass redefines a method | overloading: several methods share a name |
| Chosen by | the JVM, from the object's class | the compiler, from the argument types |
| Chosen when | every time the call runs | once, when the code compiles |
| Example | `shape.area()` | `area(2)` vs `area(2, 3)` |

Overloading looks like this. Both methods are called `area`, but they take different parameters, so they are two separate methods, and the compiler picks one by looking at the arguments you wrote:

```java
static double area(double side) { return side * side; }
static double area(double width, double height) { return width * height; }
```

`area(2)` and `area(2, 3)` are settled before the program runs, and no object is involved. That's why "polymorphism" on its own usually means the run-time kind: it's the one that lets a single call adapt to objects it has never seen. Overloading has its own lesson ([lesson 20](/learn/oop-java/20-overloading)).

> [!NOTE]
> Generics, as in `List<T>`, are sometimes counted as a third kind, called parametric polymorphism: one piece of code that works for any element type ([lesson 36](/learn/oop-java/36-generics-and-invariance)).

## Common mistakes

Each of these traps is about where polymorphism stops, and [lesson 16](/learn/oop-java/16-hiding-and-private-methods) goes deeper on fields and static methods. Try each one before you reveal the answer.

```predict-output
{
  "title": "A field with the same name",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Shape s = new Circle();",
    "        System.out.println(s.name + \" \" + s.name());",
    "    }",
    "}",
    "",
    "class Shape {",
    "    String name = \"shape\";",
    "    String name() { return name; }",
    "}",
    "",
    "class Circle extends Shape {",
    "    String name = \"circle\";",
    "    @Override String name() { return name; }",
    "}"
  ],
  "options": ["circle circle", "shape circle", "shape shape", "Compile error"],
  "answer": 1,
  "output": ["shape circle"],
  "why": "Only methods are dispatched. s.name reads the field of the declared type, Shape, at compile time. s.name() runs Circle's override, which reads Circle's own field."
}
```

```predict-output
{
  "title": "An overload inside the loop",
  "code": [
    "import java.util.List;",
    "",
    "public class Main {",
    "    static String label(Shape s) { return \"some shape\"; }",
    "    static String label(Circle c) { return \"a circle\"; }",
    "",
    "    public static void main(String[] args) {",
    "        List<Shape> shapes = List.of(new Circle(1), new Square(2));",
    "        for (Shape shape : shapes) {",
    "            System.out.println(label(shape));",
    "        }",
    "    }",
    "}"
  ],
  "options": ["some shape, twice", "a circle, then some shape", "Compile error: label is ambiguous"],
  "answer": 0,
  "output": ["some shape", "some shape"],
  "why": "The compiler picks an overload from the argument's declared type. shape is declared as a Shape, so label(Shape) is chosen once, for every pass. Only overrides look at the object."
}
```

```predict-output
{
  "title": "Casting up to reach the parent's version",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Square square = new Square();",
    "        System.out.println(((Shape) square).describe());",
    "    }",
    "}",
    "",
    "class Shape {",
    "    String describe() { return \"a shape\"; }",
    "}",
    "",
    "class Square extends Shape {",
    "    @Override String describe() { return \"a square\"; }",
    "}"
  ],
  "options": ["a shape", "Compile error", "a square"],
  "answer": 2,
  "output": ["a square"],
  "why": "A cast changes the type you look through, never the object. It is still a Square, so Square's override runs. Only super.describe(), written inside Square, reaches Shape's version."
}
```

## In the interview

### "What is polymorphism, and what are its types?"

Polymorphism means one call runs different code depending on the object it's made on. You write code against a supertype, like `totalArea(List<Shape>)` calling `shape.area()`, and it works for every subclass, including ones written later, because the JVM picks the override from the object's class at run time. That's run-time polymorphism, done by overriding. Java also has compile-time polymorphism, which is overloading: methods that share a name but take different parameters, where the compiler picks one from the argument types.

**Next they ask:** "Are fields polymorphic?" No. Fields and static methods are picked from the declared type at compile time, so `shape.name` reads Shape's field even when the object is a Circle. Only instance methods are chosen from the object.

**And then:** "Why is it useful?" Callers depend only on the supertype, so a new kind of object is a new class, not an edit to every method that handles objects. It replaces `instanceof` chains, and with an abstract method, a forgotten case is a compile error instead of a silent wrong answer.

> [!INTERVIEW]
> Answer with a loop. Sketch `for (Shape s : shapes) total += s.area();` and say which class's `area()` runs on each pass. A concrete example beats the textbook definition, and it leads you straight into the follow-ups.

## Key takeaways

- Polymorphism means one call, such as `shape.area()`, runs different code depending on the class of the object it's called on.
- It needs a supertype that declares the method and subclasses that override it.
- The compiler checks the call once, against the declared type; the JVM picks the implementation every time the call runs, from the object.
- Code written against a supertype works with subtypes added later, so a new kind of object is a new class, not an edit to working code.
- Only instance methods are polymorphic; fields and static methods are picked from the declared type.
- Overriding is run-time polymorphism; overloading is compile-time polymorphism, chosen from the argument types.

## Test your knowledge

```lesson-check
{
  "id": "oop-18-new-shape",
  "label": "Quick check",
  "question": "You add a Pentagon class that extends Shape and overrides area(). What has to change in totalArea(List<Shape>)?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "A new instanceof branch for Pentagon", "feedback": "No. totalArea never asks what kind of shape it has, so there is no branch to add." },
    { "id": "b", "text": "Nothing. It calls area(), and Pentagon's version runs.", "feedback": "Correct. Code written against Shape works with every subclass, including new ones." },
    { "id": "c", "text": "Its parameter, to List<Pentagon>", "feedback": "No. A Pentagon is a Shape, so it already fits in a List<Shape>." }
  ]
}
```

```lesson-check
{
  "id": "oop-18-fields",
  "label": "Quick check",
  "question": "Shape and Circle each declare a field color. Shape s = new Circle(); Whose field does s.color read?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Shape's, because fields are picked from the declared type", "feedback": "Correct. Fields are fixed at compile time; only methods are chosen from the object." },
    { "id": "b", "text": "Circle's, because the object is a Circle", "feedback": "No. That is how overridden methods behave. Fields are never dispatched." },
    { "id": "c", "text": "Neither: the name is ambiguous, so it doesn't compile", "feedback": "No. Circle's field hides Shape's, and the declared type decides which one s.color means." }
  ]
}
```

```lesson-check
{
  "id": "oop-18-kinds",
  "label": "Quick check",
  "question": "Which of these is compile-time polymorphism?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "shape.area() running Circle's override", "feedback": "No. Choosing an override from the object happens at run time." },
    { "id": "b", "text": "Storing a Circle in a List<Shape>", "feedback": "No. That is upcasting, which is what makes run-time polymorphism possible, not a kind of it." },
    { "id": "c", "text": "Two methods named area with different parameters", "feedback": "Correct. That is overloading, and the compiler picks one from the argument types." }
  ]
}
```
