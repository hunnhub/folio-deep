---
title: "Strategy"
description: "Put each interchangeable algorithm behind one interface and pick one at run time. Why an if/else of offers keeps growing, how re-pointing one field changes behaviour, lambdas, and Comparator."
section: "Design Patterns"
order: 54
---

A shop's checkout charges regular prices most of the year. During the festival sale it takes 20 percent off, and members get 10 percent off, up to 1,000 cents. Marketing invents a new offer every few weeks, and a sale starts at midnight while the app is running, so the checkout has to switch rules without a restart.

The first design most people write is an if/else on the offer's name inside `Checkout`, and every new offer means reopening it. The Strategy pattern turns each rule into an object of its own that the checkout plugs in. You have used it already: every `Comparator` you hand to `sort` is a strategy.

> [!IDEA]
> Strategy puts each interchangeable algorithm behind one interface. The object that needs one holds it in a field and calls it, so the choice can change at run time without editing that object.

## An if/else that grows with every offer

Here is that first design. The current offer is a string, and `total` checks it before adding the delivery fee:

```java title="Bad: Every new offer edits Checkout"
class Checkout {
    private static final long DELIVERY = 500;
    private String offer = "regular";

    void setOffer(String offer) {
        this.offer = offer;
    }

    long total(long cents) {
        long price;
        if (offer.equals("festival")) {
            price = cents * 80 / 100;
        } else if (offer.equals("member")) {
            price = cents - Math.min(cents / 10, 1_000);
        } else {
            price = cents;
        }
        return price + DELIVERY;
    }
}
```

It works, and today it's easy to read. The trouble is what happens next:

- **Every new offer edits `total`.** A clearance sale is one more `else if` in a method that is already tested and running, the kind of change [lesson 40](/learn/oop-java/40-open-closed) teaches you to avoid.
- **The rules can't be used on their own.** To test the member cap you have to build a whole `Checkout` and set a string, and an invoice preview that needs the same rule has to copy it.
- **A typo fails silently.** `setOffer("Festival")`, with a capital F, matches no branch and charges full price, with no error anywhere.

Look at what actually varies. It isn't the checkout, only the rule that turns a subtotal into a price. Each rule is an algorithm, a recipe for computing a result, and they are interchangeable: any of them takes a subtotal and returns a price. In [lesson 44](/learn/oop-java/44-thinking-in-patterns)'s table that is "you want to pick one of several interchangeable algorithms at run time", a behavioral problem, because it is about which object does which part of the work.

## Each pricing rule becomes an object

The fix pulls the varying part out of `Checkout`. An interface, `Pricing`, says what every rule can do: turn a subtotal into a price. Each rule becomes a class behind it, and `Checkout` keeps one in a field. Click through the files, and look closely at `Checkout.total`:

```java title="Pricing.java"
public interface Pricing {
    long price(long cents);
}
```

```java title="RegularPricing.java"
public class RegularPricing implements Pricing {
    public long price(long cents) {
        return cents;
    }
}
```

```java title="FestivalPricing.java"
public class FestivalPricing implements Pricing {
    private final long percentOff;

    public FestivalPricing(long percentOff) {
        this.percentOff = percentOff;
    }

    public long price(long cents) {
        return cents * (100 - percentOff) / 100;
    }
}
```

```java title="MemberPricing.java"
public class MemberPricing implements Pricing {
    private static final long MAX_OFF = 1_000;

    public long price(long cents) {
        return cents - Math.min(cents / 10, MAX_OFF);
    }
}
```

