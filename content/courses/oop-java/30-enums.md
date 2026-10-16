---
title: "Enums are full classes"
description: "Each enum constant is one object, made once when the class is initialized. Why that gives enums fields, constructors and per-constant behavior, makes == safe, and makes the safest singleton."
section: "Java's Special Class Forms"
order: 30
---

Say a vending machine takes coins, and you write each coin as a number: `PENNY = 1`, `DIME = 10`. It works until somebody calls `insert(7)`. There is no 7-cent coin, but 7 is an `int`, so the compiler is happy, and the bug turns up days later as a wrong total.

Java's fix is the enum, and it is much more than a list of names. In C, an enum is a set of named integers. In Java, each constant is a real object with its own fields and methods. That one fact answers the enum questions interviewers ask: can enums have constructors, can they extend a class, why is `==` safe on them, and why is an enum the safest singleton?

> [!IDEA]
> Each enum constant is a single object, created once when the enum class is initialized, so an enum can have fields, constructors and per-constant behavior, and `==` always works on it.

## Int constants let any number in

Here is the coin machine with coins as `int` constants, the way Java code was written before enums arrived in Java 5:

```java title="Bad: Any int passes for a coin"
class Coins {
    static final int PENNY = 1;
    static final int NICKEL = 5;
    static final int DIME = 10;
    static final int QUARTER = 25;
}

class VendingMachine {
    long inserted;

    void insert(int coin) {
        inserted += coin;
    }

    void demo() {
        insert(Coins.DIME);
        insert(7);
        insert(Coins.DIME * Coins.QUARTER);
    }
}
```

All three calls compile, because `insert` asks for an `int` and gets one. The type says "some number", not "a coin", so nothing stops a 7-cent coin or a 250-cent one. Printing a coin prints `10`, not `DIME`, and there is no way to ask for the list of all coins.

An enum declares a new type with a fixed set of values. `Coin` below has exactly four, and a method that takes a `Coin` accepts only those four (or `null`). Look at what each constant can tell you about itself:

```java title="Machine.java"
import java.util.Arrays;

public class Machine {
    public static void main(String[] args) {
        VendingMachine machine = new VendingMachine();
        machine.insert(Coin.DIME);
        System.out.println(Coin.DIME + " is at position " + Coin.DIME.ordinal());
        System.out.println(Arrays.toString(Coin.values()));
        System.out.println(Coin.valueOf("QUARTER"));
        Coin.valueOf("dime");
    }
}

enum Coin { PENNY, NICKEL, DIME, QUARTER }

class VendingMachine {
    void insert(Coin coin) {
        System.out.println("inserted " + coin);
    }
}
```

```text title="Output"
inserted DIME
DIME is at position 2
[PENNY, NICKEL, DIME, QUARTER]
QUARTER
Exception in thread "main" java.lang.IllegalArgumentException: No enum constant Coin.dime
```

Now `machine.insert(7)` is a compile error. A constant prints its own name, `ordinal()` gives its position counting from 0, `values()` lists every constant in order, and `valueOf` turns an exact name back into its constant and throws for anything else. Something got lost, though: the `int` version knew that a dime is worth 10 cents.

## Each constant is one object, made once

An enum can have fields, a constructor and methods, just like a class. Each constant passes its constructor arguments in brackets after its name. Here the cents come back, and the constructor prints a line so you can see when it runs:

```java title="Loading.java"
public class Loading {
    public static void main(String[] args) {
        System.out.println("main starts");
        Coin dime = Coin.DIME;
        System.out.println("got " + dime + ", worth " + dime.cents());
        Coin again = Coin.valueOf("DIME");
        System.out.println(dime == again);
    }
}

enum Coin {
    PENNY(1), NICKEL(5), DIME(10), QUARTER(25);

    private final int cents;

    Coin(int cents) {
        this.cents = cents;
        System.out.println("making " + name());
    }

    int cents() {
        return cents;
    }
}
```

