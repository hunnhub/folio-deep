---
title: "Nested, inner, local and anonymous classes"
description: "Java lets you declare a class inside another in four ways. A static nested class is just a class with a longer name; an inner class belongs to one outer object and keeps it alive."
section: "Java's Special Class Forms"
order: 32
---

Here is a receipt that remembers more than it should:

```java
Order order = new Order(4_500);
Order.Receipt receipt = order.new Receipt();
order = null;
System.out.println(receipt.text());   // prints Total: 4500
```

`Receipt` has no `total` field, nothing passed it one, and the only variable pointing at the order was just set to `null`. Yet the receipt still prints the total, and the line that made it, `order.new Receipt()`, doesn't look like any `new` you have seen.

Both oddities come from one fact. Java lets you declare a class inside another in four ways, and some of them carry a field you never wrote: a hidden reference from the inner object back to the outer one. That reference explains this output, and a memory leak interviewers like to ask about.

> [!IDEA]
> A static nested class is just a class declared inside another. An inner class belongs to one object of the outer class: each inner object holds a hidden reference to that object, and keeps it alive.

## A static nested class is a class with a longer name

Some classes only make sense next to another one: an order line means nothing without an order, and a linked list's node is no use outside the list. Java lets you declare such a class inside the one it belongs to. The class inside is a nested class, and the class around it is the outer, or enclosing, class.

Mark it `static` and you get the simplest kind, a static nested class. Watch where the first `Line` is created:

```java title="Shop.java"
import java.util.ArrayList;
import java.util.List;

public class Shop {
    public static void main(String[] args) {
        Order.Line pen = new Order.Line("pen", 250);
        Order order = new Order();
        order.add(pen);
        order.add(new Order.Line("ink", 400));
        System.out.println(order.total());
    }
}

class Order {
    private final List<Line> lines = new ArrayList<>();

    void add(Line line) { lines.add(line); }

    long total() {
        long sum = 0;
        for (Line line : lines) sum += line.price;
        return sum;
    }

    static class Line {
        private final String item;
        private final long price;
        Line(String item, long price) { this.item = item; this.price = price; }
    }
}
```

```text title="Output"
650
```

`pen` exists before any `Order` does. A static nested class needs no outer object: it is an ordinary class whose full name is `Order.Line`. Nesting changes only names and access. The name tells readers where the class belongs, and the class may be `private` ([lesson 10](/learn/oop-java/10-access-modifiers)), so a helper only `Order` needs stays hidden from everyone else.

Nesting also opens the `private` wall between the two classes. `total()` reads `line.price` although `price` is private to `Line`, because `private` means "only inside the outermost class", and both classes sit inside it. In the other direction, `Line` may read the private fields of any `Order` it is given.

The JDK is full of these. `Map.Entry`, the type you loop over in `for (Map.Entry<String, Long> e : prices.entrySet())`, is an interface nested in `Map`; nested interfaces, enums and records are always static. And `LinkedList` keeps its nodes in a private static class:

```java
// java.util.LinkedList, simplified
public class LinkedList<E> {
    private static class Node<E> {
        E item;
        Node<E> next;
        Node<E> prev;
    }
}
```

No code outside the list ever sees a node, and a node never needs to reach its list, so it is static.

## An inner class belongs to one outer object

Leave out `static` and the nested class becomes an inner class. Now each of its objects belongs to one particular object of the outer class, and can use that object's fields as if they were its own. Here each `Receipt` reads the total of the order it was made from:

```java title="Receipts.java"
public class Receipts {
    public static void main(String[] args) {
        Order big = new Order(4_500);
        Order small = new Order(900);
        Order.Receipt first = big.new Receipt();
        Order.Receipt second = small.receipt();
        System.out.println(first.text());
        System.out.println(second.text());
    }
}

class Order {
    private final long total;

    Order(long total) { this.total = total; }

    Receipt receipt() { return new Receipt(); }

    class Receipt {
        String text() { return "Total: " + total; }
    }
}
```

```text title="Output"
Total: 4500
Total: 900
```

`big.new Receipt()` reads as "make a Receipt that belongs to `big`". An inner object can't exist without its outer object, so code outside `Order` must name one. Inside `Order`'s own methods, `new Receipt()` is enough, because it means `this.new Receipt()`. That is how `small.receipt()` works, and it is the shape you will usually meet: a class hands out its inner objects through a method.

Inside `Receipt`, `total` is short for `Order.this.total`, where `Order.this` is the outer object. You need the long form only when the inner class has a member of the same name, which hides the outer one.

## The hidden reference back to the outer object

