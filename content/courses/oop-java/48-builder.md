---
title: "Builder"
description: "Long constructors hide what each argument means. How a builder collects named choices, checks them once in build() and returns an object that never changes, and when it beats a constructor or factory."
section: "Design Patterns"
order: 48
---

A pizza shop's order screen has this line in it:

```java
Pizza usual = new Pizza(12, true, false, true, null);
```

What did the customer order? Twelve inches, clearly. But which `true` is the cheese, and what does `null` mean? You can't tell without opening `Pizza.java`. And if someone swaps two of those booleans, the compiler can't tell either: the code still compiles, and the kitchen bakes the wrong pizza.

Plenty of objects are like this pizza: an HTTP request, a database connection, a user profile, each with many settings and most of them optional. A constructor that takes every setting is the obvious way to build one, and it breaks in ways the compiler can't catch. The Builder pattern is the standard way out.

> [!IDEA]
> A builder collects an object's settings one named call at a time, then checks them all once in `build()` and creates the finished object, which never changes.

## Telescoping constructors hide what each argument means

Here is how a class like `Pizza` usually grows. It starts with one constructor that takes the size. Then cheese becomes an option, so a second constructor takes the size and a cheese flag. Each new option adds a constructor with one more parameter, and each shorter one fills in a default and hands the work on with `this(...)` ([lesson 07](/learn/oop-java/07-constructors)). The constructors slide out one parameter longer each time, like the sections of a telescope, so this shape is called telescoping constructors. Watch what the order screen gets:

```java title="Pizza.java"
public class Pizza {
    private final int size;
    private final boolean cheese, pepperoni, mushrooms;
    private final String crust;

    public Pizza(int size) { this(size, false); }
    public Pizza(int size, boolean cheese) { this(size, cheese, false); }
    public Pizza(int size, boolean cheese, boolean pepperoni) {
        this(size, cheese, pepperoni, false);
    }
    public Pizza(int size, boolean cheese, boolean pepperoni, boolean mushrooms) {
        this(size, cheese, pepperoni, mushrooms, null);
    }
    public Pizza(int size, boolean cheese, boolean pepperoni, boolean mushrooms,
                 String crust) {
        this.size = size;
        this.cheese = cheese;
        this.pepperoni = pepperoni;
        this.mushrooms = mushrooms;
        this.crust = crust == null ? "classic" : crust;
    }

    public String toString() {
        return size + "-inch " + crust + (cheese ? " +cheese" : "")
                + (pepperoni ? " +pepperoni" : "")
                + (mushrooms ? " +mushrooms" : "");
    }
}
```

```java title="Order.java"
public class Order {
    public static void main(String[] args) {
        // The customer asked for cheese and mushrooms.
        Pizza usual = new Pizza(12, true, true, false);
        System.out.println(usual);

        // A thin crust means passing every topping first.
        Pizza thin = new Pizza(10, false, false, false, "thin");
        System.out.println(thin);
    }
}
```

```text title="Output"
12-inch classic +cheese +pepperoni
10-inch thin
```

The comment says cheese and mushrooms, but the third argument is `pepperoni`. Both are `boolean`, so the swapped call compiles, runs and prints the wrong pizza. That is the first of four costs:

1. **The call doesn't say what it means.** `12, true, true, false` makes sense only next to the constructor's parameter list.
2. **Arguments of the same type swap silently.** The compiler checks types, not meanings, and three of these parameters share a type.
3. **To reach a late option, you pass every early one.** The thin pizza spells out three `false`s just to get to the crust, and `null` is how you say "the usual crust", which only the constructor's code tells you.
4. **Not every combination can have a constructor.** A mushrooms-only constructor would be `Pizza(int, boolean)`, which the cheese one already is, so it can't exist ([lesson 20](/learn/oop-java/20-overloading)).

[Lesson 44](/learn/oop-java/44-thinking-in-patterns)'s map lists this as "a constructor has too many parameters, most of them optional". It's a creational problem, because it is about how an object gets made.

## Setters name the choices but never finish the pizza

The first fix most people reach for is setters: a constructor with no parameters and one `set` method per option, the style known as JavaBeans. Each call now names its choice. Here are three ways to order the same pizza, one tab each. The third is the fix:

