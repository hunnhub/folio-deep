---
title: "Records: classes that are just data"
description: "A record is a class whose whole meaning is its data. What Java writes for you, how a compact constructor checks the data, and when a plain class is still the right choice."
section: "Java's Special Class Forms"
order: 29
---

Plenty of classes exist only to carry data: a point on a grid, an amount of money, a line on an order, the reply from a web service. For one of them to behave like a value, two objects holding the same data must be equal, print readably and work as keys in a `HashMap`. That takes a constructor, an accessor for each field, `equals`, `hashCode` and `toString`: about thirty lines for a point with two `int`s, and not one of them says anything new.

Those thirty lines also have to change whenever the data does, and nothing checks that they did. Java 16 added records for exactly this kind of class: you write the data once, and Java writes everything else from it.

> [!IDEA]
> A record is a class whose whole meaning is its data: you list the fields once, and Java writes the constructor, accessors, `equals`, `hashCode` and `toString`, with every field `final`.

## A data class written by hand drifts out of date

Here is a `Point` written the classic way. It started with `x` and `y`. Later someone added `z`, updated the constructor and the accessors, and moved on. Read `equals`, `hashCode` and `toString` in `Point.java`, then switch to `Points.java`:

```java title="Point.java"
import java.util.Objects;

public final class Point {
    private final int x;
    private final int y;
    private final int z;

    public Point(int x, int y, int z) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    public int x() { return x; }
    public int y() { return y; }
    public int z() { return z; }

    @Override
    public boolean equals(Object o) {
        return o instanceof Point p && x == p.x && y == p.y;
    }

    @Override
    public int hashCode() { return Objects.hash(x, y); }

    @Override
    public String toString() {
        return "Point[x=" + x + ", y=" + y + "]";
    }
}
```

```java title="Points.java"
import java.util.HashSet;
import java.util.List;

public class Points {
    public static void main(String[] args) {
        Point a = new Point(1, 2, 3);
        Point b = new Point(1, 2, 9);
        System.out.println(a.equals(b));
        System.out.println(a);
        System.out.println(new HashSet<>(List.of(a, b)).size());
    }
}
```

```text title="Output"
true
Point[x=1, y=2]
1
```

Two different points are equal, printing one hides `z`, and a set given both keeps only one. Adding a field meant editing six places, and the edit stopped after three. Nothing in Java ties `equals` to the list of fields, so the compiler had no way to notice.

## A record is declared by its data

Here is the correct two-field `Point`, written by hand and as a record. The pins mark the lines that have to stay in step with the fields:

```code-compare
{
  "title": "The same Point, by hand and as a record",
  "panes": [
    {
      "label": "A class, by hand",
      "tone": "neutral",
      "code": [
        "import java.util.Objects;",
        "",
        "final class Point {",
        "    private final int x;",
        "    private final int y;",
        "",
        "    Point(int x, int y) {",
        "        this.x = x;",
        "        this.y = y;",
        "    }",
        "",
        "    public int x() { return x; }",
        "    public int y() { return y; }",
        "",
        "    @Override",
        "    public boolean equals(Object o) {",
        "        return o instanceof Point p",
        "                && x == p.x && y == p.y;",
        "    }",
        "",
        "    @Override",
        "    public int hashCode() {",
        "        return Objects.hash(x, y);",
        "    }",
        "",
        "    @Override",
        "    public String toString() {",
        "        return \"Point[x=\" + x + \", y=\" + y + \"]\";",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 4, "text": "Each field is declared here, and every method below has to name it again." },
        { "line": 18, "text": "equals must list every field. Forget one and you have the bug from above." },
        { "line": 23, "text": "hashCode must agree with equals, or a HashSet can't find equal points." },
        { "line": 28, "text": "toString lists the fields a third time." }
      ]
    },
    {
      "label": "A record",
      "tone": "good",
      "code": ["record Point(int x, int y) {}"],
      "notes": [
        { "line": 1, "text": "The header names each field once. Everything on the left is generated from it." }
      ]
    }
  ],
  "verdict": "Same members, same behaviour, and one line to change when the data does."
}
```

