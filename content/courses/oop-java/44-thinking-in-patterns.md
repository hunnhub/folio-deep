---
title: "How to think in patterns"
description: "A design pattern is a named, proven answer to a problem that keeps coming back. All 23 classic patterns, sorted by the problem each one solves, and the three ways interviewers ask about them."
section: "Design Patterns"
order: 44
---

An interviewer draws two class diagrams. Each shows a class holding a field of an interface type, with two classes implementing that interface. One is the Strategy pattern and the other is the State pattern. Which is which?

You can't tell from the picture, because the two patterns have the same structure. That is the trouble with learning patterns by memorizing diagrams, which is how most people start. What makes each pattern different is the problem it solves, and when an interviewer asks "why this pattern?", the problem is what they want to hear. The next sixteen lessons teach the patterns one at a time; this one is the map they hang on.

> [!IDEA]
> A pattern is a named, proven answer to a design problem that keeps coming back. Learn the problem first and the class diagram second.

## A pattern is a problem, a solution and a name

Some design problems turn up in almost every codebase: an object needs a dozen optional settings, a library's methods don't match the interface your code expects, a business rule changes every month. Programmers solved these again and again, and the good answers kept landing on the same arrangement of classes. A design pattern is one of those answers written down: the problem, the classes that solve it, what it costs, and a name.

A pattern isn't a library you import or code you paste. It's a design idea: you write the classes yourself each time, with your own names, shaped to your program.

The idea came from architecture. In 1977 Christopher Alexander and his colleagues catalogued problems that recur in towns and buildings, each with a named solution, in *A Pattern Language*. In 1994 Erich Gamma, Richard Helm, Ralph Johnson and John Vlissides did the same for object-oriented code in the book *Design Patterns*. They're known as the Gang of Four (GoF), and their 23 patterns are what interviewers mean by "design patterns". The book describes each one in four parts: a name, the problem, the solution, and the consequences, meaning the trade-offs you accept.

The name is what makes a pattern useful in conversation. "Pricing is a Strategy" tells another engineer, in four words, that there is a pricing interface, one class per rule, and a field holding the current one.

## You have used five patterns already

Patterns aren't new machinery. They're built from interfaces, polymorphism and composition, and five have already appeared in this guide without their names:

| Lesson | What you wrote there | Its pattern name |
| --- | --- | --- |
| [22](/learn/oop-java/22-abstract-classes) | `Shape.describe()` calls the `area()` each subclass fills in | Template Method |
| [26](/learn/oop-java/26-comparable-and-comparator) | `sort` takes the ordering as a `Comparator` object | Strategy |
| [30](/learn/oop-java/30-enums) | a one-constant enum, so exactly one instance exists | Singleton |
| [35](/learn/oop-java/35-composition-over-inheritance) | `InstrumentedSet` wraps any `Set` and adds counting | Decorator |
| [40](/learn/oop-java/40-open-closed) | `Payments.of("crypto")` picks the class to create | Factory |

Each row was a problem before it was a pattern. The sort couldn't know every ordering anyone might want, so the ordering became an object it receives. The pattern's name says that whole design in one word.

## Same diagram, different problem

Back to the two diagrams. Here they are as designs from the coming lessons: a checkout whose pricing rule can change, and a vending machine whose behaviour depends on its mode. Step through and compare the shapes:

