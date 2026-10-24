---
title: "Decorator"
description: "Add extras to an object at run time by wrapping it in objects that share its interface. Why a subclass per mix explodes, how one call travels through the layers, and where java.io does it."
section: "Design Patterns"
order: 50
---

A coffee shop's app sells an espresso for 200 cents. Customers can add milk for 50 cents and sugar for 25, in any mix: milk only, sugar only, both, or milk twice. Next month the shop adds whipped cream and oat milk. Every order is put together at the counter while the program runs, so how should the code represent a coffee whose extras nobody knew in advance?

The first design most people write is a subclass for each mix, and it falls apart within a week. The one that holds up is the Decorator pattern, which interviewers ask about often, partly because Java's own I/O library is built from it.

> [!IDEA]
> A decorator wraps an object in another object with the same interface and adds its own behaviour around each call it passes on, so extras can be stacked in any mix while the program runs.

## A subclass for every mix of extras

Here is the subclass design. Each mix of extras is a class that extends `Espresso` and adds its prices to the parent's:

```java title="Bad: One class for every mix of extras"
interface Coffee {
    long cost();
}

class Espresso implements Coffee {
    public long cost() { return 200; }
}

class EspressoWithMilk extends Espresso {
    public long cost() { return super.cost() + 50; }
}

class EspressoWithSugar extends Espresso {
    public long cost() { return super.cost() + 25; }
}

class EspressoWithMilkAndSugar extends Espresso {
    public long cost() { return super.cost() + 50 + 25; }
}
```

`EspressoWithMilkAndSugar` repeats milk's 50 and sugar's 25, so a new price for milk is an edit in every class that has milk. Each new extra doubles the number of classes, because every mix that exists now comes with or without it: two extras make four drinks (counting the plain one), five extras make 32, and with three base drinks that is 96 classes. Double milk needs a class of its own. And a class is picked when the code is written, while the customer picks at the counter.

One class with flags such as `hasMilk` and `hasSugar` avoids the explosion, but then every new extra edits that class's `cost()`, the kind of change [lesson 40](/learn/oop-java/40-open-closed) teaches you to avoid.

In [lesson 44](/learn/oop-java/44-thinking-in-patterns)'s table, this is "you want to add behaviour at run time, in any mix, without a subclass per mix": a structural problem, because the answer is about how objects are put together.

## A wrapper that is also a coffee

Milk isn't a kind of espresso. It's something you add to whatever coffee you already have. So instead of a class that *is* an espresso with milk, write a class that *holds* a coffee and adds milk to it. Switch to `Milk.java` and look at its field and its `cost()`:

```java title="Coffee.java"
public interface Coffee {
    long cost();            // in cents
    String description();
}
```

```java title="Espresso.java"
public class Espresso implements Coffee {
    public long cost() {
        return 200;
    }

    public String description() {
        return "Espresso";
    }
}
```

```java title="Milk.java"
public class Milk implements Coffee {
    private final Coffee inner;     // the coffee this one wraps

    public Milk(Coffee inner) {
        this.inner = inner;
    }

    public long cost() {
        return inner.cost() + 50;
    }

    public String description() {
        return inner.description() + ", milk";
    }
}
```

```java title="Sugar.java"
public class Sugar implements Coffee {
    private final Coffee inner;

    public Sugar(Coffee inner) {
        this.inner = inner;
    }

    public long cost() {
        return inner.cost() + 25;
    }

    public String description() {
        return inner.description() + ", sugar";
    }
}
```

```java title="CoffeeShop.java"
public class CoffeeShop {
    public static void main(String[] args) {
        print(new Milk(new Sugar(new Espresso())));
        print(make());
        print(make("milk", "milk", "sugar"));
    }

    // One layer per extra, in the order the customer asked for them.
    static Coffee make(String... extras) {
        Coffee coffee = new Espresso();
        for (String extra : extras) {
            coffee = switch (extra) {
                case "milk" -> new Milk(coffee);
                case "sugar" -> new Sugar(coffee);
                default -> throw new IllegalArgumentException(extra);
            };
        }
        return coffee;
    }

    static void print(Coffee coffee) {
        System.out.println(coffee.description() + ": " + coffee.cost() + " cents");
    }
}
```