The record's first line is its header: the keyword `record`, the name, and the components in parentheses. A component is one piece of the record's data, here `int x` and `int y`. The braces after the header hold the body, which may stay empty. Because Java writes the members from the header each time it compiles, a `z` added there reaches `equals`, `hashCode` and `toString` at once, and the drift from the last section can't happen.

## What Java writes for you

Here is the record in use. Watch which comparisons print `true`, and what the last line says `Point`'s parent class is:

```java title="Records.java"
import java.util.HashSet;
import java.util.Set;

public class Records {
    public static void main(String[] args) {
        Point a = new Point(1, 2);
        Point b = new Point(1, 2);
        System.out.println(a.x() + " " + a.y());
        System.out.println(a);
        System.out.println(a.equals(b) + " " + (a == b));

        Set<Point> seen = new HashSet<>();
        seen.add(a);
        System.out.println(seen.contains(b));
        System.out.println(Point.class.getSuperclass());
    }
}

record Point(int x, int y) {}
```

```text title="Output"
1 2
Point[x=1, y=2]
true false
true
class java.lang.Record
```

`a.x()` is an accessor: a method named after its component that returns its value. Notice the name is `x()`, not `getX()`. The generated `equals` compares the components one by one, so `a` and `b` are equal, while `==` still shows two separate objects. `hashCode` is computed from the same components, which is why the set finds `b` when only `a` was added ([lesson 25](/learn/oop-java/25-equals-and-hashcode)). The last line asks Java for `Point`'s parent class, and the answer is a class you never wrote.

The class diagram lists every member Java generated. Step through it to see where that parent class fits:

```class-diagram
{
  "title": "Everything Java writes for record Point(int x, int y)",
  "types": [
    { "name": "java.lang.Record", "kind": "abstract", "at": [0, 0], "members": ["+ abstract equals(Object o) : boolean", "+ abstract hashCode() : int", "+ abstract toString() : String"] },
    { "name": "Point", "kind": "record", "at": [0, 1], "members": ["- final x, y : int", "~ Point(int x, int y)", "+ x() : int", "+ y() : int", "+ equals(Object o) : boolean", "+ hashCode() : int", "+ toString() : String"] }
  ],
  "relations": [
    { "from": "Point", "to": "java.lang.Record", "type": "extends" }
  ],
  "steps": [
    {
      "show": ["Point"],
      "caption": "Every member listed came from the one header line. The ~ marks the constructor package-private, matching the record itself."
    },
    {
      "show": ["java.lang.Record", "Point"],
      "focus": ["Point->java.lang.Record"],
      "caption": "Point also extends java.lang.Record, which declares those three methods abstract. A class gets one superclass, so a record can't extend another."
    }
  ]
}
```

The constructor whose parameters match the header is called the canonical constructor. Two more rules come with the generated code. The fields are `private final`, so a record's data can't change after its constructor runs. And the record class is `final`, so nobody can subclass it and change what `equals` means. The body may add methods, static fields and nested types, but no instance fields: all of a record's data lives in its header.

## A compact constructor checks the data

A record still needs rules. An amount of money can't be negative, and its currency code should be in capitals. A record checks its data in a compact constructor: a constructor with the record's name and no parameter list at all. Here is `Money` from [lesson 12](/learn/oop-java/12-immutability) as a record, counting paise in a `long`. Watch what happens to `"inr"` and to -100:

```java title="Prices.java"
public class Prices {
    public static void main(String[] args) {
        System.out.println(Money.rupees(499));
        System.out.println(new Money(4_000, "inr"));
        System.out.println(new Money(-100, "INR"));
    }
}

record Money(long paise, String currency) {
    Money {
        if (paise < 0) {
            throw new IllegalArgumentException("negative: " + paise);
        }
        currency = currency.toUpperCase();
    }

    static Money rupees(long rupees) {
        return new Money(rupees * 100, "INR");
    }
}
```