How does a receipt find its order? `order.new Receipt()` passes `order` to the receipt's constructor, which stores it in a field the compiler added, named `this$0`. Step through the puzzle from the top and follow the arrow out of the receipt:

```heap-view
{
  "title": "A receipt keeps its order alive",
  "code": [
    "Order order = new Order(4_500);",
    "Order.Receipt receipt = order.new Receipt();",
    "order = null;",
    "System.out.println(receipt.text());"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "new builds one Order. The variable order holds the only arrow to it.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord" } }],
      "heap": [{ "id": "ord", "class": "Order", "fields": { "total": 4500 } }]
    },
    {
      "line": 2,
      "caption": "The receipt gets a field nobody declared, this$0, holding the order it was made from.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "receipt": "@rec" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "total": 4500 } },
        { "id": "rec", "class": "Order.Receipt", "fields": { "this$0": "@ord" } }
      ]
    },
    {
      "line": 3,
      "caption": "order no longer points at the Order, but the receipt's hidden arrow still does. Nothing turns grey.",
      "stack": [{ "frame": "main", "vars": { "order": null, "receipt": "@rec" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "total": 4500 } },
        { "id": "rec", "class": "Order.Receipt", "fields": { "this$0": "@ord" } }
      ]
    },
    {
      "line": 4,
      "caption": "text() follows this$0 to read total. The Order lives exactly as long as its receipt does.",
      "stack": [{ "frame": "main", "vars": { "order": null, "receipt": "@rec" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "total": 4500 } },
        { "id": "rec", "class": "Order.Receipt", "fields": { "this$0": "@ord" } }
      ],
      "out": ["Total: 4500"]
    }
  ]
}
```

Nothing magic kept the order alive. The garbage collector keeps every object that a path from a GC root reaches, and a running method's local variable is a root ([lesson 09](/learn/oop-java/09-object-lifetime-and-gc)). Here the path runs from `receipt` through `this$0`.

You can see the field for yourself with reflection, Java's way of listing a class's members while the program runs:

```java title="Hidden.java"
public class Hidden {
    public static void main(String[] args) {
        for (var field : Order.Receipt.class.getDeclaredFields()) {
            System.out.println(field);
        }
        for (var constructor : Order.Receipt.class.getDeclaredConstructors()) {
            System.out.println(constructor);
        }
    }
}

class Order {
    private final long total;

    Order(long total) { this.total = total; }

    class Receipt {
        String text() { return "Total: " + total; }
    }
}
```

```text title="Output"
final Order Order$Receipt.this$0
Order$Receipt(Order)
```

A `final` field of type `Order`, and a constructor that takes an `Order`, although `Receipt` declares neither. `Order$Receipt` is the class's name in the compiled code, where each nested class becomes its own class file. A static nested class gets no such field or parameter, which is why `new Order.Line(...)` needed no order.