```text title="Output"
Espresso, sugar, milk: 275 cents
Espresso: 200 cents
Espresso, milk, milk, sugar: 325 cents
```

`Milk` does two things at once, and the pattern needs both:

1. **It implements `Coffee`.** A `Milk` object stands for the whole drink so far, the coffee inside it plus milk, so it can go anywhere a `Coffee` can: into `print`, into a `Coffee` variable, or into another wrapper's constructor.
2. **It holds a `Coffee` in its `inner` field**, the coffee it wraps. Its `cost()` asks that coffee for a price and adds 50, and `description()` works the same way.

A class like this is called a decorator, and wrapping an object in one is called decorating it. `Sugar` is a second decorator. The first line of `main` wraps an espresso in sugar, wraps that in milk, and prints 275 cents, with no `EspressoWithMilkAndSugar` anywhere.

This is the composition from [lesson 35](/learn/oop-java/35-composition-over-inheritance): one object holds another in a field and forwards calls to it. `InstrumentedSet` there implemented `Set` and held a `Set`, so it was a decorator too. The Gang of Four gave the parts names that some interviewers use:

| Role | In the coffee shop | Its job |
| --- | --- | --- |
| Component | `Coffee` | the interface every layer shares |
| Concrete component | `Espresso` | the real object at the centre, which wraps nothing |
| Decorator | `Milk`, `Sugar` | implements `Coffee`, holds a `Coffee`, adds one thing |

```class-diagram
{
  "title": "The Decorator pattern in the coffee shop",
  "intro": "Each decorator has two arrows to Coffee: it is a Coffee, and it has a Coffee.",
  "types": [
    { "name": "Coffee", "kind": "interface", "at": [1, 0], "members": ["+ cost() : long", "+ description() : String"] },
    { "name": "Milk", "at": [0, 1], "members": ["- inner : Coffee", "+ cost() : long", "+ description() : String"] },
    { "name": "Espresso", "at": [1, 1], "members": ["+ cost() : long", "+ description() : String"] },
    { "name": "Sugar", "at": [2, 1], "members": ["- inner : Coffee", "+ cost() : long", "+ description() : String"] }
  ],
  "relations": [
    { "from": "Milk", "to": "Coffee", "type": "implements" },
    { "from": "Espresso", "to": "Coffee", "type": "implements" },
    { "from": "Sugar", "to": "Coffee", "type": "implements" },
    { "from": "Milk", "to": "Coffee", "type": "aggregation", "label": "inner" },
    { "from": "Sugar", "to": "Coffee", "type": "aggregation", "label": "inner" }
  ],
  "steps": [
    {
      "show": ["Coffee", "Espresso"],
      "caption": "The component, Coffee, is the interface every layer shares. Espresso, the concrete component, implements it and wraps nothing."
    },
    {
      "show": ["Coffee", "Espresso", "Milk", "Sugar"],
      "focus": ["Milk->Coffee:implements", "Sugar->Coffee:implements"],
      "caption": "Milk and Sugar implement Coffee too, so a wrapped coffee can go anywhere a plain one can."
    },
    {
      "focus": ["Milk->Coffee:aggregation", "Sugar->Coffee:aggregation"],
      "caption": "Each also holds a Coffee in inner, the one it wraps. Any Coffee fits there, including another decorator."
    }
  ]
}
```

> [!NOTE]
> Many diagrams add an abstract `CoffeeDecorator` that holds `inner` and forwards every method, so each real decorator overrides only what it changes. That pays off when the interface has many methods. In java.io, `FilterInputStream` plays this part for `BufferedInputStream` and `DataInputStream`.

## Each wrapper holds the next one