```class-diagram
{
  "title": "Strategy and State: the same boxes, joined the same way",
  "types": [
    { "name": "Checkout", "at": [0, 0], "members": ["- pricing : Pricing", "+ setPricing(Pricing p) : void", "+ total(long cents) : long"] },
    { "name": "Pricing", "kind": "interface", "at": [1, 0], "members": ["+ price(long cents) : long"] },
    { "name": "RegularPricing", "at": [1, 1], "members": ["+ price(long cents) : long"] },
    { "name": "FestivalPricing", "at": [2, 1], "members": ["+ price(long cents) : long"] },
    { "name": "VendingMachine", "at": [0, 2], "members": ["- state : State", "+ setState(State s) : void", "+ insertCoin() : void"] },
    { "name": "State", "kind": "interface", "at": [1, 2], "members": ["+ insertCoin(VendingMachine m) : void"] },
    { "name": "Idle", "at": [1, 3], "members": ["+ insertCoin(VendingMachine m) : void"] },
    { "name": "HasMoney", "at": [2, 3], "members": ["+ insertCoin(VendingMachine m) : void"] }
  ],
  "relations": [
    { "from": "Checkout", "to": "Pricing", "type": "association", "label": "pricing" },
    { "from": "RegularPricing", "to": "Pricing", "type": "implements" },
    { "from": "FestivalPricing", "to": "Pricing", "type": "implements" },
    { "from": "VendingMachine", "to": "State", "type": "association", "label": "state" },
    { "from": "Idle", "to": "State", "type": "implements" },
    { "from": "HasMoney", "to": "State", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["Checkout", "Pricing", "RegularPricing", "FestivalPricing"],
      "caption": "Strategy: Checkout keeps one Pricing in a field and calls it. Each pricing rule is a class of its own behind the interface."
    },
    {
      "show": ["Checkout", "Pricing", "RegularPricing", "FestivalPricing", "VendingMachine", "State", "Idle", "HasMoney"],
      "focus": ["VendingMachine", "State", "Idle", "HasMoney"],
      "caption": "State: a VendingMachine keeps its current State in a field. A class, an interface field, a class per variant: the same shape."
    },
    {
      "focus": ["Checkout->Pricing", "VendingMachine->State"],
      "caption": "Both fields can be re-pointed while the program runs. Looking only at the boxes, nobody can say which pattern is which."
    },
    {
      "focus": ["State", "Idle", "HasMoney"],
      "caption": "One detail hints at the difference: each state receives the machine, so it can call setState and choose the next state."
    }
  ]
}
```

The real difference is in who re-points the field:

```java
// Strategy: code outside Checkout picks the rule
checkout.setPricing(new FestivalPricing());

// State: inside Idle.insertCoin(m), the state picks what comes next
m.setState(new HasMoney());
```

Strategy solves "the caller wants to choose how something is done", so code outside the checkout picks the rule. State solves "the object behaves differently in each mode, and one mode leads to the next", so each state picks the one after it. Decorator and Proxy are another such pair: both wrap an object behind its own interface, but a Decorator adds behaviour, while a Proxy controls who reaches the object and when.

> [!TIP]
> If you forget a pattern's diagram in an interview, rebuild it from the problem. Ask what varies, and put that behind an interface, exactly as in [lesson 40](/learn/oop-java/40-open-closed).

## The 23 patterns, sorted by problem

The Gang of Four sorted their patterns into three families by the kind of problem they solve. **Creational** patterns make objects. **Structural** patterns put objects together, by wrapping, adapting and combining them. **Behavioral** patterns split work between objects: who decides, who gets told, and in what order.

In each table, the problem on the left points to the usual answer on the right. The 15 in bold get a full lesson each, where you build them. The other 7 get a short section in the roundup at the end of this part. Interpreter is almost never asked, and the guide leaves it out.

### Creational: making objects

| Problem | Pattern |
| --- | --- |
| The whole program needs exactly one shared instance | **[Singleton](/learn/oop-java/45-singleton)** |
| The code using an object shouldn't decide which class to create | **[Factory Method](/learn/oop-java/46-factory-method)** |
| Objects come in families that must match, like dark buttons and dark checkboxes | **[Abstract Factory](/learn/oop-java/47-abstract-factory)** |
| A constructor has too many parameters, most of them optional | **[Builder](/learn/oop-java/48-builder)** |
| You need a copy of an object without knowing its class | [Prototype](/learn/oop-java/60-other-patterns) |

### Structural: putting objects together

| Problem | Pattern |
| --- | --- |
| A class does the job, but its methods don't match the interface you need | **[Adapter](/learn/oop-java/49-adapter)** |
| You want to add behaviour at run time, in any mix, without a subclass per mix | **[Decorator](/learn/oop-java/50-decorator)** |
| You need to control access to an object: create it late, check rights, log calls | **[Proxy](/learn/oop-java/51-proxy)** |
| Callers want one simple front door to a tangle of classes | **[Facade](/learn/oop-java/52-facade-and-the-wrappers)** |
| You want to treat one item and a group of items alike, as in a tree | **[Composite](/learn/oop-java/53-composite)** |
| Two things vary independently, like shapes and ways to draw them | [Bridge](/learn/oop-java/60-other-patterns) |
| Thousands of small objects share most of their data | [Flyweight](/learn/oop-java/60-other-patterns) |

### Behavioral: sharing the work