```code-compare
{
  "title": "Three ways to order the same pizza",
  "panes": [
    {
      "label": "Telescoping constructor",
      "tone": "bad",
      "code": [
        "Pizza usual = new Pizza(12, true, false, true, null);",
        "Pizza thin = new Pizza(10, false, false, false, \"thin\");"
      ],
      "notes": [
        { "line": 1, "text": "Five values and not one name. Which true is the mushrooms?" },
        { "line": 2, "text": "Three falses, just to reach the crust." }
      ]
    },
    {
      "label": "Setters",
      "tone": "bad",
      "code": [
        "Pizza usual = new Pizza();",
        "usual.setSize(12);",
        "usual.setCheese(true);",
        "usual.setMushrooms(true);"
      ],
      "notes": [
        { "line": 1, "text": "From this line on, a Pizza with no size exists." },
        { "line": 4, "text": "Is the order finished? Nothing in the code says so." }
      ]
    },
    {
      "label": "Builder",
      "tone": "good",
      "code": [
        "Pizza usual = new Pizza.Builder(12)",
        "        .topping(\"cheese\")",
        "        .topping(\"mushrooms\")",
        "        .build();"
      ],
      "notes": [
        { "line": 1, "text": "The required size goes to the builder's constructor. Leave it out and the call doesn't compile." },
        { "line": 2, "text": "Each choice is named. Anything you skip keeps its default, like the classic crust." },
        { "line": 4, "text": "build() checks the whole order, then makes a Pizza that never changes." }
      ]
    }
  ],
  "verdict": "All three make the same pizza. Only the builder names every choice and hands back a finished object."
}
```

Setters fix the names but cost two things. The pizza exists before it's finished: until the last setter runs, `usual` is only part of the order (at first it doesn't even have a size), and any code that gets hold of it can use it anyway. No call marks the order as done, so there's no single moment to check the whole pizza. And the setters are still there afterwards, so the fields can't be `final` and the pizza can never be immutable ([lesson 12](/learn/oop-java/12-immutability)): anyone holding it can change it.

The third tab keeps the names and pays neither cost. That is the Builder pattern: a separate, mutable object, the builder, collects the choices, and its `build()` method checks them all and creates the pizza in one step, with fields that never change.

## The builder is a static nested class

Here is `Pizza` with its builder. Toppings are now a list of names, since each `topping(...)` call names its own. The shop also has one rule: a thin crust holds at most 3 toppings. Look for where that rule is checked:

```java title="Pizza.java"
import java.util.*;

public final class Pizza {
    private final int size;
    private final String crust;
    private final List<String> toppings;

    private Pizza(Builder b) {
        size = b.size;
        crust = b.crust;
        toppings = List.copyOf(b.toppings);
    }

    public String toString() { return size + "-inch " + crust + " " + toppings; }

    public static class Builder {
        private final int size;
        private String crust = "classic";
        private final List<String> toppings = new ArrayList<>();

        public Builder(int size) { this.size = size; }
        public Builder thin() { crust = "thin"; return this; }
        public Builder topping(String t) { toppings.add(t); return this; }
        public Pizza build() {
            if (crust.equals("thin") && toppings.size() > 3)
                throw new IllegalStateException("max 3 toppings on thin crust");
            return new Pizza(this);
        }
    }
}
```

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        Pizza usual = new Pizza.Builder(12)
                .topping("cheese")
                .topping("mushrooms")
                .build();
        System.out.println(usual);

        Pizza.Builder loaded = new Pizza.Builder(10).thin()
                .topping("cheese").topping("olives")
                .topping("onions").topping("peppers");
        try {
            loaded.build();
        } catch (IllegalStateException e) {
            System.out.println("rejected: " + e.getMessage());
        }
    }
}
```

```text title="Output"
12-inch classic [cheese, mushrooms]
rejected: max 3 toppings on thin crust
```

Five details make it work:

1. **Pizza's constructor is private and takes the builder.** The only way to get a pizza is `build()`, so every pizza has passed its checks. The constructor copies each choice into a `final` field.
2. **`Builder` is a static nested class** ([lesson 32](/learn/oop-java/32-nested-and-inner-classes)), so `new Pizza.Builder(12)` needs no pizza to exist first. Being nested also opens the `private` wall between the two: the builder can call Pizza's private constructor, and Pizza can read the builder's private fields.
3. **The required size is the builder's constructor parameter.** You can't make a builder without one, so a forgotten size is a compile error, not a pizza of size 0. Optional choices start with a default, like `"classic"`.
4. **Each option method changes the builder and returns `this`**, so the calls chain ([lesson 05](/learn/oop-java/05-methods-and-this)).
5. **`build()` checks the whole order, once, then makes the pizza.** The thin-crust rule involves two choices that can arrive in either order, so an option method sees only half of it, and checking in both would split one rule across two places. In `build()` every choice is known, and the rule is written once. The loaded pizza was rejected there, and no broken pizza ever existed.

## The builder changes, the pizza never does

The builder is mutable on purpose: every call changes it. The pizza is immutable on purpose. Step through one builder making two pizzas, and watch the lists:

```heap-view
{
  "title": "One mutable builder, two pizzas that never change",
  "code": [
    "Pizza.Builder b = new Pizza.Builder(12);",
    "b.topping(\"cheese\");",
    "Pizza first = b.build();",
    "b.topping(\"olives\");",
    "Pizza second = b.build();",
    "System.out.println(first);"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "new makes a builder, not a pizza. It holds the size, the default crust and an empty list to collect toppings in.",
      "stack": [{ "frame": "main", "vars": { "b": "@bld" } }],
      "heap": [
        { "id": "bld", "class": "Pizza.Builder", "fields": { "size": 12, "crust": "\"classic\"", "toppings": "@blist" } },
        { "id": "blist", "class": "ArrayList", "items": [] }
      ]
    },
    {
      "line": 2,
      "caption": "topping() edits the builder's own list. No Pizza exists yet, so no code can see a half-built one.",
      "stack": [{ "frame": "main", "vars": { "b": "@bld" } }],
      "heap": [
        { "id": "bld", "class": "Pizza.Builder", "fields": { "size": 12, "crust": "\"classic\"", "toppings": "@blist" } },
        { "id": "blist", "class": "ArrayList", "items": ["\"cheese\""] }
      ]
    },
    {
      "line": 3,
      "caption": "build() checked the order, then Pizza's constructor copied each choice. List.copyOf gave the pizza a list of its own.",
      "stack": [{ "frame": "main", "vars": { "b": "@bld", "first": "@p1" } }],
      "heap": [
        { "id": "bld", "class": "Pizza.Builder", "fields": { "size": 12, "crust": "\"classic\"", "toppings": "@blist" } },
        { "id": "blist", "class": "ArrayList", "items": ["\"cheese\""] },
        { "id": "p1", "class": "Pizza", "fields": { "size": 12, "crust": "\"classic\"", "toppings": "@c1" } },
        { "id": "c1", "class": "List12", "items": ["\"cheese\""] }
      ]
    },
    {
      "line": 4,
      "caption": "The builder keeps changing. first doesn't, because its list is a separate object the builder has no arrow to.",
      "stack": [{ "frame": "main", "vars": { "b": "@bld", "first": "@p1" } }],
      "heap": [
        { "id": "bld", "class": "Pizza.Builder", "fields": { "size": 12, "crust": "\"classic\"", "toppings": "@blist" } },
        { "id": "blist", "class": "ArrayList", "items": ["\"cheese\"", "\"olives\""] },
        { "id": "p1", "class": "Pizza", "fields": { "size": 12, "crust": "\"classic\"", "toppings": "@c1" } },
        { "id": "c1", "class": "List12", "items": ["\"cheese\""] }
      ]
    },
    {
      "line": 5,
      "caption": "Each build() makes a new Pizza from the choices so far, so one builder can make many pizzas.",
      "stack": [{ "frame": "main", "vars": { "b": "@bld", "first": "@p1", "second": "@p2" } }],
      "heap": [
        { "id": "bld", "class": "Pizza.Builder", "fields": { "size": 12, "crust": "\"classic\"", "toppings": "@blist" } },
        { "id": "blist", "class": "ArrayList", "items": ["\"cheese\"", "\"olives\""] },
        { "id": "p1", "class": "Pizza", "fields": { "size": 12, "crust": "\"classic\"", "toppings": "@c1" } },
        { "id": "c1", "class": "List12", "items": ["\"cheese\""] },
        { "id": "p2", "class": "Pizza", "fields": { "size": 12, "crust": "\"classic\"", "toppings": "@c2" } },
        { "id": "c2", "class": "List12", "items": ["\"cheese\"", "\"olives\""] }
      ]
    },
    {
      "line": 6,
      "caption": "first still holds only cheese. Nothing the builder did after build() can reach a pizza it already made.",
      "stack": [{ "frame": "main", "vars": { "b": "@bld", "first": "@p1", "second": "@p2" } }],
      "heap": [
        { "id": "bld", "class": "Pizza.Builder", "fields": { "size": 12, "crust": "\"classic\"", "toppings": "@blist" } },
        { "id": "blist", "class": "ArrayList", "items": ["\"cheese\"", "\"olives\""] },
        { "id": "p1", "class": "Pizza", "fields": { "size": 12, "crust": "\"classic\"", "toppings": "@c1" } },
        { "id": "c1", "class": "List12", "items": ["\"cheese\""] },
        { "id": "p2", "class": "Pizza", "fields": { "size": 12, "crust": "\"classic\"", "toppings": "@c2" } },
        { "id": "c2", "class": "List12", "items": ["\"cheese\"", "\"olives\""] }
      ],
      "out": ["12-inch classic [cheese]"]
    }
  ]
}
```

`List12` is the hidden JDK class that `List.copyOf` returns for one or two elements; your code only ever sees a `List` that refuses changes. The crust got no copy: both pizzas share the builder's `"classic"` String, which is safe because a `String` can't change. Only the mutable parts need copying.

The trap is a builder that hands out an object it keeps editing. The plainest version keeps one pizza inside the builder and returns it from every `build()`:

```java title="Bad: build() hands out the pizza it keeps editing"
private final Pizza pizza = new Pizza();