```java title="Checkout.java"
public class Checkout {
    private static final long DELIVERY = 500;

    private Pricing pricing;

    public Checkout(Pricing pricing) {
        this.pricing = pricing;
    }

    public void setPricing(Pricing pricing) {
        this.pricing = pricing;
    }

    public long total(long cents) {
        return pricing.price(cents) + DELIVERY;
    }
}
```

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        Checkout checkout = new Checkout(new RegularPricing());
        System.out.println("Regular: " + checkout.total(10_000));

        checkout.setPricing(new FestivalPricing(20));
        System.out.println("Festival: " + checkout.total(10_000));

        checkout.setPricing(new MemberPricing());
        System.out.println("Member: " + checkout.total(10_000));
    }
}
```

```text title="Output"
Regular: 10500
Festival: 8500
Member: 9500
```

`total` calls `pricing.price(cents)` and adds delivery, and it never asks which rule it holds. Java runs the `price` of whichever object the field points at ([lesson 19](/learn/oop-java/19-static-and-dynamic-type)). The festival's 20 percent, once buried in `Checkout`, is now `FestivalPricing`'s own field, and each rule is a small class you can test by calling `price` directly. A misspelt `new FestivalPricng(20)` doesn't compile, where a misspelt string quietly charged full price.

The pattern has names for these parts. The object that uses a strategy is the **context**, here `Checkout`. The interface is the **strategy**, and each class behind it is a **concrete strategy**. The code that decides which one to plug in, here `main`, is the **client**. `Checkout` has a `Pricing` instead of being one, which is composition ([lesson 35](/learn/oop-java/35-composition-over-inheritance)), and receiving it through the constructor is dependency injection ([lesson 43](/learn/oop-java/43-dependency-inversion)).

## Swapping the rule re-points one field

So what did `setPricing` actually do? Step through a shorter `main` and watch the `pricing` field inside the one `Checkout` object:

```heap-view
{
  "title": "One checkout, one field, two pricing rules",
  "code": [
    "Pricing regular = new RegularPricing();",
    "Checkout checkout = new Checkout(regular);",
    "System.out.println(checkout.total(10_000));",
    "checkout.setPricing(new FestivalPricing(20));",
    "System.out.println(checkout.total(10_000));"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "A strategy is an ordinary object. RegularPricing has no fields: all it knows is in its price method.",
      "stack": [{ "frame": "main", "vars": { "regular": "@reg" } }],
      "heap": [{ "id": "reg", "class": "RegularPricing" }]
    },
    {
      "line": 2,
      "caption": "The constructor copies the arrow into the pricing field. Checkout only knows it holds some Pricing.",
      "stack": [{ "frame": "main", "vars": { "regular": "@reg", "checkout": "@co" } }],
      "heap": [
        { "id": "co", "class": "Checkout", "fields": { "pricing": "@reg" } },
        { "id": "reg", "class": "RegularPricing" }
      ]
    },
    {
      "line": 3,
      "caption": "total runs on the checkout and calls pricing.price(cents). The field leads to RegularPricing, so its price runs.",
      "stack": [
        { "frame": "main", "vars": { "regular": "@reg", "checkout": "@co" } },
        { "frame": "total(long cents)", "vars": { "this": "@co", "cents": 10000 } }
      ],
      "heap": [
        { "id": "co", "class": "Checkout", "fields": { "pricing": "@reg" } },
        { "id": "reg", "class": "RegularPricing" }
      ]
    },
    {
      "line": 3,
      "caption": "The full 10000 cents plus 500 for delivery come back, and main prints them.",
      "stack": [{ "frame": "main", "vars": { "regular": "@reg", "checkout": "@co" } }],
      "heap": [
        { "id": "co", "class": "Checkout", "fields": { "pricing": "@reg" } },
        { "id": "reg", "class": "RegularPricing" }
      ],
      "out": ["10500"]
    },
    {
      "line": 4,
      "caption": "setPricing re-points the field at a new FestivalPricing. It is the same Checkout; only the arrow inside it moved.",
      "stack": [{ "frame": "main", "vars": { "regular": "@reg", "checkout": "@co" } }],
      "heap": [
        { "id": "co", "class": "Checkout", "fields": { "pricing": "@fest" } },
        { "id": "reg", "class": "RegularPricing" },
        { "id": "fest", "class": "FestivalPricing", "fields": { "percentOff": 20 } }
      ]
    },
    {
      "line": 5,
      "caption": "The same call reads the same field, which now leads to FestivalPricing, so a different price method runs.",
      "stack": [
        { "frame": "main", "vars": { "regular": "@reg", "checkout": "@co" } },
        { "frame": "total(long cents)", "vars": { "this": "@co", "cents": 10000 } }
      ],
      "heap": [
        { "id": "co", "class": "Checkout", "fields": { "pricing": "@fest" } },
        { "id": "reg", "class": "RegularPricing" },
        { "id": "fest", "class": "FestivalPricing", "fields": { "percentOff": 20 } }
      ]
    },
    {
      "line": 5,
      "caption": "20 percent off plus delivery: 8500. Checkout's code never changed, but its result did.",
      "stack": [{ "frame": "main", "vars": { "regular": "@reg", "checkout": "@co" } }],
      "heap": [
        { "id": "co", "class": "Checkout", "fields": { "pricing": "@fest" } },
        { "id": "reg", "class": "RegularPricing" },
        { "id": "fest", "class": "FestivalPricing", "fields": { "percentOff": 20 } }
      ],
      "out": ["8500"]
    }
  ]
}
```

Because changing the behaviour takes one assignment to a field, a sale can start at midnight while the app keeps running. The `RegularPricing` is still reachable through `regular`, so switching back after the sale is `checkout.setPricing(regular)`.

## A new offer is a new class

Now test the promise from the start: what does the next offer cost? Step through the design as it grows:

```class-diagram
{
  "title": "The roles in Strategy, and what a new offer touches",
  "types": [
    { "name": "Shop", "at": [0, 0], "members": ["+ static main(String[] args) : void"] },
    { "name": "Checkout", "at": [1, 0], "members": ["- pricing : Pricing", "+ setPricing(Pricing pricing) : void", "+ total(long cents) : long"] },
    { "name": "Pricing", "kind": "interface", "at": [2, 0], "members": ["+ price(long cents) : long"] },
    { "name": "RegularPricing", "at": [1, 1], "members": ["+ price(long cents) : long"] },
    { "name": "FestivalPricing", "at": [2, 1], "members": ["- percentOff : long", "+ price(long cents) : long"] },
    { "name": "MemberPricing", "at": [3, 1], "members": ["+ price(long cents) : long"] }
  ],
  "relations": [
    { "from": "Shop", "to": "Checkout", "type": "dependency", "label": "picks the rule" },
    { "from": "Checkout", "to": "Pricing", "type": "association", "label": "pricing" },
    { "from": "RegularPricing", "to": "Pricing", "type": "implements" },
    { "from": "FestivalPricing", "to": "Pricing", "type": "implements" },
    { "from": "MemberPricing", "to": "Pricing", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["Checkout", "Pricing"],
      "caption": "The context, Checkout, holds one strategy in a field and calls price on it. Its only arrow ends at the interface."
    },
    {
      "show": ["Checkout", "Pricing", "RegularPricing", "FestivalPricing"],
      "focus": ["RegularPricing", "FestivalPricing"],
      "caption": "Each rule is a concrete strategy: a class of its own behind Pricing. Neither one knows the other exists."
    },
    {
      "show": ["Checkout", "Pricing", "RegularPricing", "FestivalPricing", "MemberPricing"],
      "focus": ["MemberPricing", "MemberPricing->Pricing"],
      "caption": "The member offer arrives as one new class. No arrow into Checkout changed, so Checkout is never reopened."
    },
    {
      "show": ["Shop", "Checkout", "Pricing", "RegularPricing", "FestivalPricing", "MemberPricing"],
      "focus": ["Shop", "Shop->Checkout"],
      "caption": "The client, Shop, is the one place that names concrete strategies. It builds one and hands it to setPricing."
    }
  ]
}
```

That is the Open/Closed Principle doing its job: the rule that changes often sits behind an interface, so a new offer is an addition, not surgery. The cost is a class per rule, plus a client that must know the concrete classes to pick one. Keep that knowledge in one place, such as startup code or a factory ([lesson 46](/learn/oop-java/46-factory-method)).

## A one-line strategy can be a lambda

`Pricing` has exactly one abstract method, so it is a functional interface, and any rule short enough can be written as a lambda ([lesson 33](/learn/oop-java/33-lambdas-and-functional-interfaces)). Here are the same three offers, each written right where it's used. The only change to `Pricing` is `@FunctionalInterface`, which makes the compiler reject a second abstract method:

```java title="Offers.java"
public class Offers {
    public static void main(String[] args) {
        Checkout checkout = new Checkout(cents -> cents);
        System.out.println("Regular: " + checkout.total(10_000));

        checkout.setPricing(cents -> cents * 80 / 100);
        System.out.println("Festival: " + checkout.total(10_000));

        checkout.setPricing(cents -> cents - Math.min(cents / 10, 1_000));
        System.out.println("Member: " + checkout.total(10_000));
    }
}
```

```java title="Pricing.java"
@FunctionalInterface
public interface Pricing {
    long price(long cents);
}
```

```java title="Checkout.java"
public class Checkout {
    private static final long DELIVERY = 500;