```text title="Output"
Money[paise=49900, currency=INR]
Money[paise=4000, currency=INR]
Exception in thread "main" java.lang.IllegalArgumentException: negative: -100
```

A compact constructor gets its parameters for free, named after the components. Its body runs first, and when it finishes, Java assigns each field from the parameter of the same name. So the body can reject bad data by throwing, as the third line shows, or replace a parameter with a cleaned-up value, which is how `"inr"` was stored as `"INR"`. It can't assign the fields itself: `this.paise = paise` in there doesn't compile, because that assignment is Java's job.

`rupees` is a static factory method: a static method that builds an object and returns it, with a name that says what the numbers mean. `Money.rupees(499)` reads better than `new Money(49_900, "INR")`, but it still calls the constructor. Every other way to make a record must too, because any extra constructor you write has to begin with `this(...)`, a chain that ends at the canonical one. So the check runs for every `Money` that will ever exist, and since the fields are final, it holds for each object's whole life.

## Records can implement interfaces

A record is a full class, so it can implement interfaces. Here two shapes are records that implement `Shape`. Click through the files and notice what `Shapes` knows about each one:

```java title="Shape.java"
public interface Shape {
    long area();
}
```

```java title="Square.java"
public record Square(long side) implements Shape {
    public long area() {
        return side * side;
    }
}
```

```java title="Rect.java"
public record Rect(long width, long height) implements Shape {
    public long area() {
        return width * height;
    }
}
```

```java title="Shapes.java"
import java.util.List;

public class Shapes {
    public static void main(String[] args) {
        List<Shape> shapes = List.of(new Square(3), new Rect(2, 5));
        for (Shape shape : shapes) {
            System.out.println(shape + " has area " + shape.area());
        }
    }
}
```

```text title="Output"
Square[side=3] has area 9
Rect[width=2, height=5] has area 10
```

Each record's `area()` reads its own components by name, `side` or `width` and `height`. `Shapes` holds them as plain `Shape` references and calls `area()` without knowing which record it has, the same polymorphism as with any class ([lesson 18](/learn/oop-java/18-polymorphism)). One interface with a few records behind it is the shape that sealed types build on in [lesson 31](/learn/oop-java/31-sealed-types).

What a record can't do is extend a class: its one superclass is `Record`, as the diagram showed. Interfaces have no such limit, so a record may implement as many as it needs.

## A record is only as immutable as its components

A `final` field locks the arrow, not the object at the end of it, as [lesson 12](/learn/oop-java/12-immutability) showed for classes. So a component that holds a mutable `List` leaves the record a hole:

```java title="Bad: The record keeps the caller's list"
import java.util.List;

record Order(List<String> items) {}
```

The canonical constructor stores the arrow it was given. The caller still holds its own arrow to the same `ArrayList`, so anything it adds later shows up inside the order, and the accessor `items()` hands that same list to anyone who asks. A record like this is shallowly immutable: its fields never change, but the objects they point at can.

The fix is a defensive copy in the compact constructor: copy the list before storing it, so the caller keeps no way in. `Shop.java` changes its list after building the order, then tries to add through the accessor:

```java title="Order.java"
import java.util.List;

public record Order(List<String> items) {
    public Order {
        items = List.copyOf(items);
    }
}
```

```java title="Shop.java"
import java.util.ArrayList;
import java.util.List;

public class Shop {
    public static void main(String[] args) {
        List<String> items = new ArrayList<>();
        items.add("pen");
        Order order = new Order(items);
        items.add("laptop");
        System.out.println(order);
        try {
            order.items().add("ink");
        } catch (UnsupportedOperationException e) {
            System.out.println("add refused");
        }
    }
}
```