`new Milk(new Sugar(new Espresso()))` runs inside out: the espresso is built first, then the sugar around it, then the milk around that. Here is the same coffee built one wrap per line, which is exactly what `make` does in its loop. Step through and watch the `inner` arrows:

```heap-view
{
  "title": "Wrapping an espresso, one layer at a time",
  "code": [
    "Coffee coffee = new Espresso();",
    "coffee = new Sugar(coffee);",
    "coffee = new Milk(coffee);",
    "System.out.println(coffee.cost());"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "One Espresso. The variable's type is the Coffee interface, so it can later point at any coffee, wrapped or not.",
      "stack": [{ "frame": "main", "vars": { "coffee": "@esp" } }],
      "heap": [{ "id": "esp", "class": "Espresso" }]
    },
    {
      "line": 2,
      "caption": "The right side runs first: the new Sugar keeps the arrow to the Espresso in inner. Then coffee is re-pointed at the Sugar.",
      "stack": [{ "frame": "main", "vars": { "coffee": "@sugar" } }],
      "heap": [
        { "id": "esp", "class": "Espresso" },
        { "id": "sugar", "class": "Sugar", "fields": { "inner": "@esp" } }
      ]
    },
    {
      "line": 3,
      "caption": "The same move again. coffee points at the Milk, and the Espresso is reached only through the chain of inner fields.",
      "stack": [{ "frame": "main", "vars": { "coffee": "@milk" } }],
      "heap": [
        { "id": "esp", "class": "Espresso" },
        { "id": "sugar", "class": "Sugar", "fields": { "inner": "@esp" } },
        { "id": "milk", "class": "Milk", "fields": { "inner": "@sugar" } }
      ]
    },
    {
      "line": 4,
      "caption": "One call on the outer Milk prints the full price. The next picture follows that call through the chain.",
      "stack": [{ "frame": "main", "vars": { "coffee": "@milk" } }],
      "heap": [
        { "id": "esp", "class": "Espresso" },
        { "id": "sugar", "class": "Sugar", "fields": { "inner": "@esp" } },
        { "id": "milk", "class": "Milk", "fields": { "inner": "@sugar" } }
      ],
      "out": ["275"]
    }
  ]
}
```

A decorated coffee isn't one object with extras inside it. It's a chain of separate objects, each holding an arrow to the next, and your variable points at the outermost one. The `Espresso` never learns that it was wrapped: nothing in it changed.

## One call travels in, and the price builds on the way out

Now follow `coffee.cost()` through that chain. Watch the numbers on the return arrows:

```sequence-view
{
  "title": "new Milk(new Sugar(new Espresso())).cost()",
  "participants": [
    { "id": "client", "label": ":Client" },
    { "id": "milk", "label": ":Milk" },
    { "id": "sugar", "label": ":Sugar" },
    { "id": "espresso", "label": ":Espresso" }
  ],
  "steps": [
    { "messages": [{ "from": "client", "to": "milk", "label": "cost()" }], "caption": "The client holds a Coffee and calls cost(). The call lands on the outermost object, the Milk." },
    { "messages": [{ "from": "milk", "to": "sugar", "label": "cost()" }], "caption": "Milk can't price the drink alone, so it asks the coffee in its inner field, which happens to be a Sugar." },
    { "messages": [{ "from": "sugar", "to": "espresso", "label": "cost()" }], "caption": "Sugar does the same. The call keeps moving inward until it reaches an object that wraps nothing." },
    { "messages": [{ "from": "espresso", "to": "sugar", "label": "200", "return": true }], "caption": "The Espresso knows its own price and returns 200." },
    { "messages": [{ "from": "sugar", "to": "milk", "label": "225", "return": true }], "caption": "Sugar adds 25 to what came back and returns 225." },
    { "messages": [{ "from": "milk", "to": "client", "label": "275", "return": true }], "caption": "Milk adds 50. The client gets 275 from one call, without knowing how many layers there were." }
  ]
}
```