| Problem | Pattern |
| --- | --- |
| You want to pick one of several interchangeable algorithms at run time | **[Strategy](/learn/oop-java/54-strategy)** |
| Others must hear when an object changes, without it knowing who they are | **[Observer](/learn/oop-java/55-observer)** |
| You want to queue, log or undo requests | **[Command](/learn/oop-java/56-command)** |
| An object behaves differently in each mode, and `if`s on the mode are spreading | **[State](/learn/oop-java/57-state)** |
| Several classes run the same steps, and only a step or two differ | **[Template Method](/learn/oop-java/58-template-method)** |
| A request should pass along a line of handlers until one takes it | **[Chain of Responsibility](/learn/oop-java/59-chain-of-responsibility)** |
| You want to walk a collection without knowing how it is stored | [Iterator](/learn/oop-java/60-other-patterns) |
| Many objects talk to each other directly, so every change ripples | [Mediator](/learn/oop-java/60-other-patterns) |
| You need to save and restore an object's state without exposing its fields | [Memento](/learn/oop-java/60-other-patterns) |
| You keep adding operations to a fixed set of classes | [Visitor](/learn/oop-java/60-other-patterns) |
| You need to evaluate sentences in a small language, like a search filter | Interpreter |

## Three ways interviewers ask about patterns

Pattern questions come in three kinds, and each one tests something different.

### Recognize it in code

You're shown working code and asked what is going on. The JDK is full of patterns, so it's a good place to practise. This program uses four of them. Try to name each one before you read the table under it:

```java title="Spot.java"
import java.io.BufferedReader;
import java.io.IOException;
import java.io.StringReader;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Iterator;
import java.util.List;

public class Spot {
    public static void main(String[] args) throws IOException {
        BufferedReader in = new BufferedReader(new StringReader("Rex\nBo\nMax"));
        List<String> dogs = new ArrayList<>();
        for (String line = in.readLine(); line != null; line = in.readLine()) {
            dogs.add(line);
        }

        Runnable report = () -> System.out.println("Sorted: " + dogs);
        dogs.sort(Comparator.comparing(String::length));
        report.run();

        Iterator<String> it = dogs.iterator();
        while (it.hasNext()) {
            System.out.println("Next up: " + it.next());
        }
    }
}
```

```text title="Output"
Sorted: [Bo, Rex, Max]
Next up: Bo
Next up: Rex
Next up: Max
```

| Code | Pattern | The problem it solves |
| --- | --- | --- |
| `new BufferedReader(new StringReader(...))` | Decorator | adds buffering and `readLine()` to any `Reader`, with no subclass per kind |
| `Comparator.comparing(String::length)` | Strategy | `sort` can't know every ordering, so you hand it one |
| `Runnable report = ...` | Command | work becomes an object, made on one line and run on a later one |
| `dogs.iterator()` | Iterator | the loop walks the list without knowing there's an array inside |

You named each one by what it does, not by drawing its classes. That is recognition: see the problem being solved, then put the name to it.

### Implement it

"Implement a thread-safe Singleton." Now you do need the classes, and the problem tells you where to start: the interface for the part that varies, one class per variant, the class that uses them, and a few lines of `main` that show it working.

### Justify it against the alternative

"Why Strategy here, and not an if/else?" This kind separates strong candidates, because every pattern costs something: more classes, and more indirection, meaning more hops between a call and the code that finally runs. A strong answer names the simpler alternative, the pressure that made the pattern worth its cost, and when you'd skip it.

## A pattern with no problem is only a cost

Since every pattern costs classes and indirection, it pays off only when its problem is really there. Here is one used because it could be, not because anything needed it:

```java title="Bad: A strategy and a factory for a rule that never changes"
interface TaxRule {
    long tax(long subtotal);
}

class FlatTax implements TaxRule {
    public long tax(long subtotal) {
        return subtotal * 18 / 100;
    }
}

class TaxRuleFactory {
    static TaxRule create() {
        return new FlatTax();
    }
}

class Order {
    private final TaxRule rule = TaxRuleFactory.create();
    private final long subtotal;

    Order(long subtotal) { this.subtotal = subtotal; }

    long total() {
        return subtotal + rule.tax(subtotal);
    }
}
```

That is four types to work out one number. There is one tax rule and nothing ever chooses between rules, so the interface has nothing to vary, and the factory always returns the same class.

