---
title: "Copying objects: shallow and deep"
description: "Why editing a copy can still change the original, what shallow and deep copies look like in memory, and why a copy constructor beats clone()."
section: "What Every Class Must Get Right"
order: 27
---

In [lesson 03](/learn/oop-java/03-references) you made a real copy of a Dog with a copy constructor: `new Dog(rex)` built a second Dog and copied the name across. Here is the same trick on an `Order`, which holds a list of items. A shop copies an order so the customer can try out changes on the copy:

```java
Order copy = new Order(order);
copy.item(0).setQty(5);
System.out.println(order);   // prints [pen x5], 0% off
```

The customer changed the quantity on the copy, and the original changed too. The copy constructor really did build a second Order. What it didn't copy is the list inside it, and that gap is the difference between a shallow copy and a deep copy.

> [!IDEA]
> A shallow copy duplicates the outer object but shares everything it points to, while a deep copy duplicates everything the object owns.

## Assignment makes no copy at all

The examples use two small classes. An `Item` is a product name with a quantity that can change. An `Order` holds a list of items and a discount percentage: `item(0)` returns its first item, and `setDiscount` sets the discount. You'll see their code in the next section.

First, the case from lesson 03: plain assignment. The same six lines appear in all three walk-throughs below, with only line 3 changing, so you can compare them side by side. Step through and count the Orders:

```heap-view
{
  "title": "Assignment: one Order, two names",
  "code": [
    "Order order = new Order();",
    "order.add(new Item(\"pen\", 1));",
    "Order copy = order;",
    "copy.setDiscount(10);",
    "copy.item(0).setQty(5);",
    "System.out.println(order);"
  ],
  "steps": [
    {
      "line": 2,
      "caption": "One Order. Its items field holds an arrow to a list, and the list holds an arrow to the pen.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 0 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } }
      ]
    },
    {
      "line": 3,
      "caption": "Assignment copies the arrow and nothing else. copy and order are two names for one Order.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "copy": "@ord" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 0 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } }
      ]
    },
    {
      "line": 4,
      "caption": "setDiscount follows copy's arrow to the only Order there is.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "copy": "@ord" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 10 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } }
      ]
    },
    {
      "line": 5,
      "caption": "item(0) follows the same arrows down to the pen and changes its quantity.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "copy": "@ord" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 10 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 5 } }
      ]
    },
    {
      "line": 6,
      "caption": "The original shows both changes, because there was never a second Order.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "copy": "@ord" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 10 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 5 } }
      ],
      "out": ["[pen x5], 10% off"]
    }
  ]
}
```

There is one Order the whole time. `copy = order` copied an arrow, so both changes landed on the only Order, and the original prints both. To get a second Order, you have to build one.

## A shallow copy shares what the order points to

A copy constructor takes another object of the same class and copies its fields into the new one. The obvious first version copies each field with `=`, exactly as Dog's did. Here is `Order` with that constructor; switch tabs for `Item.java` and `Shop.java`:

```java title="Order.java"
import java.util.ArrayList;
import java.util.List;

public class Order {
    private final List<Item> items;
    private int discount;

    public Order() {
        this.items = new ArrayList<>();
    }

    public Order(Order other) {
        this.items = other.items;
        this.discount = other.discount;
    }

    public void add(Item item) { items.add(item); }

    public Item item(int i) { return items.get(i); }

    public void setDiscount(int percent) { discount = percent; }

    @Override
    public String toString() {
        return items + ", " + discount + "% off";
    }
}
```

