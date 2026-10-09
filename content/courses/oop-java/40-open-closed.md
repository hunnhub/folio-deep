---
title: "Open/Closed"
description: "Add new behaviour by adding new code, not by editing code that already works. What that means for a switch on a type, where the one unavoidable edit goes, and when a switch is the better design."
section: "Design Principles"
order: 40
---

Finance wants crypto payments by Friday. In this codebase every payment rule lives in a `switch` on the payment type: the fee in `Checkout`, the receipt label in `Receipts`. Adding one type means editing each of those switches and retesting code that worked yesterday. Miss one and nothing complains until a crypto customer reaches it.

> **The idea:** add new behaviour by adding new code, not by editing code that already works, which means the part that changes often belongs behind an abstraction.

## See it

The same feature added to two designs. The pins mark every line that adding crypto touched.

```code-compare
{
  "title": "Adding crypto: three edits, or one new class",
  "panes": [
    {
      "label": "Switch on type",
      "tone": "bad",
      "code": [
        "enum Method { CARD, UPI, CRYPTO }",
        "",
        "class Checkout {",
        "    long fee(Method m, long amount) {",
        "        switch (m) {",
        "            case CARD:   return amount * 2 / 100;",
        "            case UPI:    return 0;",
        "            case CRYPTO: return amount / 100 + 5;",
        "            default: throw new AssertionError(m);",
        "        }",
        "    }",
        "}",
        "",
        "class Receipts {",
        "    String label(Method m) {",
        "        switch (m) {",
        "            case CARD:   return \"Card\";",
        "            case UPI:    return \"UPI\";",
        "            case CRYPTO: return \"Crypto\";",
        "            default: throw new AssertionError(m);",
        "        }",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 1, "text": "Edit 1: a new constant." },
        { "line": 8, "text": "Edit 2: a new case inside a method that already worked and was tested." },
        { "line": 19, "text": "Edit 3: the same again in another class. Forget it and crypto throws at run time." }
      ]
    },
    {
      "label": "One class per type",
      "tone": "good",
      "code": [
        "interface Payment {",
        "    long fee(long amount);",
        "    String label();",
        "}",
        "",
        "class Card implements Payment {",
        "    public long fee(long amount) {",
        "        return amount * 2 / 100;",
        "    }",
        "    public String label() { return \"Card\"; }",
        "}",
        "",
        "class Upi implements Payment {",
        "    public long fee(long amount) {",
        "        return 0;",
        "    }",
        "    public String label() { return \"UPI\"; }",
        "}",
        "",
        "class Crypto implements Payment {",
        "    public long fee(long amount) {",
        "        return amount / 100 + 5;",
        "    }",
        "    public String label() { return \"Crypto\"; }",
        "}"
      ],
      "notes": [
        { "line": 1, "text": "Every payment must answer both questions. Leave one out and Crypto does not compile." },
        { "line": 20, "text": "The whole change: one new class. Card, Upi and every caller stay as they were." }
      ]
    }
  ],
  "verdict": "Both work today. Only the second lets crypto arrive without reopening code that was already tested."
}
```

What adding crypto cost:

| | Switch on type | One class per type |
| --- | --- | --- |
| Existing files edited | 3: `Method`, `Checkout`, `Receipts` | one line, where payments are created |
| New files | 0 | 1: `Crypto` |
| Tested methods reopened | 2 | 0 |
| A forgotten spot shows up | at run time, when crypto reaches it | at compile time, as a missing method |

The one edit the second design keeps is not a failure of the principle. Something has to turn the user's choice into an object:

```class-diagram
{
  "title": "Where the one remaining edit lives",
  "types": [
    { "name": "Checkout", "at": [0, 0], "members": ["+ pay(Payment p, long amount) : long"] },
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

```java {5}
static Payment of(String choice) {
    return switch (choice) {
        case "card" -> new Card();
        case "upi" -> new Upi();
        case "crypto" -> new Crypto();
        default -> throw new IllegalArgumentException(choice);
    };
}
```

## Code it

The second design, run end to end:

```java title="Checkout.java"
import java.util.List;

public class Checkout {
    public static void main(String[] args) {
        for (Payment p : List.of(new Card(), new Upi(), new Crypto())) {
            String name = p.getClass().getSimpleName();
            System.out.println(name + " fee on 1000: " + p.fee(1000));
        }
    }
}

interface Payment { long fee(long amount); }

class Card implements Payment {
    public long fee(long amount) { return amount * 2 / 100; }
}

class Upi implements Payment {
    public long fee(long amount) { return 0; }
}

class Crypto implements Payment {
    public long fee(long amount) { return amount / 100 + 5; }
}
```

```text title="Output"
Card fee on 1000: 20
Upi fee on 1000: 0
Crypto fee on 1000: 15
```

The loop calls `p.fee(1000)` and never asks what `p` is. Dynamic dispatch ([lesson 19](/learn/oop-java/19-static-and-dynamic-type)) picks the class, which is exactly the decision the switch used to make by hand.

Java 21 offers a second safe design. A `switch` over a sealed type ([lesson 31](/learn/oop-java/31-sealed-types)) must cover every permitted type, so adding `Crypto` breaks the build at each switch that forgot it:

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

That design is closed in the other direction. A new operation such as `refund` is one new method with one switch, while a new type edits every switch. An interface makes new types cheap; a sealed switch makes new operations cheap. Choose by which one your code gains more often.

## Rules

| You see | It means | The fix |
| --- | --- | --- |
| the same `switch` on a type in several classes | every new type edits each of them | one class per type behind an interface |
| an `instanceof` chain | a switch in disguise, with no default to complain | a method on the interface |
| a boolean or enum flag that changes behaviour | two classes living in one | split them, or use Strategy ([lesson 54](/learn/oop-java/54-strategy)) |
| a class edited for every new variant | the part that varies is not behind an abstraction | find what varies and put it behind one |

## Traps

Three ways a forgotten crypto case shows up, from worst to best.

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

Code should be open for extension and closed for modification: you add behaviour by writing new code, not by editing code that already works. In Java that means putting the part that varies behind an interface. With a `Payment` interface, adding crypto is one new class, and `Checkout` and the existing payments are never reopened, so they cannot break. One place still changes: the factory that creates payments.

**Next they ask:** "How does polymorphism help?" `Checkout` calls `payment.fee(amount)` and dynamic dispatch picks the right class at run time. Without it, that choice is a `switch` that every new type has to edit.

**And then:** "So is every switch on a type a violation?" No. A switch over a sealed type is checked by the compiler and makes new operations cheap, while an interface makes new types cheap. Choose by which of the two you add more often.

## Check yourself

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