    private Pricing pricing;

    public Checkout(Pricing pricing) {
        this.pricing = pricing;
    }

    public void setPricing(Pricing pricing) {
        this.pricing = pricing;
    }

    public long total(long cents) {
        return pricing.price(cents) + DELIVERY;
    }
}
```

```text title="Output"
Regular: 10500
Festival: 8500
Member: 9500
```

The output matches the classes line for line. Each lambda builds an object that implements `Pricing`, and `Checkout` calls `price` on it exactly as before; it can't tell the difference. So choose by what the rule needs: a lambda when it fits on one line, a class when it has data to check in a constructor, more than one method, or deserves a name you'll find in tests and logs.

## Comparator is the strategy you already use

`List.sort` has the checkout's problem. Its code for moving elements around is written once, but it can't know in advance which order you want. So the order is a strategy, a `Comparator` ([lesson 26](/learn/oop-java/26-comparable-and-comparator)), and you hand it one. Watch one list come out three ways:

```java title="SortDogs.java"
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class SortDogs {
    public static void main(String[] args) {
        List<String> dogs = new ArrayList<>(List.of("Rex", "Bo", "Max", "Biscuit"));

        dogs.sort(Comparator.naturalOrder());
        System.out.println(dogs);

        dogs.sort(Comparator.comparing(String::length));
        System.out.println(dogs);

        dogs.sort(Comparator.reverseOrder());
        System.out.println(dogs);
    }
}
```

```text title="Output"
[Biscuit, Bo, Max, Rex]
[Bo, Max, Rex, Biscuit]
[Rex, Max, Bo, Biscuit]
```

`sort` itself never changed; the comparator decided every result. There is one difference from `Checkout`: here the strategy is a parameter, chosen afresh on each call, instead of a field the object keeps. Both are Strategy. A field suits an object that applies one rule across many calls, as a `TreeMap`, a map that keeps its keys sorted, does with the `Comparator` its constructor receives. And `ThreadPoolExecutor`, which runs tasks on a pool of threads, holds a `RejectedExecutionHandler` that decides what happens to a task it can't accept; `setRejectedExecutionHandler` swaps it while the pool runs, just as `setPricing` does.

## Strategy or State: who picks the next one

Lesson 44 showed that Strategy and State draw the same class diagram: a class, a field of an interface type, and a class per variant. What differs is who re-points the field:

| | Strategy | State |
| --- | --- | --- |
| Who changes the field | the client, from outside | the current state, from inside |
| Do the variants know each other | no: `FestivalPricing` never mentions `MemberPricing` | yes: `Idle` knows that `HasMoney` comes next |
| The question it answers | how should this be done? | which mode am I in, and what comes after it? |

A checkout's pricing is a strategy: marketing picks the rule, and no rule hands over to another. A vending machine's mode is a state: a coin moves it from `Idle` to `HasMoney` by itself. [Lesson 57](/learn/oop-java/57-state) builds State and completes the comparison.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "Re-pointing the variable, not the field",
  "code": [
    "Pricing pricing = new RegularPricing();",
    "Checkout checkout = new Checkout(pricing);",
    "pricing = new FestivalPricing(20);",
    "System.out.println(checkout.total(10_000));"
  ],
  "options": ["10500", "8500", "Compile error"],
  "answer": 0,
  "output": ["10500"],
  "why": "The constructor copied the arrow into the field. Line 3 moves only the local's arrow, so the checkout still holds RegularPricing. setPricing is the only way to re-point its field."
}
```