```java title="Item.java"
public class Item {
    private final String name;
    private int qty;

    public Item(String name, int qty) {
        this.name = name;
        this.qty = qty;
    }

    public void setQty(int qty) {
        this.qty = qty;
    }

    @Override
    public String toString() {
        return name + " x" + qty;
    }
}
```

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        Order order = new Order();
        order.add(new Item("pen", 1));
        Order copy = new Order(order);
        copy.setDiscount(10);
        copy.item(0).setQty(5);
        System.out.println("original: " + order);
        System.out.println("copy:     " + copy);
    }
}
```

```text title="Output"
original: [pen x5], 0% off
copy:     [pen x5], 10% off
```

The discount stayed separate: the copy has 10% off and the original still has 0%. The pen's quantity did not. Step through the same lines to see why:

```heap-view
{
  "title": "Shallow copy: two Orders, one list",
  "code": [
    "Order order = new Order();",
    "order.add(new Item(\"pen\", 1));",
    "Order copy = new Order(order);",
    "copy.setDiscount(10);",
    "copy.item(0).setQty(5);",
    "System.out.println(order);"
  ],
  "steps": [
    {
      "line": 2,
      "caption": "One Order, one list, one pen, as before.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 0 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } }
      ]
    },
    {
      "line": 3,
      "caption": "A second Order, with each field copied: the number 0, and the arrow to the same list.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "copy": "@cpy" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 0 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } },
        { "id": "cpy", "class": "Order", "fields": { "items": "@list", "discount": 0 } }
      ]
    },
    {
      "line": 4,
      "caption": "The copy has a discount field of its own, so setting it to 10 leaves the original at 0.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "copy": "@cpy" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 0 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } },
        { "id": "cpy", "class": "Order", "fields": { "items": "@list", "discount": 10 } }
      ]
    },
    {
      "line": 5,
      "caption": "But the copy's items arrow leads to the shared list and the shared pen, so both orders now hold pen x5.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "copy": "@cpy" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 0 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 5 } },
        { "id": "cpy", "class": "Order", "fields": { "items": "@list", "discount": 10 } }
      ]
    },
    {
      "line": 6,
      "caption": "The original kept its discount and lost its quantity. The fields were copied, the objects behind them were not.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "copy": "@cpy" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 0 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 5 } },
        { "id": "cpy", "class": "Order", "fields": { "items": "@list", "discount": 10 } }
      ],
      "out": ["[pen x5], 0% off"]
    }
  ]
}
```

`this.discount = other.discount` copied a number, so the copy has a discount of its own. `this.items = other.items` copied an arrow, so both orders lead to one list and one pen. A new outer object whose fields are copied as they are is called a **shallow copy**: primitives get their own values, references get the same arrows, and everything those arrows point at stays shared.

That makes shallow copies sneaky. Change a field of the copy and the original is fine, so a quick test passes. The bug only shows when someone changes something one level down.

## A deep copy duplicates everything the order owns

To make the copy independent, the constructor has to copy what the fields point at, not just the arrows. Copying the list is a common half-step:

```java title="Bad: A new list, holding the same items"
public Order(Order other) {
    this.items = new ArrayList<>(other.items);
    this.discount = other.discount;
}
```

`new ArrayList<>(other.items)` builds a second list, but fills it with the same arrows. Adding an item to the copy is safe now, but both lists still lead to the same pen, so `setQty` on the copy still changes the original. `List.copyOf` from [lesson 12](/learn/oop-java/12-immutability) behaves the same way: copying a collection copies its arrows, never the objects behind them.

A **deep copy** goes all the way down: a new list, and a new `Item` for every item in it. So `Item` gets a copy constructor too, and `Order`'s calls it once per item. `Shop.java` is the same as before:

```java title="Order.java"
import java.util.ArrayList;
import java.util.List;

public class Order {
    private final List<Item> items;
    private int discount;

    public Order() {
        this.items = new ArrayList<>();
    }

    public Order(Order other) {
        this.items = new ArrayList<>();
        for (Item item : other.items) {
            this.items.add(new Item(item));
        }
        this.discount = other.discount;
    }

    public void add(Item item) { items.add(item); }

    public Item item(int i) { return items.get(i); }

    public void setDiscount(int percent) { discount = percent; }

    @Override
    public String toString() {
        return items + ", " + discount + "% off";
    }
}
```

```java title="Item.java"
public class Item {
    private final String name;
    private int qty;

    public Item(String name, int qty) {
        this.name = name;
        this.qty = qty;
    }

    public Item(Item other) {
        this(other.name, other.qty);
    }

    public void setQty(int qty) {
        this.qty = qty;
    }