Each layer knows only the one coffee in its own field. `Milk` doesn't know whether it holds a `Sugar`, an `Espresso` or ten layers; it asks for a price and adds 50. That's why any decorator can sit on top of any other. `description()` travels the same way, which is why the output read "Espresso, sugar, milk", innermost first. A decorator can also do its part before forwarding, as one that logs every call would.

## Any mix of extras, chosen while the program runs

Look again at `make` in `CoffeeShop.java`. It starts from an espresso and wraps it in one more layer for each extra the customer asked for. The list could come from a screen or a web request. With no extras, `make()` returns the plain espresso, and double milk is `"milk"` twice, so the last order cost 325 cents with no new class.

Whipped cream is one new class, `Cream`, written like `Milk`, plus one `case` in `make`. `Espresso`, `Milk` and `Sugar` are never opened. And because a decorator takes any `Coffee`, the same `Milk` will wrap a `Latte` the day the shop adds one.

| | A subclass per mix | Decorators |
| --- | --- | --- |
| The mix is chosen | when the code is written | while the program runs |
| Classes for n extras | one per combination: 2 to the n, per drink | n, shared by every drink |
| Double milk | one more class | wrap twice |
| Milk's price is written | in every class that has milk | once, in `Milk` |
| Depends on | how `Espresso` is written | only the `Coffee` interface |

## Java's I/O streams are decorators

The JDK's best-known decorators are in `java.io`. Here is the classic line for reading a text file, each layer labelled; the program writes the file first, so it has something to read:

```java title="ReadMenu.java"
import java.io.*;
import java.nio.file.*;

public class ReadMenu {
    public static void main(String[] args) throws IOException {
        Path path = Files.createTempFile("menu", ".txt");
        Files.writeString(path, "Espresso 200\nMilk 50\nSugar 25\n");
        File f = path.toFile();

        try (BufferedReader in = new BufferedReader(   // decorator
                new InputStreamReader(                 // adapter
                    new FileInputStream(f)))) {        // source
            String line;
            while ((line = in.readLine()) != null) {
                System.out.println("menu: " + line);
            }
        }
        Files.delete(path);
    }
}
```

```text title="Output"
menu: Espresso 200
menu: Milk 50
menu: Sugar 25
```

Read the nesting from the inside out:

| Layer | What it does | Takes | Is a | Role |
| --- | --- | --- | --- | --- |
| `new FileInputStream(f)` | reads the file's raw bytes | a file | `InputStream` | the source |
| `new InputStreamReader(...)` | turns bytes into characters | an `InputStream` | `Reader` | adapter |
| `new BufferedReader(...)` | reads ahead in big chunks, adds `readLine()` | a `Reader` | `Reader` | decorator |

The test is the interface. `BufferedReader` takes a `Reader` and is a `Reader`, so it adds behaviour without changing what callers see, and it works on any reader: a file, a network connection, or the `StringReader` in lesson 44's program. Without it, java.io would need a `BufferedFileReader`, a `BufferedStringReader` and so on. `InputStreamReader` takes one interface and offers another, which makes it an adapter ([lesson 49](/learn/oop-java/49-adapter)).

Closing travels through the chain too. The `try` closes only the outer `BufferedReader`, but its `close()` closes the reader it wraps, which closes the file stream, so the file can be deleted.

Other JDK decorators: `BufferedInputStream` wraps any `InputStream`, and `Collections.unmodifiableList` and `synchronizedList` return a `List` that wraps yours and blocks writes or locks every call. In short, an adapter changes the interface, a decorator keeps it and adds behaviour, and a proxy keeps it and controls access; [lesson 52](/learn/oop-java/52-facade-and-the-wrappers) compares all four wrapper patterns.

## What wrapping costs

Wrapping has costs of its own:

- **Many small objects.** A coffee with five extras is six objects, and a stack trace from the centre passes through every layer.
- **Only the outer layer is visible.** `instanceof` and `==` see the outermost wrapper and nothing inside it.
- **Order can matter.** Each layer works on what the layer inside returns, so a discount inside the milk and one outside it differ.
- **Added methods hide behind the interface.** `readLine()` belongs to `BufferedReader`, so a `Reader` variable can't call it.