```text title="Output"
main starts
making PENNY
making NICKEL
making DIME
making QUARTER
got DIME, worth 10
true
```

The code only asked for `DIME`, yet all four constants were built, in the order they are written, right after `main starts`. The constants are the enum's static fields, so they are created when the class is initialized, just before its first use ([lesson 08](/learn/oop-java/08-static)). That happens once, so the constructor never runs again, and the second lookup found the same dime. There is no `new` anywhere, and there can't be: `new Coin(3)` fails with "enum classes may not be instantiated".

Here is the same idea in memory. Step through it and watch the class area: `Coin` holds one static field per constant, and each field points at one object on the heap.

```heap-view
{
  "title": "Four constants, four objects, made once",
  "code": [
    "public class Lookup {",
    "    public static void main(String[] args) {",
    "        System.out.println(Coin.DIME);",
    "        Coin a = Coin.DIME;",
    "        Coin b = Coin.valueOf(\"DIME\");",
    "        System.out.println(a == b);",
    "        Coin c = null;",
    "        System.out.println(c == Coin.DIME);",
    "        System.out.println(c.equals(Coin.DIME));",
    "    }",
    "}",
    "",
    "enum Coin {",
    "    PENNY(1), NICKEL(5), DIME(10), QUARTER(25);",
    "",
    "    private final int cents;",
    "",
    "    Coin(int cents) {",
    "        this.cents = cents;",
    "    }",
    "}"
  ],
  "steps": [
    {
      "line": 3,
      "caption": "Printing Coin.DIME is the first use of Coin, so the class is initialized: all four constants are built, one static field each.",
      "stack": [{ "frame": "main", "vars": {} }],
      "statics": [{ "class": "Coin", "fields": { "PENNY": "@penny", "NICKEL": "@nickel", "DIME": "@dime", "QUARTER": "@quarter" } }],
      "heap": [
        { "id": "penny", "class": "Coin", "fields": { "name": "\"PENNY\"", "ordinal": 0, "cents": 1 } },
        { "id": "nickel", "class": "Coin", "fields": { "name": "\"NICKEL\"", "ordinal": 1, "cents": 5 } },
        { "id": "dime", "class": "Coin", "fields": { "name": "\"DIME\"", "ordinal": 2, "cents": 10 } },
        { "id": "quarter", "class": "Coin", "fields": { "name": "\"QUARTER\"", "ordinal": 3, "cents": 25 } }
      ],
      "out": ["DIME"]
    },
    {
      "line": 4,
      "caption": "a copies the arrow stored in Coin.DIME. No Coin is built here, or ever again.",
      "stack": [{ "frame": "main", "vars": { "a": "@dime" } }],
      "statics": [{ "class": "Coin", "fields": { "PENNY": "@penny", "NICKEL": "@nickel", "DIME": "@dime", "QUARTER": "@quarter" } }],
      "heap": [
        { "id": "penny", "class": "Coin", "fields": { "name": "\"PENNY\"", "ordinal": 0, "cents": 1 } },
        { "id": "nickel", "class": "Coin", "fields": { "name": "\"NICKEL\"", "ordinal": 1, "cents": 5 } },
        { "id": "dime", "class": "Coin", "fields": { "name": "\"DIME\"", "ordinal": 2, "cents": 10 } },
        { "id": "quarter", "class": "Coin", "fields": { "name": "\"QUARTER\"", "ordinal": 3, "cents": 25 } }
      ]
    },
    {
      "line": 5,
      "caption": "valueOf looks the name up and returns the existing DIME. b gets the same arrow, not a copy.",
      "stack": [{ "frame": "main", "vars": { "a": "@dime", "b": "@dime" } }],
      "statics": [{ "class": "Coin", "fields": { "PENNY": "@penny", "NICKEL": "@nickel", "DIME": "@dime", "QUARTER": "@quarter" } }],
      "heap": [
        { "id": "penny", "class": "Coin", "fields": { "name": "\"PENNY\"", "ordinal": 0, "cents": 1 } },
        { "id": "nickel", "class": "Coin", "fields": { "name": "\"NICKEL\"", "ordinal": 1, "cents": 5 } },
        { "id": "dime", "class": "Coin", "fields": { "name": "\"DIME\"", "ordinal": 2, "cents": 10 } },
        { "id": "quarter", "class": "Coin", "fields": { "name": "\"QUARTER\"", "ordinal": 3, "cents": 25 } }
      ]
    },
    {
      "line": 6,
      "caption": "== asks whether two arrows lead to the same object. There is only one DIME, so the answer is always true.",
      "stack": [{ "frame": "main", "vars": { "a": "@dime", "b": "@dime" } }],
      "statics": [{ "class": "Coin", "fields": { "PENNY": "@penny", "NICKEL": "@nickel", "DIME": "@dime", "QUARTER": "@quarter" } }],
      "heap": [
        { "id": "penny", "class": "Coin", "fields": { "name": "\"PENNY\"", "ordinal": 0, "cents": 1 } },
        { "id": "nickel", "class": "Coin", "fields": { "name": "\"NICKEL\"", "ordinal": 1, "cents": 5 } },
        { "id": "dime", "class": "Coin", "fields": { "name": "\"DIME\"", "ordinal": 2, "cents": 10 } },
        { "id": "quarter", "class": "Coin", "fields": { "name": "\"QUARTER\"", "ordinal": 3, "cents": 25 } }
      ],
      "out": ["true"]
    },
    {
      "line": 7,
      "caption": "Like any reference, an enum variable can hold null, an arrow to nothing.",
      "stack": [{ "frame": "main", "vars": { "a": "@dime", "b": "@dime", "c": null } }],
      "statics": [{ "class": "Coin", "fields": { "PENNY": "@penny", "NICKEL": "@nickel", "DIME": "@dime", "QUARTER": "@quarter" } }],
      "heap": [
        { "id": "penny", "class": "Coin", "fields": { "name": "\"PENNY\"", "ordinal": 0, "cents": 1 } },
        { "id": "nickel", "class": "Coin", "fields": { "name": "\"NICKEL\"", "ordinal": 1, "cents": 5 } },
        { "id": "dime", "class": "Coin", "fields": { "name": "\"DIME\"", "ordinal": 2, "cents": 10 } },
        { "id": "quarter", "class": "Coin", "fields": { "name": "\"QUARTER\"", "ordinal": 3, "cents": 25 } }
      ]
    },
    {
      "line": 8,
      "caption": "== only compares the arrows and follows neither, so a null is simply false.",
      "stack": [{ "frame": "main", "vars": { "a": "@dime", "b": "@dime", "c": null } }],
      "statics": [{ "class": "Coin", "fields": { "PENNY": "@penny", "NICKEL": "@nickel", "DIME": "@dime", "QUARTER": "@quarter" } }],
      "heap": [
        { "id": "penny", "class": "Coin", "fields": { "name": "\"PENNY\"", "ordinal": 0, "cents": 1 } },
        { "id": "nickel", "class": "Coin", "fields": { "name": "\"NICKEL\"", "ordinal": 1, "cents": 5 } },
        { "id": "dime", "class": "Coin", "fields": { "name": "\"DIME\"", "ordinal": 2, "cents": 10 } },
        { "id": "quarter", "class": "Coin", "fields": { "name": "\"QUARTER\"", "ordinal": 3, "cents": 25 } }
      ],
      "out": ["false"]
    },
    {
      "line": 9,
      "caption": "equals is a method call, and a method needs an object to run on. c leads nowhere, so Java throws.",
      "stack": [{ "frame": "main", "vars": { "a": "@dime", "b": "@dime", "c": null } }],
      "statics": [{ "class": "Coin", "fields": { "PENNY": "@penny", "NICKEL": "@nickel", "DIME": "@dime", "QUARTER": "@quarter" } }],
      "heap": [
        { "id": "penny", "class": "Coin", "fields": { "name": "\"PENNY\"", "ordinal": 0, "cents": 1 } },
        { "id": "nickel", "class": "Coin", "fields": { "name": "\"NICKEL\"", "ordinal": 1, "cents": 5 } },
        { "id": "dime", "class": "Coin", "fields": { "name": "\"DIME\"", "ordinal": 2, "cents": 10 } },
        { "id": "quarter", "class": "Coin", "fields": { "name": "\"QUARTER\"", "ordinal": 3, "cents": 25 } }
      ],
      "error": "NullPointerException: Cannot invoke \"Coin.equals(Object)\" because \"c\" is null"
    }
  ]
}
```