> [!NOTE]
> Since JDK 18, javac leaves `this$0` out of an inner class that never uses its outer object (the constructor still takes it, but doesn't keep it). Don't build on that: the first edit that reads an outer field brings the field back.

## A long-lived listener keeps its outer object alive

The hidden reference is harmless while the inner object lives about as long as the outer one. Trouble starts when something longer-lived holds the inner object. The classic case is a listener: an object you hand to another part of the program so that it can call you back when something happens.

Here a `Checkout` screen wants to refresh when prices change, so `open()` registers an inner-class listener with `PriceFeed`, which keeps its listeners in a static list. `Runnable` is the JDK's interface for "something to run", with one method, `run()`. Switch through the tabs, then see what `main` does after the screen is closed:

```java title="Order.java"
public class Order {
    private final long total;

    public Order(long total) { this.total = total; }

    public long total() { return total; }
}
```

```java title="Checkout.java"
public class Checkout {
    private final Order order;

    public Checkout(Order order) { this.order = order; }

    public void open() {
        PriceFeed.listeners.add(new Refresh());
    }

    class Refresh implements Runnable {
        public void run() {
            System.out.println("Refreshing checkout, total " + order.total());
        }
    }
}
```

```java title="PriceFeed.java"
import java.util.ArrayList;
import java.util.List;

public class PriceFeed {
    static final List<Runnable> listeners = new ArrayList<>();

    static void pricesChanged() {
        for (Runnable listener : listeners) {
            listener.run();
        }
    }
}
```

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        Checkout checkout = new Checkout(new Order(4_500));
        checkout.open();
        checkout = null;   // the screen is closed
        PriceFeed.pricesChanged();
        System.out.println(PriceFeed.listeners.size() + " listener still held");
    }
}
```

```text title="Output"
Refreshing checkout, total 4500
1 listener still held
```

The program dropped its only variable for the checkout, yet the closed screen still answered. Step through the same lines to see the path that keeps it alive:

```heap-view
{
  "title": "A static list, a listener, and everything behind it",
  "code": [
    "Checkout c = new Checkout(new Order(4_500));",
    "c.open();",
    "c = null;",
    "PriceFeed.pricesChanged();"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "A Checkout and the Order it shows. Only the variable c reaches them.",
      "stack": [{ "frame": "main", "vars": { "c": "@co" } }],
      "heap": [
        { "id": "co", "class": "Checkout", "fields": { "order": "@ord" } },
        { "id": "ord", "class": "Order", "fields": { "total": 4500 } }
      ]
    },
    {
      "line": 2,
      "caption": "open() adds a Refresh to PriceFeed's static list. Being an inner object, it holds a hidden arrow to its Checkout.",
      "stack": [{ "frame": "main", "vars": { "c": "@co" } }],
      "statics": [{ "class": "PriceFeed", "fields": { "listeners": "@list" } }],
      "heap": [
        { "id": "co", "class": "Checkout", "fields": { "order": "@ord" } },
        { "id": "ord", "class": "Order", "fields": { "total": 4500 } },
        { "id": "list", "class": "ArrayList", "items": ["@ref"] },
        { "id": "ref", "class": "Checkout.Refresh", "fields": { "this$0": "@co" } }
      ]
    },
    {
      "line": 3,
      "caption": "The screen's variable is gone, yet nothing turns grey. A static field is a root, and the path runs through the listener.",
      "stack": [{ "frame": "main", "vars": { "c": null } }],
      "statics": [{ "class": "PriceFeed", "fields": { "listeners": "@list" } }],
      "heap": [
        { "id": "co", "class": "Checkout", "fields": { "order": "@ord" } },
        { "id": "ord", "class": "Order", "fields": { "total": 4500 } },
        { "id": "list", "class": "ArrayList", "items": ["@ref"] },
        { "id": "ref", "class": "Checkout.Refresh", "fields": { "this$0": "@co" } }
      ]
    },
    {
      "line": 4,
      "caption": "The feed calls the closed screen, which still works. Every checkout opened this way stays in memory for good.",
      "stack": [{ "frame": "main", "vars": { "c": null } }],
      "statics": [{ "class": "PriceFeed", "fields": { "listeners": "@list" } }],
      "heap": [
        { "id": "co", "class": "Checkout", "fields": { "order": "@ord" } },
        { "id": "ord", "class": "Order", "fields": { "total": 4500 } },
        { "id": "list", "class": "ArrayList", "items": ["@ref"] },
        { "id": "ref", "class": "Checkout.Refresh", "fields": { "this$0": "@co" } }
      ],
      "out": ["Refreshing checkout, total 4500"]
    }
  ]
}
```

The small listener keeps the checkout alive, and the checkout keeps its order and everything else it points at. A real feed lives as long as the program, so every screen that opens and closes adds to a pile that never shrinks.

The fix is to cut the path: whatever registers a listener also takes it back. Only the members of `Checkout` that change are shown:

```java title="Good: The checkout removes its listener when it closes"
private final Runnable refresh = new Refresh();

public void open() { PriceFeed.listeners.add(refresh); }

public void close() { PriceFeed.listeners.remove(refresh); }
```

After `close()`, nothing in the static list reaches the checkout, so once the program drops its own variable, the checkout, its listener and its order become garbage together.

> [!WARNING]
> Nothing in the source shows the arrow from an inner object to its outer one, so this leak is easy to miss. When you hand an inner object to anything long-lived, assume it holds the whole outer object.

## Make a nested class static unless it needs the outer object

Because an inner object drags its outer object along, the safe default is the other kind: make every nested class `static`, and drop the keyword only when each object really works on one outer object. Static nested wins three ways:

1. It can be created on its own, in a test for example.
2. It has no hidden reference, so it can't keep an outer object alive by accident.
3. Everything it depends on is in its own fields, in plain sight.

Inner is right when each object is a view of one outer object and lives no longer than it. `ArrayList`'s iterator is the JDK's example: a private inner class, `Itr`, so each iterator walks the list that made it.

> [!TIP]
> A static nested class keeps its access to the outer class's private members. It just needs an outer object, passed in like any argument, to read them from.

## Local and anonymous classes live inside a method

Two more kinds are declared inside a method. A local class has a name and can be used only in the method that declares it. An anonymous class has no name: `new Comparator<>() { ... }` declares a class that implements `Comparator`, the JDK's interface for deciding which of two objects comes first, and creates an object of it, all in one expression. Here are all four kinds in one program, numbered in the comments. `Shop.java` holds the two that live in `main`:

```java title="Order.java"
import java.util.ArrayList;
import java.util.List;