    @Override
    public String toString() {
        return name + " x" + qty;
    }
}
```

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        Order order = new Order();
        order.add(new Item("pen", 1));
        Order copy = new Order(order);
        copy.setDiscount(10);
        copy.item(0).setQty(5);
        System.out.println("original: " + order);
        System.out.println("copy:     " + copy);
    }
}
```

```text title="Output"
original: [pen x1], 0% off
copy:     [pen x5], 10% off
```

Now the original keeps its pen at 1. Step through once more and count the objects:

```heap-view
{
  "title": "Deep copy: two Orders, two lists, two pens",
  "code": [
    "Order order = new Order();",
    "order.add(new Item(\"pen\", 1));",
    "Order copy = new Order(order);",
    "copy.setDiscount(10);",
    "copy.item(0).setQty(5);",
    "System.out.println(order);"
  ],
  "steps": [
    {
      "line": 2,
      "caption": "One Order, one list, one pen, as before.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 0 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } }
      ]
    },
    {
      "line": 3,
      "caption": "The deep copy built a new Order, a new list and a new pen. No arrow in the copy leads into the original.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "copy": "@cpy" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 0 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } },
        { "id": "cpy", "class": "Order", "fields": { "items": "@list2", "discount": 0 } },
        { "id": "list2", "class": "ArrayList", "items": ["@pen2"] },
        { "id": "pen2", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } }
      ]
    },
    {
      "line": 4,
      "caption": "setDiscount changes the copy's own field, as it did with the shallow copy.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "copy": "@cpy" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 0 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } },
        { "id": "cpy", "class": "Order", "fields": { "items": "@list2", "discount": 10 } },
        { "id": "list2", "class": "ArrayList", "items": ["@pen2"] },
        { "id": "pen2", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } }
      ]
    },
    {
      "line": 5,
      "caption": "This time item(0) leads to the copy's own pen. The original's pen still says 1.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "copy": "@cpy" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 0 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } },
        { "id": "cpy", "class": "Order", "fields": { "items": "@list2", "discount": 10 } },
        { "id": "list2", "class": "ArrayList", "items": ["@pen2"] },
        { "id": "pen2", "class": "Item", "fields": { "name": "\"pen\"", "qty": 5 } }
      ]
    },
    {
      "line": 6,
      "caption": "The original is untouched. Every change made through copy stayed inside the copy.",
      "stack": [{ "frame": "main", "vars": { "order": "@ord", "copy": "@cpy" } }],
      "heap": [
        { "id": "ord", "class": "Order", "fields": { "items": "@list", "discount": 0 } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "Item", "fields": { "name": "\"pen\"", "qty": 1 } },
        { "id": "cpy", "class": "Order", "fields": { "items": "@list2", "discount": 10 } },
        { "id": "list2", "class": "ArrayList", "items": ["@pen2"] },
        { "id": "pen2", "class": "Item", "fields": { "name": "\"pen\"", "qty": 5 } }
      ],
      "out": ["[pen x1], 0% off"]
    }
  ]
}
```

Two of everything: two Orders, two lists, two pens, and no arrow from the copy into the original's objects. Nothing done through one order can reach the other.

One thing is still shared. `new Item(item)` copied the arrow to the name, so both pens point at one String `"pen"`. That's safe, because a String can never change. A deep copy can stop at immutable objects, which is one more reason to make value classes immutable.

> [!NOTE]
> Deep doesn't mean copying everything you can reach. Copy what the order owns, its items. If an order also pointed at the `Customer` who placed it, the copy should share that customer, or you'd invent a second person. Owning like this is called composition ([lesson 34](/learn/oop-java/34-association-aggregation-composition)).

## clone() makes a shallow copy for you

Java also has a built-in way to copy objects, and interviewers ask about it often. Every class inherits a method `protected Object clone()` from `Object`. When it runs, it first checks that the object's class implements `Cloneable`, and throws `CloneNotSupportedException` if it doesn't. `Cloneable` is an interface with no methods at all. A class implements it only to switch `clone()` on, which makes it a marker interface.

If the check passes, `clone()` creates a new object of the same class and copies every field into it as it is, without running any constructor. That's a shallow copy. To let other classes use it, you override it as `public`, narrow the return type to `Order` (a covariant return, [lesson 15](/learn/oop-java/15-overriding)) and call `super.clone()`. The constructor prints a line so you can count how often it runs:

```java title="Order.java"
import java.util.ArrayList;
import java.util.List;

public class Order implements Cloneable {
    private final List<Item> items = new ArrayList<>();
    private int discount;

    public Order() {
        System.out.println("constructor ran");
    }

    public void add(Item item) { items.add(item); }

    public void setDiscount(int percent) { discount = percent; }

    @Override
    public Order clone() {
        try {
            return (Order) super.clone();
        } catch (CloneNotSupportedException e) {
            throw new AssertionError(e);
        }
    }

    @Override
    public String toString() { return items + ", " + discount + "% off"; }
}
```

```java title="Item.java"
public class Item {
    private final String name;
    private int qty;

    public Item(String name, int qty) {
        this.name = name;
        this.qty = qty;
    }

    public Item(Item other) {
        this(other.name, other.qty);
    }

    public void setQty(int qty) {
        this.qty = qty;
    }

    @Override
    public String toString() {
        return name + " x" + qty;
    }
}
```

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        Order order = new Order();
        order.add(new Item("pen", 1));
        Order copy = order.clone();
        copy.setDiscount(10);
        copy.add(new Item("ink", 1));
        System.out.println("original: " + order);
        System.out.println("copy:     " + copy);
    }
}
```

```text title="Output"
constructor ran
original: [pen x1, ink x1], 0% off
copy:     [pen x1, ink x1], 10% off
```

Two Orders exist, but the constructor ran once, because `clone()` builds its object without one. The clone has its own discount, yet the ink shows up in both orders: the clone's `items` field holds the same arrow as the original's. A clone that shares a mutable list with its original is the classic `clone()` bug.

The `catch` block can never run, since `Order` implements `Cloneable`. It throws an `AssertionError`, the usual way to say "this can't happen".

## Why clone() is a broken design

The fix looks simple: after `super.clone()`, give the copy a new list of copied items. Here is that repair in `Order.java`, with the other two files unchanged:

```java title="Order.java"
import java.util.ArrayList;
import java.util.List;

public class Order implements Cloneable {
    private final List<Item> items = new ArrayList<>();
    private int discount;

    public Order() {
        System.out.println("constructor ran");
    }

    public void add(Item item) { items.add(item); }

    public void setDiscount(int percent) { discount = percent; }

    @Override
    public Order clone() {
        try {
            Order copy = (Order) super.clone();
            copy.items = new ArrayList<>();
            for (Item item : items) copy.items.add(new Item(item));
            return copy;
        } catch (CloneNotSupportedException e) {
            throw new AssertionError(e);
        }
    }

    @Override
    public String toString() { return items + ", " + discount + "% off"; }
}
```

```java title="Item.java"
public class Item {
    private final String name;
    private int qty;

    public Item(String name, int qty) {
        this.name = name;
        this.qty = qty;
    }

    public Item(Item other) {
        this(other.name, other.qty);
    }

    public void setQty(int qty) {
        this.qty = qty;
    }

    @Override
    public String toString() {
        return name + " x" + qty;
    }
}
```

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        Order order = new Order();
        order.add(new Item("pen", 1));
        Order copy = order.clone();
        copy.setDiscount(10);
        copy.add(new Item("ink", 1));
        System.out.println("original: " + order);
        System.out.println("copy:     " + copy);
    }
}
```

```text title="Output"
Order.java:20: error: cannot assign a value to final variable items
            copy.items = new ArrayList<>();
                ^
1 error
```

A `final` field can be set only once, while the object is being constructed. `clone()` never constructs anything, so the repair is an ordinary assignment, and the compiler refuses it. To deep-clone `Order` you'd have to drop `final` from `items` and lose the guarantee that the field never moves ([lesson 17](/learn/oop-java/17-final)).

That is one of four problems, and together they explain why modern Java code rarely uses `clone()`:

1. **`Cloneable` doesn't contain `clone()`.** An interface normally promises methods, but `Cloneable` promises none, and `clone()` stays `protected` in `Object`. Implementing `Cloneable` alone doesn't let another class call it, and you can't write code that clones "anything cloneable".
2. **It's shallow unless every class repairs it.** Each class with a mutable field, and each subclass that adds one, must remember to fix the copy. Forgetting compiles fine and gives you the shared list from the last section.
3. **It throws a checked exception that can't happen.** A checked exception is one the compiler makes you catch or declare ([lesson 28](/learn/oop-java/28-exceptions)), so every override needs the try and catch you saw, even in a class that implements `Cloneable`.
4. **It fights final fields and skips constructors.** The repair can't assign `final` fields, and since no constructor runs, any check a constructor makes is skipped too.

A copy constructor has none of these problems. It's an ordinary constructor, so it can be public, it sets `final` fields, it runs your checks, and it throws nothing you didn't write. Joshua Bloch's *Effective Java* gives the same advice: offer a copy constructor, or a static method such as `Order.copyOf(order)` that does the same job, and leave `clone()` alone.

> [!TIP]
> Arrays are the one place `clone()` is pleasant. An array's `clone()` is public, needs no cast or catch, and copies every slot. For an array of objects those slots are arrows, so the copy is shallow.

## Common mistakes

Each of these compiles, or looks as if it should. Try them before you reveal the answers.

```predict-output
{
  "title": "A cloned Dog and its list",
  "code": [
    "import java.util.*;",
    "",
    "public class Main {",
    "    public static void main(String[] args) throws Exception {",
    "        Dog rex = new Dog();",
    "        rex.tricks.add(\"sit\");",
    "        Dog copy = rex.clone();",
    "        copy.tricks.add(\"roll\");",
    "        System.out.println(rex.tricks);",
    "    }",
    "}",
    "",
    "class Dog implements Cloneable {",
    "    List<String> tricks = new ArrayList<>();",
    "",
    "    public Dog clone() throws CloneNotSupportedException {",
    "        return (Dog) super.clone();",
    "    }",
    "}"
  ],
  "options": ["[sit]", "[sit, roll]", "CloneNotSupportedException"],
  "answer": 1,
  "output": ["[sit, roll]"],
  "why": "super.clone() copied the tricks field as it was: an arrow to the same list. The two dogs share one list, so roll lands in both."
}
```

```predict-output
{
  "title": "A new list of the same items",
  "code": [
    "List<Item> items = new ArrayList<>();",
    "items.add(new Item(\"pen\", 1));",
    "List<Item> copy = new ArrayList<>(items);",
    "copy.add(new Item(\"ink\", 1));",
    "copy.get(0).setQty(5);",
    "System.out.println(items);"
  ],
  "options": ["[pen x1]", "[pen x1, ink x1]", "[pen x5]", "[pen x5, ink x1]"],
  "answer": 2,
  "output": ["[pen x5]"],
  "why": "The copy is a second list holding the same arrows. Adding ink changed only the copy's list, but get(0) leads to the one pen both lists share."
}
```

```predict-output
{
  "title": "Implementing Cloneable and nothing else",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Point p = new Point();",
    "        Object copy = p.clone();",
    "        System.out.println(copy != null);",
    "    }",
    "}",
    "",
    "class Point implements Cloneable {",
    "    int x = 1;",
    "    int y = 2;",
    "}"
  ],
  "options": ["Compile error", "true", "CloneNotSupportedException"],
  "answer": 0,
  "error": "error: clone() has protected access in Object",
  "why": "Cloneable declares no methods. Point still has only Object's protected clone(), which Main can't call. Point must override clone() as public."
}
```

```predict-output
{
  "title": "Overriding clone() without Cloneable",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) throws Exception {",
    "        Point p = new Point();",
    "        Point q = p.clone();",
    "        System.out.println(q.x);",
    "    }",
    "}",
    "",
    "class Point {",
    "    int x = 1;",
    "",
    "    @Override",
    "    public Point clone() throws CloneNotSupportedException {",
    "        return (Point) super.clone();",
    "    }",
    "}"
  ],
  "options": ["1", "Compile error", "CloneNotSupportedException"],
  "answer": 2,
  "error": "CloneNotSupportedException: Point",
  "why": "It compiles, because every class inherits clone(). But Object.clone() checks for Cloneable at run time, and Point doesn't implement it."
}
```