Builder topping(String t) { pizza.toppings.add(t); return this; }
Pizza build() { return pizza; }
```

Every `build()` returns an arrow to the same object, so all the "pizzas" are one pizza, and the next order's toppings land on the last one. It also forces `Pizza` to be mutable, since the builder writes to it after it exists. A subtler version does make a new pizza but stores `b.toppings` without the copy, so the pizza shares the builder's list. The first two cards under Common mistakes run both versions. The rule: `build()` makes a new object every time, and copies every mutable part.

## When a builder is worth it

A builder costs a second class, and every field is written twice. For two or three required values, a constructor reads fine: `new Point(3, 4)` needs no names. A builder earns its place when there are many parameters, most of them optional or several of the same type, and the result should be immutable. A common rule of thumb is four parameters or more.

Nor is a builder a factory, though both are creational. A factory ([lesson 46](/learn/oop-java/46-factory-method)) answers "which class?": the caller gets a `Payment` and never learns whether it's a `Card` or a `Upi`. A builder answers "with which settings?": the caller knows it's getting a `Pizza` and spells out how to make it. The JDK combines the two: `HttpRequest.newBuilder()` is a factory method that hands you a builder.

> [!NOTE]
> At work you rarely write all this by hand. Lombok, a library that generates code while compiling, writes the whole builder from one `@Builder` annotation, called as `Pizza.builder().size(12).crust("thin").build()`. It doesn't know which fields are required, so a forgotten size quietly stays 0. A record ([lesson 29](/learn/oop-java/29-records)) is the short way to write an immutable class, but its constructor takes every component in order and can't be made private, so a record with many components has the long-call problem again. `@Builder` works on records too.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "A builder that returns what it edits",
  "code": [
    "import java.util.*;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Pizza.Builder b = new Pizza.Builder();",
    "        Pizza first = b.topping(\"cheese\").build();",
    "        Pizza second = b.topping(\"olives\").build();",
    "        System.out.println(first.toppings + \" \" + (first == second));",
    "    }",
    "}",
    "",
    "class Pizza {",
    "    final List<String> toppings = new ArrayList<>();",
    "",
    "    static class Builder {",
    "        private final Pizza pizza = new Pizza();",
    "        Builder topping(String t) { pizza.toppings.add(t); return this; }",
    "        Pizza build() { return pizza; }",
    "    }",
    "}"
  ],
  "options": ["[cheese] false", "[cheese, olives] false", "[cheese, olives] true"],
  "answer": 2,
  "output": ["[cheese, olives] true"],
  "why": "build() returns the one Pizza the builder keeps editing, so first and second are the same object, and the olives meant for the second pizza land on the first."
}
```

```predict-output
{
  "title": "A builder that forgets to copy its list",
  "code": [
    "import java.util.*;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Pizza.Builder b = new Pizza.Builder().topping(\"cheese\");",
    "        Pizza first = b.build();",
    "        b.topping(\"olives\");",
    "        System.out.println(first.toppings);",
    "    }",
    "}",
    "",
    "final class Pizza {",
    "    final List<String> toppings;",
    "    private Pizza(Builder b) { toppings = b.toppings; }",
    "    static class Builder {",
    "        private final List<String> toppings = new ArrayList<>();",
    "        Builder topping(String t) { toppings.add(t); return this; }",
    "        Pizza build() { return new Pizza(this); }",
    "    }",
    "}"
  ],
  "options": ["[cheese]", "[cheese, olives]", "UnsupportedOperationException"],
  "answer": 1,
  "output": ["[cheese, olives]"],
  "why": "The pizza stored an arrow to the builder's own list. final locks the arrow, not the list, so the builder's later topping() shows up in a pizza already built."
}
```