If the extras are few and never change, a field or two is simpler. Reach for decorators when each object needs its own mix and the list of extras keeps growing.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "instanceof on a wrapped coffee",
  "code": [
    "Coffee coffee = new Sugar(new Milk(new Espresso()));",
    "System.out.println(coffee instanceof Sugar);",
    "System.out.println(coffee instanceof Milk);"
  ],
  "options": ["true, true", "true, false", "false, true"],
  "answer": 1,
  "output": ["true", "false"],
  "why": "instanceof tests the one object the variable points at, the outer Sugar. The Milk is a separate object inside it, reached only through Sugar's private field, so no check on coffee can see it."
}
```

```predict-output
{
  "title": "The same two wrappers, in a different order",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Coffee a = new Milk(new HalfPrice(new Espresso()));",
    "        Coffee b = new HalfPrice(new Milk(new Espresso()));",
    "        System.out.println(a.cost() + \" \" + b.cost());",
    "    }",
    "}",
    "",
    "class HalfPrice implements Coffee {",
    "    private final Coffee inner;",
    "    HalfPrice(Coffee inner) { this.inner = inner; }",
    "    public long cost() { return inner.cost() / 2; }",
    "    public String description() { return inner.description() + \", half price\"; }",
    "}"
  ],
  "options": ["125 125", "150 125", "150 150"],
  "answer": 1,
  "output": ["150 125"],
  "why": "Each layer works on what the layer inside returns. Inside the milk, HalfPrice halves only the espresso: 100 + 50. Outside, it halves everything: 250 / 2."
}
```

```predict-output
{
  "title": "Calling readLine() through a Reader",
  "code": [
    "import java.io.*;",
    "",
    "Reader in = new BufferedReader(new StringReader(\"Rex\\nMax\"));",
    "System.out.println(in.readLine());"
  ],
  "options": ["Rex", "Rex and Max, on two lines", "Compile error"],
  "answer": 2,
  "error": "error: cannot find symbol",
  "why": "The compiler checks a call against the variable's declared type, and Reader has no readLine(). A method a decorator adds is reachable only through a variable of the decorator's own type."
}
```

```predict-output
{
  "title": "A receipt that calls cost() on itself",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Coffee coffee = new Milk(new Espresso());",
    "        System.out.println(coffee.receipt());",
    "    }",
    "}",
    "",
    "interface Coffee { long cost(); String receipt(); }",
    "",
    "class Espresso implements Coffee {",
    "    public long cost() { return 200; }",
    "    public String receipt() { return \"Total: \" + cost(); }",
    "}",
    "",
    "class Milk implements Coffee {",
    "    private final Coffee inner;",
    "    Milk(Coffee inner) { this.inner = inner; }",
    "    public long cost() { return inner.cost() + 50; }",
    "    public String receipt() { return inner.receipt(); }",
    "}"
  ],
  "options": ["Total: 250", "Total: 200", "StackOverflowError"],
  "answer": 1,
  "output": ["Total: 200"],
  "why": "Milk forwards receipt() to the Espresso, where cost() means this.cost() and this is the Espresso. A wrapped object's calls to itself never reach its wrapper: the same fact that fixed lesson 35's counting set."
}
```

## In the interview

### "Decorator vs inheritance?"

Both add behaviour, but inheritance fixes it when the code is written, one subclass per combination, while a decorator adds it at run time by wrapping. A decorator implements the same interface as the object it wraps, holds that object in a field, and adds its work around each call it forwards. With `Milk` and `Sugar` as decorators, `new Milk(new Sugar(new Espresso()))` builds any mix from one class per extra, where subclasses need one per combination. Double milk is wrapping twice, and each decorator works on any `Coffee`, not one parent class.

**Next they ask:** "What does a decorator cost?" Many small objects and longer stack traces, `instanceof` and `==` that see only the outer layer, and results that can depend on the order of wrapping.

### "Where is Decorator in the JDK?"

Java's I/O library is built on it. `BufferedReader` is a `Reader` that wraps any other `Reader` and adds buffering and `readLine()`, and `BufferedInputStream` does the same for byte streams. In `new BufferedReader(new InputStreamReader(new FileInputStream(f)))`, the file stream is the source, `InputStreamReader` is an adapter because it turns an `InputStream` into a `Reader`, and `BufferedReader` is the decorator because it keeps the interface and adds behaviour. `Collections.unmodifiableList` and `synchronizedList` are decorators too, each returning a `List` that wraps yours.

**Next they ask:** "Decorator vs Proxy?" Both share the wrapped object's interface. A decorator adds behaviour, and clients often stack several; a proxy controls access, for example by creating the real object only on first use ([lesson 51](/learn/oop-java/51-proxy)).

> [!INTERVIEW]
> When you sketch the pattern, say its defining sentence: `Milk` is a `Coffee` and has a `Coffee`. Interviewers listen for both halves, because a wrapper that isn't a `Coffee` can't be wrapped again or passed where a coffee goes.

## Key takeaways

- A decorator implements the same interface as the object it wraps, holds that object in a field, and adds behaviour before or after forwarding each call.
- A subclass per mix of extras fixes the mix at compile time and doubles the class count with every new extra; decorators need one class per extra and are stacked at run time.
- A call enters at the outermost wrapper, travels inward to the real object, and each layer adds its part on the way back out.
- A decorated object is a chain of separate objects, so `instanceof` and `==` see only the outer layer, and the order of wrapping can change the result.
- `BufferedReader` is a decorator because it takes a `Reader` and is a `Reader`; `InputStreamReader` is an adapter because it turns an `InputStream` into a `Reader`.

## Test your knowledge

```lesson-check
{
  "id": "oop-50-class-count",
  "label": "Quick check",
  "question": "A drink has 4 extras that can be combined freely, each at most once. How many classes does each design need for that one drink?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "4 subclasses, or 16 decorators", "feedback": "No. It's the other way round: each extra doubles the subclasses, while decorators need one class per extra." },
    { "id": "b", "text": "16 classes, one per combination counting the plain drink, or 4 decorators", "feedback": "Correct. Subclassing needs 2 to the 4 combinations; decorators combine at run time, so one class per extra is enough." },
    { "id": "c", "text": "8 of each, since both designs cover the same mixes", "feedback": "No. Four extras give 2 to the 4, which is 16 combinations, while decorators need just one class per extra." }
  ]
}
```

```lesson-check
{
  "id": "oop-50-two-halves",
  "label": "Quick check",
  "question": "What makes Milk a decorator, rather than just a class that uses a Coffee?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "It extends Espresso and calls super.cost()", "feedback": "No. That is the subclass design, which ties milk to one drink and one mix." },
    { "id": "b", "text": "It holds a Coffee in a field", "feedback": "No. That is only half. Without implementing Coffee, a Milk couldn't be wrapped again or passed where a Coffee is expected." },
    { "id": "c", "text": "It implements Coffee and holds the Coffee it wraps, forwarding each call and adding its part", "feedback": "Correct. Is a Coffee and has a Coffee: both halves are what let wrappers stack." }
  ]
}
```

```lesson-check
{
  "id": "oop-50-io-roles",
  "label": "Quick check",
  "question": "In new BufferedReader(new InputStreamReader(new FileInputStream(f))), why is InputStreamReader an adapter and not a decorator?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "It takes an InputStream but is a Reader, so it changes the interface instead of keeping it", "feedback": "Correct. A decorator takes and returns the same interface, as BufferedReader does with Reader." },
    { "id": "b", "text": "It adds no behaviour of its own", "feedback": "No. It does real work, decoding bytes into characters. What makes it an adapter is that the interface changes." },
    { "id": "c", "text": "Only the outermost wrapper in a chain counts as a decorator", "feedback": "No. A decorator can sit at any depth, as Sugar does inside Milk. The test is whether it keeps the interface." }
  ]
}
```