Each object holds its own `cents`, plus a `name` and an `ordinal` that every enum inherits from `java.lang.Enum`. Because there is exactly one object per constant, `==` is the right way to compare enums, and it never throws on a null. An enum's `equals` does the same identity check, since `Enum` declares it `final`, but it needs an object to be called on.

## The compiler turns an enum into a class

`enum` is a shortcut: the compiler turns `Coin` into an ordinary class. Java can describe a class while the program runs, which is called reflection, so you can ask it what the compiler made:

```java title="Inside.java"
import java.lang.reflect.Modifier;

public class Inside {
    public static void main(String[] args) {
        Class<Coin> type = Coin.class;
        System.out.println(type.getSuperclass());
        System.out.println(Modifier.isFinal(type.getModifiers()));
        System.out.println(type.getDeclaredConstructors()[0]);
        System.out.println(Coin.DIME.compareTo(Coin.PENNY) > 0);
    }
}

enum Coin {
    PENNY(1), NICKEL(5), DIME(10), QUARTER(25);

    private final int cents;

    Coin(int cents) {
        this.cents = cents;
    }

    int cents() {
        return cents;
    }
}
```

```text title="Output"
class java.lang.Enum
true
private Coin(java.lang.String,int,int)
true
```

Line by line: `Coin` extends `java.lang.Enum`, which is where `name()`, `ordinal()` and `compareTo()` come from. It is `final`, so no class can extend it. Its constructor is `private` although the source never said so, and it takes two hidden extra arguments, the constant's name and ordinal, which it hands up to `Enum`. And constants compare by position, so `DIME` sorts after `PENNY`.