```text title="Output"
Order[items=[pen]]
add refused
```

`List.copyOf` builds a new list that refuses every change, and the compact constructor stores it instead of the caller's list. The caller's later `add` can't reach the order, and the accessor can safely return the stored list.

> [!NOTE]
> The compact constructor of a `public` record must be `public` too, or it doesn't compile: a record's canonical constructor can't be less visible than the record.

## When a record is the wrong tool

A record promises that its data is the whole story: two records with equal components are interchangeable, and the components are its public face. When that promise is false, write a class. (JPA is the standard Java API for saving objects to a database; Hibernate is its best-known implementation.)

| You are modelling | Why a record doesn't fit | Use instead |
| --- | --- | --- |
| state that changes, like an account's balance | the fields are final, so every deposit would have to build a new account | a class with private fields and methods that check ([lesson 11](/learn/oop-java/11-encapsulation-and-invariants)) |
| a JPA or Hibernate entity | JPA needs a no-argument constructor, a class that isn't final, and fields it can set | a regular class; a record suits query results |
| data you may want to reshape later | every component is public through its accessor, so renaming one breaks every caller | a class that keeps its fields private |
| types that share code through a parent | a record can't extend a class, and no class can extend a record | an abstract class ([lesson 22](/learn/oop-java/22-abstract-classes)) |