```predict-output
{
  "title": "One strategy object shared by two checkouts",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Pricing firstOrder = new HalfOffOnce();",
    "        Checkout asha = new Checkout(firstOrder);",
    "        Checkout ravi = new Checkout(firstOrder);",
    "        System.out.println(asha.total(10_000));",
    "        System.out.println(ravi.total(10_000));",
    "    }",
    "}",
    "",
    "class HalfOffOnce implements Pricing {",
    "    private boolean used;",
    "",
    "    public long price(long cents) {",
    "        if (used) return cents;",
    "        used = true;",
    "        return cents / 2;",
    "    }",
    "}"
  ],
  "options": ["5500, then 5500", "5500, then 10500", "10500, then 10500"],
  "answer": 1,
  "output": ["5500", "10500"],
  "why": "Both checkouts point at one HalfOffOnce, so its used flag is shared. Asha's order set it, and Ravi pays full price. Keep strategies stateless, or give each context its own."
}
```

```predict-output
{
  "title": "A checkout built with no strategy",
  "code": [
    "Checkout checkout = new Checkout(null);",
    "System.out.println(\"Checkout ready\");",
    "System.out.println(checkout.total(10_000));"
  ],
  "options": [
    "NullPointerException on the first line",
    "Checkout ready, then a NullPointerException",
    "Checkout ready, then 500"
  ],
  "answer": 1,
  "output": ["Checkout ready"],
  "error": "NullPointerException: Cannot invoke \"Pricing.price(long)\" because \"this.pricing\" is null",
  "why": "The constructor stores null without complaint, so the crash comes at the first call through the field, far from the mistake. Objects.requireNonNull(pricing) in the constructor fails on the first line instead."
}
```