The compiler also writes a `public static final Coin` field for each constant and the two static methods you used earlier, `values()` and `valueOf(String)`. A private constructor plus a fixed set of static fields holding instances is how you would hand-write a class with a fixed set of objects. An enum is exactly that class, written for you.

## A constant can carry its own behavior

A field gives each constant its own data. Sometimes each constant needs its own code: a calculator's `PLUS` adds and its `MINUS` subtracts. The first idea is usually a `switch` on `this`:

```java title="Bad: A switch that compiles with a case missing"
enum Operation {
    PLUS, MINUS, TIMES, DIVIDE;

    int apply(int a, int b) {
        switch (this) {
            case PLUS: return a + b;
            case MINUS: return a - b;
            case TIMES: return a * b;
            default: throw new AssertionError("no rule for " + this);
        }
    }
}
```

`DIVIDE` was added later, and nobody updated the `switch`. It still compiles, and the first division throws at run time. The fix is a constant-specific body: declare `apply` as `abstract` in the enum, and give each constant a block after its arguments that implements it.

```java title="Calculator.java"
public class Calculator {
    public static void main(String[] args) {
        for (Operation op : Operation.values()) {
            System.out.println("6 " + op.symbol() + " 3 = " + op.apply(6, 3));
        }
    }
}

enum Operation {
    PLUS("+") {
        int apply(int a, int b) { return a + b; }
    },
    MINUS("-") {
        int apply(int a, int b) { return a - b; }
    },
    TIMES("*") {
        int apply(int a, int b) { return a * b; }
    };

    private final String symbol;

    Operation(String symbol) { this.symbol = symbol; }

    String symbol() { return symbol; }

    abstract int apply(int a, int b);
}
```