## In the interview

### "What is the difference between a shallow copy and a deep copy?"

A shallow copy is a new object whose fields are copied as they are: primitives by value, references as the same arrows, so it shares every object the original points to. A deep copy also copies what those fields point to, all the way through what the object owns, so the two are independent. For an `Order` holding a list of items, a shallow copy shares the list, and changing an item shows in both orders. A deep copy has its own list of its own items. Immutable parts, like Strings, can stay shared.

**Next they ask:** "When is a shallow copy enough?" When everything it shares is immutable. A shallow copy of a list of Strings is as safe as a deep one, and much cheaper.

### "How does clone() work, and why avoid it?"

`Object.clone()` is protected. If the class implements the marker interface `Cloneable`, it creates an object of the same class and copies every field as it is, without running a constructor; otherwise it throws the checked `CloneNotSupportedException`. So it's shallow, other classes can't call it until you override it as public, and repairing the copy means assigning fields after construction, which `final` fields forbid. I use a copy constructor or a static copy method instead: ordinary code that can set final fields and runs the constructor's checks.

**Next they ask:** "What can clone() do that a copy constructor can't?" Keep the runtime class: cloning through an `Order` reference that points at a subclass object gives you that subclass, while `new Order(order)` always builds a plain `Order`. When you need that, give the base type a `copy()` method that each subclass overrides, which is the Prototype pattern ([lesson 60](/learn/oop-java/60-other-patterns)).

## Key takeaways

- Assignment copies the arrow and makes no copy: both variables reach one object.
- A shallow copy is a new outer object with its fields copied as they are, so it shares every object the original points to.
- A deep copy also copies everything the object owns, such as its list and each item in it. Immutable parts like Strings can stay shared.
- `new ArrayList<>(list)` and `List.copyOf(list)` copy the arrows in a list, not the objects behind them.
- `Object.clone()` is protected and shallow, throws a checked exception, skips constructors and can't repair final fields, so prefer a copy constructor.

## Test your knowledge

```lesson-check
{
  "id": "oop-27-shallow-constructor",
  "label": "Quick check",
  "question": "An Order's copy constructor does this.items = other.items; and then copy.item(0).setQty(5) runs. What happens to the original order?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Nothing. The copy is a separate Order.", "feedback": "No. It is a separate Order, but its items field holds the same arrow, so both orders share the list and its items." },
    { "id": "b", "text": "Its first item now has quantity 5.", "feedback": "Correct. The copy shares the original's list, so setQty changes the one pen both orders hold." },
    { "id": "c", "text": "It throws, because two orders can't share one list.", "feedback": "No. Sharing is perfectly legal, which is why this bug is so quiet." }
  ]
}
```

```lesson-check
{
  "id": "oop-27-copy-the-items",
  "label": "Quick check",
  "question": "Which copy constructor makes an Order's copy independent of the original's items?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "this.items = other.items;", "feedback": "No. That copies the arrow, so both orders share one list." },
    { "id": "b", "text": "this.items = new ArrayList<>(other.items);", "feedback": "No. That is a new list, but it holds the same Item objects, so a change to an item shows in both orders." },
    { "id": "c", "text": "A new list, with new Item(item) added for each item.", "feedback": "Correct. New list, new items: nothing the copy holds can be reached from the original." }
  ]
}
```

```lesson-check
{
  "id": "oop-27-what-clone-does",
  "label": "Quick check",
  "question": "Order implements Cloneable, and its clone() returns (Order) super.clone(). What does the clone get?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "A new Order holding the same values and arrows as the original, made without running a constructor.", "feedback": "Correct. Object.clone() copies every field as it is, so the list is shared and no constructor runs." },
    { "id": "b", "text": "A new Order with its own copies of the list and the items.", "feedback": "No. clone() copies fields as they are, so the list arrow is shared. Deep copying is up to you." },
    { "id": "c", "text": "A new Order built by its no-argument constructor, with the fields copied after.", "feedback": "No. clone() creates the object without running any constructor at all." }
  ]
}
```