```predict-output
{
  "title": "Leaving out the required size",
  "code": [
    "Pizza p = new Pizza.Builder()",
    "        .topping(\"cheese\")",
    "        .build();",
    "System.out.println(p);"
  ],
  "options": ["0-inch classic [cheese]", "IllegalStateException from build()", "Compile error"],
  "answer": 2,
  "error": "error: constructor Builder in class Builder cannot be applied to given types",
  "why": "The size is the builder's constructor parameter, so a builder without one can't be written. A size() setter checked in build() would catch this only when the code runs."
}
```

## In the interview

### "When would you use a Builder instead of a constructor?"

When a class has many parameters, most of them optional, or several of the same type. A call like `new Pizza(12, true, false, true, null)` can't be read, and swapped booleans still compile. A builder names each choice, keeps defaults for the ones you skip, takes required values in its own constructor so the compiler enforces them, and checks the whole object once in `build()`. The product's constructor is private and its fields final, so the result is immutable. For two or three required parameters, a plain constructor is simpler.

**Next they ask:** "Why not just use setters?" Setters leave the object half-built until the last call, with no moment to check it as a whole, and they keep it mutable forever, so it can't be immutable or safely shared.

### "What is the difference between Builder and Factory?"

Both are creational patterns that keep `new` out of the caller, but they answer different questions. A factory decides which class to create, in one call: `Payments.of("card")` returns some `Payment`, and the caller never learns the class. A builder creates one class the caller already knows, whose configuration is complicated, over several calls ending in `build()`. A factory varies the type, and a builder varies the settings. They combine well: `HttpRequest.newBuilder()` is a static factory that returns a builder.

**Next they ask:** "Where does the JDK use builders?" `HttpRequest.newBuilder()`, `Locale.Builder` and `Stream.builder()`. `StringBuilder` follows the same idea: a mutable object collects the pieces, and `toString()` makes the immutable `String` once.

## Key takeaways

- Telescoping constructors make calls unreadable and let arguments of the same type swap silently; setters fix the names but leave the object half-built and mutable.
- A builder is a mutable helper that collects named choices; `build()` checks them all once and creates the immutable product.
- Write the builder as a static nested class, with the product's constructor private, required values in the builder's constructor and defaults for the rest.
- `build()` must make a new object every time and copy every mutable part, or the builder's later changes leak into objects it already handed out.
- Use a builder for many, mostly optional parameters. A factory picks which class to create; a builder configures one class you already know.

## Test your knowledge

```lesson-check
{
  "id": "oop-48-check-in-build",
  "label": "Quick check",
  "question": "Why does the rule \"a thin crust holds at most 3 toppings\" belong in build(), not in thin() or topping()?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Option methods aren't allowed to throw exceptions", "feedback": "No. Any method may throw. The trouble is that an option method can't see the choices that haven't been made yet." },
    { "id": "b", "text": "The options can arrive in any order, and build() is the one moment every choice is known", "feedback": "Correct. A rule about two choices needs both of them, and build() is the first time they are all in." },
    { "id": "c", "text": "build() runs only once per builder, so the check is cheaper there", "feedback": "No. One builder can run build() many times. The reason is what build() can see, not how often it runs." }
  ]
}
```

```lesson-check
{
  "id": "oop-48-required",
  "label": "Quick check",
  "question": "A pizza can't exist without a size. Where should its builder take the size?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "In an option method, size(int), checked for 0 in build()", "feedback": "No. That works, but a forgotten size shows up only when the code runs." },
    { "id": "b", "text": "In a public constructor on Pizza", "feedback": "No. A public constructor lets callers skip the builder and every check in build()." },
    { "id": "c", "text": "As a parameter of the builder's constructor", "feedback": "Correct. A builder can't be created without it, so leaving it out is a compile error." }
  ]
}
```

```lesson-check
{
  "id": "oop-48-vs-factory",
  "label": "Quick check",
  "question": "Checkout needs a Payment, and it must not know whether it gets a Card or a Upi. Which pattern fits?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "A factory, because the choice is which class to create", "feedback": "Correct. A factory picks the class in one call and hands it back as the interface." },
    { "id": "b", "text": "A builder, because it keeps new out of Checkout", "feedback": "No. A builder configures a class the caller already knows. It doesn't hide which class that is." },
    { "id": "c", "text": "A builder with a type() option for the payment kind", "feedback": "No. Choosing the class is a factory's job. A builder's options configure one known class." }
  ]
}
```