```text title="Output"
6 + 3 = 9
6 - 3 = 3
6 * 3 = 18
```

Each body turns its constant into the one object of a small anonymous subclass of `Operation`: a class with no name of its own that overrides `apply`. When `op.apply(6, 3)` runs, Java picks the constant's own version, the same way it picks an override for any object ([lesson 19](/learn/oop-java/19-static-and-dynamic-type)). Because `apply` is abstract, a constant without a body doesn't compile, so the missing case can't happen, and each rule sits right beside its constant. A `switch` expression with no `default` is also checked by the compiler ([lesson 40](/learn/oop-java/40-open-closed)), but it keeps the rules away from the constants.

## An enum can implement interfaces

Every enum already extends `Enum`, and a Java class gets exactly one superclass, so an enum can't extend anything else. It can implement as many interfaces as it likes. That helps when a set of choices is fixed but other code should still be able to add its own. Here the built-in payment methods are an enum, a gift card is an ordinary class, and checkout treats them all as a `Payment`. Switch tabs to see each file:

```java title="Payment.java"
public interface Payment {
    long fee(long amount);
    String label();
}
```

```java title="PaymentMethod.java"
public enum PaymentMethod implements Payment {
    CARD("Card", 2),
    UPI("UPI", 0);

    private final String label;
    private final long percent;

    PaymentMethod(String label, long percent) {
        this.label = label;
        this.percent = percent;
    }

    public long fee(long amount) {
        return amount * percent / 100;
    }

    public String label() {
        return label;
    }
}
```

```java title="GiftCard.java"
public class GiftCard implements Payment {
    public long fee(long amount) {
        return 10;
    }

    public String label() {
        return "Gift card";
    }
}
```

```java title="Checkout.java"
import java.util.List;

public class Checkout {
    public static void main(String[] args) {
        List<Payment> payments =
                List.of(PaymentMethod.CARD, PaymentMethod.UPI, new GiftCard());
        for (Payment payment : payments) {
            long fee = payment.fee(1_000);
            System.out.println(payment.label() + " fee on 1000: " + fee);
        }
    }
}
```

```text title="Output"
Card fee on 1000: 20
UPI fee on 1000: 0
Gift card fee on 1000: 10
```

`Checkout` never asks whether a payment is an enum constant or an object somebody built with `new`. `PaymentMethod.CARD` is an object that implements `Payment`, so it sits in the same list as the gift card. Step through the design to see where each type's parent comes from:

```class-diagram
{
  "title": "One parent, any number of interfaces",
  "types": [
    { "name": "Enum<E>", "kind": "abstract", "at": [0, 0], "members": ["+ final name() : String", "+ final ordinal() : int", "+ final compareTo(E o) : int"] },
    { "name": "Payment", "kind": "interface", "at": [1, 0], "members": ["+ fee(long amount) : long", "+ label() : String"] },
    { "name": "Checkout", "at": [2, 0], "members": ["+ static main(String[] args) : void"] },
    { "name": "PaymentMethod", "kind": "enum", "at": [0, 1], "members": ["CARD", "UPI", "- percent : long", "+ fee(long amount) : long", "+ label() : String", "+ static values() : PaymentMethod[]"] },
    { "name": "GiftCard", "at": [1, 1], "members": ["+ fee(long amount) : long", "+ label() : String"] }
  ],
  "relations": [
    { "from": "PaymentMethod", "to": "Enum<E>", "type": "extends" },
    { "from": "PaymentMethod", "to": "Payment", "type": "implements" },
    { "from": "GiftCard", "to": "Payment", "type": "implements" },
    { "from": "Checkout", "to": "Payment", "type": "dependency", "label": "uses" }
  ],
  "steps": [
    {
      "show": ["Enum<E>", "PaymentMethod"],
      "focus": ["PaymentMethod->Enum<E>"],
      "caption": "Every enum extends java.lang.Enum, which supplies name(), ordinal() and compareTo(). That fills its one superclass slot."
    },
    {
      "show": ["Enum<E>", "PaymentMethod", "Payment"],
      "focus": ["PaymentMethod->Payment"],
      "caption": "Interfaces are still open. PaymentMethod implements Payment, so CARD and UPI are Payment objects."
    },
    {
      "show": ["Enum<E>", "PaymentMethod", "Payment", "GiftCard", "Checkout"],
      "focus": ["GiftCard", "Checkout->Payment"],
      "caption": "Checkout depends only on Payment. The fixed choices live in the enum, and GiftCard joins as an ordinary class."
    }
  ]
}
```

