---
title: "Open/Closed"
description: "Add new behaviour by adding new code, not by editing code that already works. What that means for a switch on a type, where the one unavoidable edit goes, and when a switch is the better design."
section: "Design Principles"
order: 40
---

Imagine you look after a checkout system. It accepts card and UPI payments, the code works, and it has been tested. Then finance asks for crypto payments by Friday. How much of your working, tested code do you have to open up and change to add one payment type?

The Open/Closed Principle is about making the answer "almost none". It is the O in SOLID, and it is one of the principles interviewers lean on most, because it shows whether you design for change or only for today.

> [!IDEA]
> Add new behaviour by adding new code, not by editing code that already works.

## What "open" and "closed" mean

The principle was stated by Bertrand Meyer in 1988: software should be open for extension, but closed for modification.

- **Open for extension** means you can make the system do new things, such as accept a new payment type.
- **Closed for modification** means you can do it without editing code that is already written, tested and running.

Why care? Every edit to working code is a chance to break it. It has to be reviewed and retested, and in a team two people editing the same method at the same time get merge conflicts. Code that you only ever add to is far safer to change.

## The problem: a switch on the payment type

Here is how the checkout often starts. A payment type is an enum, and each rule that depends on it is a `switch`. This version has already been through the crypto change, so look at what that change cost:

```java title="Bad: Every new payment type edits working code"
enum Method { CARD, UPI, CRYPTO }

class Checkout {
    long fee(Method m, long amount) {
        switch (m) {
            case CARD:   return amount * 2 / 100;
            case UPI:    return 0;
            case CRYPTO: return amount / 100 + 5;
            default: throw new AssertionError(m);
        }
    }
}

class Receipts {
    String label(Method m) {
        switch (m) {
            case CARD:   return "Card";
            case UPI:    return "UPI";
            case CRYPTO: return "Crypto";
            default: throw new AssertionError(m);
        }
    }
}
```

Adding crypto meant three edits: a new constant in `Method`, a new `case` in `Checkout.fee`, and another in `Receipts.label`. Two of those edits went into methods that already worked. And the real danger is the one you forget: if nobody remembers `Receipts`, the code still compiles, and the first crypto customer hits the `default` branch at run time.

In a real codebase it is never just two switches. Refund windows, daily limits, fraud rules and reports all grow their own `switch (method)`, so every new payment type turns into a hunt for all of them.

## The fix: let each payment answer for itself

The part that keeps changing is "how does this payment type behave?". So put that behind an interface, and give each payment type its own class that answers for itself. Click through the files:

```java title="Payment.java"
public interface Payment {
    long fee(long amount);
    String label();
}
```

```java title="Card.java"
public class Card implements Payment {
    public long fee(long amount) {
        return amount * 2 / 100;
    }

    public String label() {
        return "Card";
    }
}
```

```java title="Upi.java"
public class Upi implements Payment {
    public long fee(long amount) {
        return 0;
    }

    public String label() {
        return "UPI";
    }
}
```

```java title="Crypto.java"
public class Crypto implements Payment {
    public long fee(long amount) {
        return amount / 100 + 5;
    }

    public String label() {
        return "Crypto";
    }
}
```

```java title="Payments.java"
public class Payments {
    public static Payment of(String choice) {
        return switch (choice) {
            case "card" -> new Card();
            case "upi" -> new Upi();
            case "crypto" -> new Crypto();
            default -> throw new IllegalArgumentException(choice);
        };
    }
}
```

```java title="Checkout.java"
public class Checkout {
    public static void main(String[] args) {
        for (String choice : new String[] {"card", "upi", "crypto"}) {
            Payment payment = Payments.of(choice);
            long fee = payment.fee(1_000);
            System.out.println(payment.label() + " fee on 1000: " + fee);
        }
    }
}
```

```text title="Output"
Card fee on 1000: 20
UPI fee on 1000: 0
Crypto fee on 1000: 15
```

`Checkout` calls `payment.fee(...)` and `payment.label()` without ever asking which kind of payment it has. Java picks the right class's method at run time ([lesson 19](/learn/oop-java/19-static-and-dynamic-type)), which is exactly the decision the `switch` used to make by hand. Adding crypto was one new file, `Crypto.java`, and one line in `Payments`. `Checkout`, `Card` and `Upi` were never opened. And if `Crypto` forgot to write `label()`, it would not compile, so nothing can be silently missed.

| Adding crypto | Switch on type | One class per type |
| --- | --- | --- |
| Existing files edited | 3: `Method`, `Checkout`, `Receipts` | 1 line, in `Payments` |
| New files | 0 | 1: `Crypto` |
| Tested methods reopened | 2 | 0 |
| A forgotten spot shows up | at run time, when crypto reaches it | at compile time, as a missing method |

## The one edit that is left