```java title="Good: Plain code until a second rule arrives"
class Order {
    private final long subtotal;

    Order(long subtotal) { this.subtotal = subtotal; }

    long total() {
        return subtotal + subtotal * 18 / 100;
    }
}
```

This is YAGNI, "you aren't gonna need it", from [lesson 38](/learn/oop-java/38-coupling-and-cohesion). If a second tax rule does arrive, pulling a `TaxRule` interface out of `Order` is a small refactoring then (a change of structure that keeps the behaviour), and now the pattern solves a real problem. Refactor toward a pattern when the pressure shows up, instead of applying one on day one.

## In the interview

### "Which design patterns have you used, and why?"

In a checkout service I used Strategy for pricing. Festival offers changed every few weeks, and each one added a branch to an if/else inside `Checkout`, so every offer meant editing and retesting working code. I put pricing behind a `PricingRule` interface with one class per offer, and `Checkout` holds the current rule in a field. After that, a new offer was one new class. The cost was more small classes, worth it because offers changed so often. With two fixed rules, I'd have kept the if/else.

Use a project of your own, but keep that order: the problem, the pattern, what it cost, and why it was worth it. A list of pattern names with no problem behind any of them is the answer interviewers like least.

**Next they ask:** "Strategy and State look the same. What's the difference?" The structure is the same and the intent differs. With Strategy the caller picks the algorithm; with State each state object picks the next state as the object is used.

**And then:** "What are the three kinds of pattern?" Creational patterns make objects (Builder), structural ones combine them (Decorator, Adapter), and behavioral ones split work between them (Strategy, Observer).

> [!INTERVIEW]
> Interviewers aren't counting the pattern names you know. They're listening for the problem. Open every pattern answer with the pressure ("offers changed every few weeks"), and the name will sound earned.

## Key takeaways

- A design pattern is a named, proven answer to a recurring design problem, with known trade-offs.
- Patterns are built from interfaces, polymorphism and composition; the name says a whole design in one word.
- Different patterns can share one class diagram, as Strategy and State do, so learn each by the problem it solves.
- The 23 GoF patterns fall into three families: creational (making objects), structural (combining them) and behavioral (sharing work).
- Interviewers ask you to recognize a pattern, implement it, or justify it against a simpler alternative.
- A pattern without its problem is only extra classes, so refactor toward one when the pressure appears.

## Test your knowledge

```lesson-check
{
  "id": "oop-44-same-diagram",
  "label": "Quick check",
  "question": "Strategy and State have the same class diagram. What tells them apart?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "The number of classes behind the interface", "feedback": "No. Either pattern can have two variants or twenty. Counting boxes says nothing about the problem." },
    { "id": "b", "text": "Strategy uses an interface, and State uses an abstract class", "feedback": "No. Either can use either. The kind of type is a detail, not the pattern." },
    { "id": "c", "text": "The problem: the caller picks a strategy, while each state picks the next state", "feedback": "Correct. Same boxes, different intent, and the intent shows in who re-points the field." }
  ]
}
```

```lesson-check
{
  "id": "oop-44-family",
  "label": "Quick check",
  "question": "A constructor takes nine parameters, and six of them are optional. Which family does the usual fix belong to?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Creational", "feedback": "Correct. The fix is Builder, and building an object is a creational problem." },
    { "id": "b", "text": "Structural", "feedback": "No. Structural patterns wrap and combine objects that already exist. This problem is about making one." },
    { "id": "c", "text": "Behavioral", "feedback": "No. Behavioral patterns split work between objects. The trouble here is how one object gets built." }
  ]
}
```

```lesson-check
{
  "id": "oop-44-justify",
  "label": "Quick check",
  "question": "An interviewer asks why you used Strategy instead of an if/else. Which answer is strongest?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "\"Strategy is best practice, and if/else is a code smell.\"", "feedback": "No. It names no pressure, and an if/else is often the right call for a rule that never changes." },
    { "id": "b", "text": "\"Rules were added every month, so each became a class and Checkout stopped changing. With two fixed rules I'd keep the if/else.\"", "feedback": "Correct. It names the pressure, the payoff and when the simpler design wins." },
    { "id": "c", "text": "\"Strategy runs faster than an if/else.\"", "feedback": "No. It adds a call through an interface, so speed is never the reason to choose it." }
  ]
}
```