The interface is the type everyone codes against, and the enum is one way to fill it ([lesson 23](/learn/oop-java/23-interfaces)).

## EnumMap does the ordinal work for you

`ordinal()` looks handy as an array index, or as a number to store in a database. Both break the day someone adds a constant in the middle or reorders them, because every position after the change shifts. The first card below shows the damage.

When you want a value per constant, use `EnumMap`, a map whose keys are one enum's constants. Inside, it is an array indexed by ordinal, so it is smaller and faster than a `HashMap`, and it always lists its keys in the order the constants are declared. Watch the order it prints in:

```java title="Purse.java"
import java.util.EnumMap;
import java.util.Map;

public class Purse {
    public static void main(String[] args) {
        Coin[] coins = { Coin.QUARTER, Coin.PENNY, Coin.QUARTER, Coin.DIME };
        Map<Coin, Integer> count = new EnumMap<>(Coin.class);
        for (Coin coin : coins) {
            count.put(coin, count.getOrDefault(coin, 0) + 1);
        }
        System.out.println(count);

        long total = 0;
        for (Map.Entry<Coin, Integer> entry : count.entrySet()) {
            total += entry.getKey().cents() * entry.getValue();
        }
        System.out.println("total: " + total + " cents");
    }
}

enum Coin {
    PENNY(1), NICKEL(5), DIME(10), QUARTER(25);

    private final int cents;

    Coin(int cents) {
        this.cents = cents;
    }

    int cents() {
        return cents;
    }
}
```

```text title="Output"
{PENNY=1, DIME=1, QUARTER=2}
total: 61 cents
```

A quarter went in first, but the map printed in declaration order, `PENNY` before `DIME` before `QUARTER`. `EnumMap` uses the ordinals so your code never has to, and its partner `EnumSet` stores a set of constants as bits.

> [!TIP]
> To save an enum, store `name()` and read it back with `valueOf`. In JPA that means `@Enumerated(EnumType.STRING)`, because the default, `EnumType.ORDINAL`, stores the position.

## A one-constant enum is the safest singleton

A singleton is a class with exactly one instance ([lesson 45](/learn/oop-java/45-singleton)). The usual way to write one is a private constructor and a static field holding the one object. That has two holes. Reflection can call a private constructor after `setAccessible(true)`. And serialization, which turns an object into bytes to save or send and later reads it back, builds a brand-new object when it reads.

An enum with a single constant closes both, because the JVM guarantees one object per constant. This program attacks a class-based singleton and an enum singleton in the same two ways:

```java title="ClassNumbers.java"
import java.io.Serializable;

public class ClassNumbers implements Serializable {
    public static final ClassNumbers INSTANCE = new ClassNumbers();

    private int last;

    private ClassNumbers() {}

    public int next() {
        return ++last;
    }
}
```

```java title="EnumNumbers.java"
public enum EnumNumbers {
    INSTANCE;

    private int last;

    public int next() {
        return ++last;
    }
}
```