## In the interview

### "Explain the Strategy pattern."

Strategy puts each interchangeable algorithm behind one interface, with a class per algorithm, and the object that needs it holds one in a field. In a checkout, `Pricing` declares `price(cents)`, and `RegularPricing` and `FestivalPricing` implement it. `Checkout` calls `pricing.price(cents)` without knowing which rule it has, and `setPricing` swaps the rule at run time. A new offer is a new class, so `Checkout` is never edited. Since `Pricing` has one method, a short strategy can be a lambda. `Comparator` is the JDK's best-known strategy.

**Next they ask:** "How is it different from State?" The class diagram is the same, but the choice belongs to someone else. With Strategy the client picks the algorithm and the strategies don't know each other; with State each state object picks the next state as the object is used.

### "Why not just use an if/else?"

For two or three rules that rarely change, I would: an if/else is shorter and easier to follow, and Strategy only adds classes and a hop through an interface. Strategy pays off when rules are added often, when each rule needs testing on its own, or when the choice changes while the program runs. In the checkout, offers changed every few weeks, so each became a class and `Checkout` stopped changing. The client still has to know the concrete strategies, so that choice lives in one place.

**Next they ask:** "Should the strategy be a field or a parameter?" A field when the object applies one rule across many calls, like `Checkout` or a `TreeMap`; a parameter when each call may choose, like `list.sort(comparator)`.

> [!INTERVIEW]
> In design rounds, Strategy is the usual answer whenever a requirement says "configurable" or "pluggable": parking fees, expense split types, a game bot's moves. Say which behaviour varies and who picks it.

## Key takeaways

- Strategy puts each interchangeable algorithm behind one interface, and the context calls the one it holds without knowing which it is.
- Changing behaviour at run time means re-pointing one field; the context's code never changes, and a new algorithm is a new class.
- A strategy interface with one method is a functional interface, so short strategies can be lambdas; use a class when the rule has data, several methods or needs a name.
- `Comparator` is the JDK's most-used strategy: `sort`'s code stays fixed and the comparator decides the order.
- Strategy and State share a class diagram, but the client picks a strategy, while a state picks the next state itself.
- One strategy object is often shared, so keep strategies stateless, or give each context its own.

## Test your knowledge

```lesson-check
{
  "id": "oop-54-repoint",
  "label": "Quick check",
  "question": "A checkout runs checkout.setPricing(new FestivalPricing(20)). What changed in memory?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "A new Checkout object replaced the old one", "feedback": "No. setPricing runs on the existing checkout, so every variable that points at it sees the new rule." },
    { "id": "b", "text": "The checkout's pricing field now points at a FestivalPricing object", "feedback": "Correct. Swapping a strategy is one assignment to a field, and Checkout's code stays the same." },
    { "id": "c", "text": "Checkout's total method now contains the festival discount", "feedback": "No. total still just calls pricing.price(cents). The discount lives in FestivalPricing." }
  ]
}
```

```lesson-check
{
  "id": "oop-54-strategy-or-state",
  "label": "Quick check",
  "question": "Which of these is Strategy rather than State?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "A vending machine's Idle object switches the machine to HasMoney when a coin arrives", "feedback": "No. The current object chooses what comes next, which is State." },
    { "id": "b", "text": "Each traffic light colour sets the light to the colour that follows it", "feedback": "No. The variants know each other and hand over to each other, which is State." },
    { "id": "c", "text": "The customer picks express or standard shipping, and the order uses that cost rule", "feedback": "Correct. The client picks the algorithm from outside, and no rule hands over to another." }
  ]
}
```

```lesson-check
{
  "id": "oop-54-class-or-lambda",
  "label": "Quick check",
  "question": "Pricing has one abstract method. When is a class a better strategy than a lambda?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "When the rule has data to check in a constructor, or more than one method", "feedback": "Correct. A lambda supplies one method body and can't declare fields or a constructor of its own." },
    { "id": "b", "text": "When the rule has to be swapped while the program runs", "feedback": "No. A lambda is an object too, and setPricing accepts it just like a class." },
    { "id": "c", "text": "When Checkout needs to know which rule it holds", "feedback": "No. Checkout should never need to know. Either kind is just a Pricing to it." }
  ]
}
```