Look again at `Payments.of`. It still has a `switch`, and adding crypto still added a line to it. That isn't a failure of the principle. Somewhere, the program has to turn the user's choice, the string `"crypto"`, into a `Crypto` object. The point is that this happens in exactly one place, at the edge of the program, and nothing else needs to know the list of payment types.

```class-diagram
{
  "title": "Where the one remaining edit lives",
  "types": [
    { "name": "Checkout", "at": [0, 0], "members": ["+ static main(String[] args) : void"] },
    { "name": "Payment", "kind": "interface", "at": [1, 0], "members": ["+ fee(long amount) : long", "+ label() : String"] },
    { "name": "Payments", "at": [2, 0], "members": ["+ static of(String choice) : Payment"] },
    { "name": "Card", "at": [0, 1], "members": ["+ fee(long amount) : long", "+ label() : String"] },
    { "name": "Upi", "at": [1, 1], "members": ["+ fee(long amount) : long", "+ label() : String"] },
    { "name": "Crypto", "at": [2, 1], "members": ["+ fee(long amount) : long", "+ label() : String"] }
  ],
  "relations": [
    { "from": "Checkout", "to": "Payment", "type": "dependency", "label": "uses" },
    { "from": "Payments", "to": "Payment", "type": "dependency", "label": "returns" },
    { "from": "Card", "to": "Payment", "type": "implements" },
    { "from": "Upi", "to": "Payment", "type": "implements" },
    { "from": "Crypto", "to": "Payment", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["Checkout", "Payment", "Card", "Upi"],
      "caption": "Checkout depends only on the Payment interface. It has never heard of Card or Upi."
    },
    {
      "show": ["Checkout", "Payment", "Card", "Upi", "Crypto"],
      "focus": ["Crypto", "Crypto->Payment"],
      "caption": "Crypto arrives as one new class. No arrow into Checkout changed, so Checkout is never reopened."
    },
    {
      "show": ["Checkout", "Payment", "Payments", "Card", "Upi", "Crypto"],
      "focus": ["Payments"],
      "caption": "One line still changes: the factory that turns the user's choice into a Payment. Change now has exactly one home."
    }
  ]
}
```

A class whose job is to create the right object is called a factory, and it is the subject of [lesson 46](/learn/oop-java/46-factory-method).

> [!NOTE]
> Open/Closed doesn't mean code is never edited. Bugs still get fixed and requirements still change. It means the part that changes often sits behind an abstraction, so a common change becomes an addition instead of surgery.

## When a switch is the better choice

Interfaces make one kind of change cheap: adding a new type. They make another kind expensive: adding a new operation. If finance now wants `refund()` on every payment, you have to edit the interface and every single class that implements it.

Java 21 gives you a design that flips this trade-off. A `switch` over a sealed type ([lesson 31](/learn/oop-java/31-sealed-types)) must cover every permitted type, and the compiler checks it. Forget one, and the build fails:

```java title="Fees.java"
public class Fees {
    public static void main(String[] args) {
        System.out.println(fee(new Crypto(), 1000));
    }

    static long fee(Payment payment, long amount) {
        return switch (payment) {
            case Card c -> amount * 2 / 100;
            case Upi u -> 0;
        };
    }
}

sealed interface Payment permits Card, Upi, Crypto {}
record Card() implements Payment {}
record Upi() implements Payment {}
record Crypto() implements Payment {}
```

```text title="Output"
Fees.java:7: error: the switch expression does not cover all possible input values
        return switch (payment) {
               ^
1 error
error: compilation failed
```

With this design, a new operation like `refund` is one new method with one `switch`, and a new type makes the compiler list every `switch` you must update. So the honest answer to "interface or switch?" is: an interface when new types arrive often, a sealed `switch` when new operations do.

## Signs that code isn't closed

| You see | It means | The fix |
| --- | --- | --- |
| the same `switch` on a type in several classes | every new type edits each of them | one class per type behind an interface |
| an `instanceof` chain | a switch in disguise, with no default to complain | a method on the interface |
| a boolean or enum flag that changes behaviour | two classes living in one | split them, or use Strategy ([lesson 54](/learn/oop-java/54-strategy)) |
| a class edited for every new variant | the part that varies isn't behind an abstraction | find what varies and put it behind one |

## Common mistakes

Here are three ways a forgotten crypto case can show up, from worst to best.

```predict-output
{
  "title": "An instanceof chain",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(fee(new Crypto(), 1000));",
    "    }",
    "",
    "    static long fee(Payment payment, long amount) {",
    "        if (payment instanceof Card) return amount * 2 / 100;",
    "        return 0;",
    "    }",
    "}",
    "",
    "interface Payment {}",
    "class Card implements Payment {}",
    "class Crypto implements Payment {}"
  ],
  "options": ["15", "0", "Compile error", "ClassCastException"],
  "answer": 1,
  "output": ["0"],
  "why": "Nothing knows about Crypto, so it falls through to the last line and is charged nothing. No exception, no warning: the worst way to find a missing case."
}
```