> [!TIP]
> Reach for a record first for values: coordinates, money, IDs, map keys, a method that returns two things at once, and DTOs (data transfer objects), the plain bundles of data passed between layers or over the network.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "Calling a getter",
  "code": [
    "Point p = new Point(3, 4);",
    "System.out.println(p.getX());"
  ],
  "options": ["3", "Compile error", "null"],
  "answer": 1,
  "error": "error: cannot find symbol",
  "why": "A record's accessor is named after its component, so it is p.x(). Records drop the getX() naming habit of hand-written classes, so no getX() method exists."
}
```

```predict-output
{
  "title": "A setter-style method",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Point p = new Point(3, 4);",
    "        p.moveRight();",
    "        System.out.println(p);",
    "    }",
    "}",
    "",
    "record Point(int x, int y) {",
    "    void moveRight() { x = x + 1; }",
    "}"
  ],
  "options": ["Point[x=4, y=4]", "Point[x=3, y=4]", "Compile error"],
  "answer": 2,
  "error": "error: cannot assign a value to final variable x",
  "why": "A record's fields are final, even to its own methods. To move a point, return a new one: Point moveRight() { return new Point(x + 1, y); }."
}
```

```predict-output
{
  "title": "Adding through the accessor",
  "code": [
    "import java.util.ArrayList;",
    "import java.util.List;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        List<String> items = new ArrayList<>(List.of(\"pen\"));",
    "        Order order = new Order(items);",
    "        order.items().add(\"laptop\");",
    "        System.out.println(order);",
    "    }",
    "}",
    "",
    "record Order(List<String> items) {}"
  ],
  "options": ["Order[items=[pen]]", "Order[items=[pen, laptop]]", "UnsupportedOperationException"],
  "answer": 1,
  "output": ["Order[items=[pen, laptop]]"],
  "why": "items() returns the field's arrow, which leads to the caller's ArrayList. The final field stops re-pointing, not adding. Copy the list with List.copyOf in a compact constructor."
}
```

```predict-output
{
  "title": "A record with a parent class",
  "code": [
    "abstract class Shape {}",
    "",
    "record Square(long side) extends Shape {}"
  ],
  "question": "Does this compile?",
  "options": ["Yes", "Compile error", "Only if Shape has a no-argument constructor"],
  "answer": 1,
  "error": "error: '{' expected",
  "why": "Every record already extends java.lang.Record, so the header has no slot for extends, and the compiler wants the body's brace there. Make Shape an interface and write implements."
}
```

## In the interview

### "What is a record in Java?"

A record is a class whose whole meaning is its data. I list the components in the header, like `record Point(int x, int y)`, and Java generates private final fields, a canonical constructor, accessors `x()` and `y()`, and `equals`, `hashCode` and `toString` based on every component. The class is final and extends `java.lang.Record`. I can still add methods, static factories and a compact constructor that validates, and a record can implement interfaces. Records arrived in Java 16 and replace most hand-written value classes.

**Next they ask:** "Is a record immutable?" Shallowly. Its fields are final and it has no setters, but a component that points at a mutable object, such as an `ArrayList`, can still change. Copy it in the compact constructor with `List.copyOf`.

### "When would you not use a record?"

When the data isn't the whole story. A record's fields are final and its `equals` compares data, so it fits values like a point or an amount of money, not something with identity and changing state, like an account. JPA entities can't be records, because JPA needs a no-argument constructor, a non-final class and fields it can set. And a record exposes every component through an accessor and can't take part in class inheritance, so hidden fields or a shared parent class call for a regular class.

**Next they ask:** "Can a record extend another class?" No. Every record already extends `java.lang.Record`, and Java allows one superclass. It can implement any number of interfaces.

> [!INTERVIEW]
> In a design round, model values such as `Money`, `Point` or an ID as records and things with a lifecycle, such as an `Account`, as classes, and say why: values are equal when their data is, entities only when they are the same thing.

## Key takeaways

- A record is a class whose whole meaning is its data: from the header, Java writes the fields, the canonical constructor, the accessors, `equals`, `hashCode` and `toString`.
- Accessors are named after their components, `x()` rather than `getX()`, and the generated methods can never drift out of step with the fields.
- A record's fields are `private final`, the class is `final`, and it extends `java.lang.Record`, so it can implement interfaces but never extend a class.
- A compact constructor validates or cleans the data, and every way of building a record runs through it.
- A record is only shallowly immutable: copy mutable components, such as lists, with `List.copyOf`.
- Use a class instead for changing state, identity, JPA entities and shared parent classes.

## Test your knowledge

```lesson-check
{
  "id": "oop-29-generated",
  "label": "Quick check",
  "question": "Which of these does Java not generate for record Point(int x, int y) {}?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "equals and hashCode based on x and y", "feedback": "No. Both are generated from the components, so equal points hash alike." },
    { "id": "b", "text": "The accessors x() and y()", "feedback": "No. Each component gets an accessor named after it." },
    { "id": "c", "text": "The setters setX and setY", "feedback": "Correct. The fields are final, so a record has no setters. A change means a new record." }
  ]
}
```

```lesson-check
{
  "id": "oop-29-compact",
  "label": "Quick check",
  "question": "The compact constructor of record Money(long paise, String currency) runs currency = currency.toUpperCase(); on \"inr\". What does the field hold?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "\"INR\"", "feedback": "Correct. Java assigns the fields from the parameters after the compact body finishes, so the cleaned-up value is stored." },
    { "id": "b", "text": "\"inr\", because only the parameter changed", "feedback": "No. The field is assigned from that parameter after the body runs, so the change is what gets stored." },
    { "id": "c", "text": "Nothing: it doesn't compile, because the fields are final", "feedback": "No. The line assigns the parameter, not the field, which is allowed. Only this.currency = ... would fail." }
  ]
}
```

```lesson-check
{
  "id": "oop-29-fit",
  "label": "Quick check",
  "question": "Which of these is the best fit for a record?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "A bank account with deposit and withdraw", "feedback": "No. Its balance changes and it has an identity, so it needs a class with private fields." },
    { "id": "b", "text": "A latitude and longitude returned by a map lookup", "feedback": "Correct. It is pure data that never changes, and two equal pairs mean the same place." },
    { "id": "c", "text": "A Customer entity saved with JPA", "feedback": "No. JPA needs a no-argument constructor, a non-final class and fields it can set." }
  ]
}
```