public class Order {
    private final List<Line> lines = new ArrayList<>();

    void add(String item, long price) { lines.add(new Line(item, price)); }

    List<Line> lines() { return new ArrayList<>(lines); }

    static class Line {                                   // 1. static nested
        final String item;
        final long price;
        Line(String item, long price) { this.item = item; this.price = price; }
        public String toString() { return item; }
    }

    class Receipt {                                       // 2. inner
        String text() { return lines.size() + " lines"; }
    }
}
```

```java title="Shop.java"
import java.util.Comparator;
import java.util.List;

public class Shop {
    public static void main(String[] args) {
        Order order = new Order();
        order.add("pen", 250);
        order.add("ink", 400);
        order.add("cap", 120);
        List<Order.Line> lines = order.lines();

        class ByItem implements Comparator<Order.Line> {          // 3. local
            public int compare(Order.Line a, Order.Line b) {
                return a.item.compareTo(b.item);
            }
        }
        lines.sort(new ByItem());
        System.out.println(lines);

        Comparator<Order.Line> byPrice = new Comparator<>() {    // 4. anonymous
            public int compare(Order.Line a, Order.Line b) {
                return Long.compare(a.price, b.price);
            }
        };
        lines.sort(byPrice);
        System.out.println(lines + ", " + order.new Receipt().text());
        System.out.println(ByItem.class.getName());
        System.out.println(byPrice.getClass().getName());
    }
}
```

```text title="Output"
[cap, ink, pen]
[cap, pen, ink], 3 lines
Shop$1ByItem
Shop$1
```

`ByItem` and the class behind `byPrice` are real classes, and the last two lines print the names the compiler gave them.

Local and anonymous classes are inner classes with two twists. Declared in an instance method they hold the outer `this`, like `Receipt`; in a static method like this `main` there is no outer object, so they hold none. And they can read the method's local variables only if those are effectively final, never changed after being set. The class gets a copy of the value, and a copy only stays true if the variable never changes ([lesson 17](/learn/oop-java/17-final)).

For a one-method interface like `Comparator`, a lambda does the same job in one line: `lines.sort((a, b) -> Long.compare(a.price, b.price))` ([lesson 33](/learn/oop-java/33-lambdas-and-functional-interfaces)). Anonymous classes remain for when you need fields, more than one method, or a subclass of a class.

| Kind | Declared | Created with | Belongs to an outer object? | Typical use |
| --- | --- | --- | --- | --- |
| static nested | `static class Line` in `Order` | `new Order.Line(...)` | never | a helper grouped with its class: `Map.Entry` |
| inner | `class Receipt` in `Order` | `order.new Receipt()` | always | a view of one outer object: an iterator |
| local | in a method body | `new ByItem()`, in that method | in an instance method | a named helper for one method |
| anonymous | in a `new` expression | where it is written | in an instance method | a one-off listener or comparator |

## Common mistakes

```predict-output
{
  "title": "A helper class used from main",
  "code": [
    "public class Main {",
    "    class Helper {",
    "        int two() { return 2; }",
    "    }",
    "",
    "    public static void main(String[] args) {",
    "        System.out.println(new Helper().two());",
    "    }",
    "}"
  ],
  "options": ["2", "Compile error", "NullPointerException"],
  "answer": 1,
  "error": "error: non-static variable this cannot be referenced from a static context",
  "why": "Without static, Helper is an inner class, so new Helper() means this.new Helper(). A static main has no this. Declare static class Helper and it prints 2."
}
```

```predict-output
{
  "title": "Which this?",
  "code": [
    "public class Main {",
    "    public String toString() { return \"outer\"; }",
    "",
    "    void start() {",
    "        Runnable task = new Runnable() {",
    "            public void run() {",
    "                System.out.println(this + \" \" + Main.this);",
    "            }",
    "            public String toString() { return \"task\"; }",
    "        };",
    "        task.run();",
    "    }",
    "",
    "    public static void main(String[] args) {",
    "        new Main().start();",
    "    }",
    "}"
  ],
  "options": ["outer outer", "task outer", "task task"],
  "answer": 1,
  "output": ["task outer"],
  "why": "Inside an anonymous class, this is the anonymous object itself. The outer object is Main.this, reached through the hidden reference. A lambda differs here: its this is the enclosing object."
}
```

```predict-output
{
  "title": "A counter in an anonymous class",
  "code": [
    "int count = 0;",
    "Runnable bump = new Runnable() {",
    "    public void run() { count++; }",
    "};",
    "bump.run();",
    "System.out.println(count);"
  ],
  "options": ["1", "0", "Compile error"],
  "answer": 2,
  "error": "error: local variables referenced from an inner class must be final or effectively final",
  "why": "The anonymous class gets a copy of count, so count++ could never reach main's variable. Java refuses rather than let the two drift apart. A field works, because fields are reached through an object, not copied."
}
```

## In the interview

### "What is the difference between a static nested class and an inner class?"

A static nested class is an ordinary class declared inside another for grouping and access, like `Map.Entry`. It has no link to any outer object, so you create it with `new Order.Line(...)`. An inner class, declared without `static`, belongs to one instance of the outer class: you create it with `order.new Receipt()`, and the compiler gives it a hidden field pointing at that instance, which is how it reads the outer object's fields. That reference keeps the outer object alive, so I make nested classes static unless they need the outer instance.

**Next they ask:** "How can an inner class leak memory?" If something long-lived, like a static listener list, holds an inner object, the hidden reference keeps the outer object and everything it points at reachable. Unregister listeners when you are done, or use a static nested class that holds only what it needs.

### "What is an anonymous class?"

A class with no name, declared and instantiated in one expression, such as `new Comparator<Line>() { ... }`. It extends one class or implements one interface, and the compiler names it something like `Shop$1`. In an instance method it is an inner class, so it holds the enclosing object, and it can read only effectively final locals, because it gets a copy of their values. Since Java 8, a lambda usually replaces it for an interface with one method.

**Next they ask:** "Anonymous class or lambda?" A lambda, unless you need fields, more than one method, or a subclass of a class. And inside an anonymous class `this` is the anonymous object, while inside a lambda it is the enclosing object.

> [!INTERVIEW]
> Use the words precisely. Many candidates call every nested class an inner class, but Java reserves "inner" for the ones without `static`, and that difference is the whole answer.

## Key takeaways

- A static nested class is an ordinary class with a longer name, like `Order.Line`: it needs no outer object and holds no reference to one.
- An inner object belongs to one outer object: you create it with `outer.new Inner()`, and it reaches that object through a hidden reference.
- That reference keeps the outer object alive, so an inner listener held by a static list leaks its outer object and all it points at.
- Local and anonymous classes are inner classes declared in a method, and they can read only effectively final locals.
- Make nested classes static by default, and unregister every listener you register.

## Test your knowledge

```lesson-check
{
  "id": "oop-32-create-from-outside",
  "label": "Quick check",
  "question": "Order has a static nested class Line and an inner class Receipt. Which of these compiles in a different class?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "new Order.Receipt()", "feedback": "No. A Receipt must belong to an Order, and this line names none, so the compiler says an enclosing instance is required." },
    { "id": "b", "text": "new Order.Line(\"pen\", 250)", "feedback": "Correct. A static nested class needs no outer object, so you create it like any class, by its longer name." },
    { "id": "c", "text": "Both of them", "feedback": "No. Only the static one can be created without an Order. The inner one needs order.new Receipt()." }
  ]
}
```

```lesson-check
{
  "id": "oop-32-listener-leak",
  "label": "Quick check",
  "question": "A Checkout adds an inner-class listener to a static list. Then the only variable pointing at the Checkout is set to null. What happens to the Checkout?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "It becomes garbage, because no variable points at it.", "feedback": "No. The collector follows every path from a root, not only variables. The static list reaches the listener, and the listener's hidden field reaches the Checkout." },
    { "id": "b", "text": "The listener in the list becomes null too.", "feedback": "No. Setting a variable to null changes only that variable. The list still holds the listener." },
    { "id": "c", "text": "It stays alive, reached through the list and the listener's hidden reference.", "feedback": "Correct. Until the listener is removed from the list, the Checkout and everything it points at stay reachable." }
  ]
}
```

```lesson-check
{
  "id": "oop-32-when-inner",
  "label": "Quick check",
  "question": "When should a nested class be an inner class rather than a static one?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "When each object works on one particular outer object, like an iterator over its list", "feedback": "Correct. Then the hidden reference is the point, and the inner object lives no longer than its outer one." },
    { "id": "b", "text": "When it needs the outer class's private members", "feedback": "No. A static nested class may use them too. It just needs an outer object passed in to read them from." },
    { "id": "c", "text": "Always, because inner is what you get without a keyword", "feedback": "No. Being what you get without static doesn't make it the safe choice. Static is the safer default, because it carries no hidden reference." }
  ]
}
```