```java title="Attack.java"
import java.io.*;
import java.lang.reflect.Constructor;

public class Attack {
    public static void main(String[] args) throws Exception {
        // 1. Write each singleton out as bytes and read it back.
        System.out.println(copy(ClassNumbers.INSTANCE) == ClassNumbers.INSTANCE);
        System.out.println(copy(EnumNumbers.INSTANCE) == EnumNumbers.INSTANCE);

        // 2. Call each private constructor through reflection.
        Constructor<ClassNumbers> plain = ClassNumbers.class.getDeclaredConstructor();
        plain.setAccessible(true);
        System.out.println(plain.newInstance() == ClassNumbers.INSTANCE);

        Constructor<?> constant = EnumNumbers.class.getDeclaredConstructors()[0];
        constant.setAccessible(true);
        constant.newInstance("SECOND", 1);
    }

    static Object copy(Object object) throws Exception {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        new ObjectOutputStream(bytes).writeObject(object);
        ByteArrayInputStream input = new ByteArrayInputStream(bytes.toByteArray());
        return new ObjectInputStream(input).readObject();
    }
}
```

```text title="Output"
false
true
false
Exception in thread "main" java.lang.IllegalArgumentException: Cannot reflectively create enum objects
```

The class-based singleton fell to both attacks: reading it back gave a second object, and so did its private constructor. The enum held. Serializing an enum constant writes only its name, and reading it back looks that name up, which returns the existing `INSTANCE`. Reflection refuses outright to create enum objects. `Enum` also makes `clone()` final and has it throw, and the JVM initializes a class once, under a lock, so two threads can't race to create two instances.

## Common mistakes

Four traps from interviews and code reviews. Try each one before you reveal the answer.

```predict-output
{
  "title": "Saving the ordinal",
  "question": "Release 1 saved an order's status as its ordinal. Release 2 added PAID. What does the saved row load as?",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        int saved = StatusV1.SHIPPED.ordinal();",
    "        StatusV2 loaded = StatusV2.values()[saved];",
    "        System.out.println(loaded);",
    "    }",
    "}",
    "",
    "enum StatusV1 { PLACED, SHIPPED, DELIVERED }",
    "enum StatusV2 { PLACED, PAID, SHIPPED, DELIVERED }"
  ],
  "options": ["SHIPPED", "PAID", "ArrayIndexOutOfBoundsException"],
  "answer": 1,
  "output": ["PAID"],
  "why": "An ordinal is a position, not part of the constant. Inserting PAID moved SHIPPED from 1 to 2, so every saved 1 now reads as PAID. Save name() instead."
}
```

```predict-output
{
  "title": "A public enum constructor",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(Coin.DIME.cents());",
    "    }",
    "}",
    "",
    "enum Coin {",
    "    PENNY(1), DIME(10);",
    "",
    "    private final int cents;",
    "",
    "    public Coin(int cents) {",
    "        this.cents = cents;",
    "    }",
    "",
    "    int cents() { return cents; }",
    "}"
  ],
  "options": ["Compile error", "10", "IllegalAccessError at run time"],
  "answer": 0,
  "error": "error: modifier public not allowed here",
  "why": "Only the enum itself may create its constants, so its constructor is always private. Writing private is allowed but changes nothing; public or protected doesn't compile."
}
```

```predict-output
{
  "title": "An enum that extends a class",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(Coin.DIME);",
    "    }",
    "}",
    "",
    "class Money {}",
    "",
    "enum Coin extends Money { PENNY, DIME }"
  ],
  "options": ["DIME", "ClassCastException at run time", "Compile error"],
  "answer": 2,
  "error": "error: '{' expected",
  "why": "Every enum already extends java.lang.Enum, and a class has one superclass, so an enum header has no extends clause at all. The parser stops at the word extends. Implement an interface instead."
}
```

```predict-output
{
  "title": "A constant without its body",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(Operation.PLUS.apply(6, 3));",
    "    }",
    "}",
    "",
    "enum Operation {",
    "    PLUS {",
    "        int apply(int a, int b) { return a + b; }",
    "    },",
    "    DIVIDE;",
    "",
    "    abstract int apply(int a, int b);",
    "}"
  ],
  "options": ["9", "9, and DIVIDE would throw AbstractMethodError later", "Compile error"],
  "answer": 2,
  "error": "error: Operation is abstract; cannot be instantiated",
  "why": "Without a body, DIVIDE would be a plain Operation, and Operation has an unwritten method. The compiler refuses, which is why a body per constant is safer than a switch."
}
```