```predict-output
{
  "title": "A switch statement with a default",
  "code": [
    "public class Main {",
    "    enum Method { CARD, UPI, CRYPTO }",
    "",
    "    static String label(Method method) {",
    "        switch (method) {",
    "            case CARD: return \"Card\";",
    "            case UPI:  return \"UPI\";",
    "            default:   throw new IllegalArgumentException(\"no label for \" + method);",
    "        }",
    "    }",
    "",
    "    public static void main(String[] args) {",
    "        System.out.println(label(Method.CRYPTO));",
    "    }",
    "}"
  ],
  "options": ["Crypto", "Compile error: CRYPTO has no case", "IllegalArgumentException at run time"],
  "answer": 2,
  "error": "IllegalArgumentException: no label for CRYPTO",
  "why": "A classic switch statement like this one is not checked for missing enum constants. The default hides the gap until the first crypto payment reaches it, in production."
}
```

```predict-output
{
  "title": "A switch expression with no default",
  "code": [
    "public class Main {",
    "    enum Method { CARD, UPI, CRYPTO }",
    "",
    "    static String label(Method method) {",
    "        return switch (method) {",
    "            case CARD -> \"Card\";",
    "            case UPI -> \"UPI\";",
    "        };",
    "    }",
    "",
    "    public static void main(String[] args) {",
    "        System.out.println(label(Method.CRYPTO));",
    "    }",
    "}"
  ],
  "options": ["Crypto", "Compile error", "IllegalArgumentException at run time", "null"],
  "answer": 1,
  "error": "error: the switch expression does not cover all possible input values",
  "why": "A switch expression must cover every value. Adding CRYPTO to the enum breaks this method at compile time, so the compiler lists every place to update."
}
```

## In the interview

### "Explain the Open/Closed Principle."

Code should be open for extension and closed for modification: you add behaviour by writing new code, not by editing code that already works and is tested. In Java that usually means putting the part that varies behind an interface. With a `Payment` interface, adding crypto is one new class, and `Checkout` and the existing payments are never reopened, so they cannot break. One place still changes, the factory that creates payments, and that is by design.

**Next they ask:** "How does polymorphism help?" `Checkout` calls `payment.fee(amount)` and Java picks the right class at run time. Without polymorphism that choice is a `switch` that every new type has to edit.

**And then:** "So is every switch on a type a violation?" No. A switch over a sealed type is checked by the compiler and makes new operations cheap, while an interface makes new types cheap. Choose by which of the two you add more often.

> [!INTERVIEW]
> In a design round, say where change is likely before you draw anything: "payment types will grow, so they go behind an interface." That one sentence shows the interviewer you are applying the principle, not just naming it.

## Key takeaways

- Open/Closed means new behaviour arrives as new code, while tested code stays untouched.
- A `switch` on a type that appears in many places is the classic violation: every new type edits all of them, and a missed one fails at run time.
- Putting each variant in its own class behind an interface turns "add a type" into "add a class", and the compiler catches anything left out.
- One place still has to change, the factory that creates objects, and keeping it to one place is the goal.
- Interfaces make new types cheap; a sealed `switch` makes new operations cheap. Pick by what changes more.

## Test your knowledge

```lesson-check
{
  "id": "oop-40-meaning",
  "label": "Quick check",
  "question": "A class follows the Open/Closed Principle when:",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "its source file is never edited again", "feedback": "No. Bugs still get fixed, and one place, such as a factory, still changes per new type." },
    { "id": "b", "text": "new behaviour can be added as new code, without editing code that already works", "feedback": "Correct. Extension means new classes; the tested code stays closed." },
    { "id": "c", "text": "all of its methods are final", "feedback": "No. final stops overriding, which is often how a design is extended." }
  ]
}
```

```lesson-check
{
  "id": "oop-40-where",
  "label": "Quick check",
  "question": "Your app has five payment types and adds one every month. Where should the per-type logic live?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "In one class per type, behind a Payment interface", "feedback": "Correct. Types are what changes often, so each new one is a new class." },
    { "id": "b", "text": "In a switch inside Checkout", "feedback": "No. Every new type would reopen Checkout and its tests." },
    { "id": "c", "text": "In if/else chains, one per feature", "feedback": "No. That is several switches in disguise, and a missed one fails silently." }
  ]
}
```

```lesson-check
{
  "id": "oop-40-trade-off",
  "label": "Quick check",
  "question": "Which change does the Payment interface design not make cheap?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Adding a new payment type", "feedback": "No. That is exactly what the interface makes cheap: one new class." },
    { "id": "b", "text": "Changing the card fee", "feedback": "No. That is one edit inside Card, and nothing else moves." },
    { "id": "c", "text": "Adding refund(), which every payment must support", "feedback": "Correct. A new interface method edits every implementation. A sealed switch makes new operations cheap instead." }
  ]
}
```