## In the interview

### "Can enums have constructors and methods? Can an enum extend a class?"

Yes to constructors and methods. An enum is a class, and each constant is a `public static final` instance of it, created once when the class is initialized. So it can have fields, a constructor, methods, and a body per constant that overrides an abstract method. The constructor is always private, so only the constants themselves are ever created. It can't extend a class, because every enum already extends `java.lang.Enum` and Java allows one superclass. It can implement any number of interfaces.

**Next they ask:** "Why compare enums with `==` rather than `equals`?" There is exactly one object per constant, so `==` is correct. It is also null-safe and type-checked: `Coin.DIME == "DIME"` doesn't compile, while `Coin.DIME.equals("DIME")` compiles and is quietly false.

### "Why is an enum the safest singleton?"

Because the JVM, not your code, guarantees the single instance. In `enum Registry { INSTANCE }`, the object is created during class initialization, which the JVM runs once and makes thread-safe. The class-based singleton's holes are closed too: reflection refuses to create enum objects, deserializing an enum returns the existing constant instead of a copy, and enums can't be cloned. It is also the shortest version to write.

**Next they ask:** "When would you not use one?" When the singleton has to extend another class, which an enum can't. And like any singleton it is global state, so have it implement an interface and let callers depend on that, so tests can pass in a fake.

## Key takeaways

- An enum is a final class that extends `java.lang.Enum`, and each constant is a `public static final` object of it, created once when the class is initialized.
- Enums can have fields, constructors and methods, and a constant can have its own body that overrides an abstract method. The constructor is always private.
- There is one object per constant, so compare enums with `==`, which is also null-safe.
- An enum can't extend a class, because its one superclass is `Enum`, but it can implement any number of interfaces.
- Never store or index by `ordinal()`. Save `name()`, and use `EnumMap` and `EnumSet` when you need data per constant.
- A single-constant enum is the safest singleton: the JVM makes exactly one, and neither reflection nor serialization can make another.

## Test your knowledge

```lesson-check
{
  "id": "oop-30-how-many-coins",
  "label": "Quick check",
  "question": "Coin has four constants. main runs Coin a = Coin.DIME; Coin b = Coin.DIME; and nothing else. How many Coin objects exist?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "One, the DIME", "feedback": "No. The first use initializes the class, which builds every constant, not only the one you asked for." },
    { "id": "b", "text": "Four", "feedback": "Correct. All four constants are created together when Coin is initialized, and a and b share the one DIME." },
    { "id": "c", "text": "Two, one for each variable", "feedback": "No. Assignment copies the arrow. No code can create a Coin, so a and b point at the same DIME." }
  ]
}
```

```lesson-check
{
  "id": "oop-30-singleton-attacks",
  "label": "Quick check",
  "question": "An enum singleton is attacked twice: its constructor is called through reflection, and it is serialized and read back. How many instances exist afterwards?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "One", "feedback": "Correct. Reflection refuses to create enum objects, and reading an enum back looks up the existing constant by name." },
    { "id": "b", "text": "Two, because reflection made one", "feedback": "No. setAccessible works on a class's private constructor, but newInstance throws for an enum." },
    { "id": "c", "text": "Two, because deserializing made one", "feedback": "No. That happens to a class-based singleton. An enum is saved as its name and read back as the same constant." }
  ]
}
```

```lesson-check
{
  "id": "oop-30-persist-status",
  "label": "Quick check",
  "question": "You store an order's Status enum in a database. Which value should you save?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "status.ordinal()", "feedback": "No. The ordinal is a position, so adding or reordering constants silently changes what old rows mean." },
    { "id": "b", "text": "status.toString()", "feedback": "No. It returns the name by default, but anyone may override toString to print a friendly label, and then valueOf can't read it back." },
    { "id": "c", "text": "status.name()", "feedback": "Correct. name() is final and always matches the constant, and valueOf turns it back into the constant." }
  ]
}
```
