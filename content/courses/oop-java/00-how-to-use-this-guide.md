---
title: "How to use this guide"
description: "The three pictures every lesson draws (the heap view, the dispatch trace and the class diagram), how to run any snippet yourself, and the two ways through the guide."
section: "Start Here"
order: 0
---

Here are two questions that catch out a lot of people in Java interviews. After `Dog b = a;`, how many Dogs are there? And when `Animal a = new Dog();` calls `a.speak()`, whose `speak()` runs, Animal's or Dog's? People who get these wrong usually know the syntax. What they have wrong is the picture in their head: a variable as a box with a Dog inside it, or the compiler as the one who picks the method.

This guide fixes the picture first. Every lesson draws code with the same three diagrams, always the same way, so you learn each one once and read it everywhere. Here is a short tour of all three, then the practical parts: running the code, the order of the lessons, and the checks.

> [!IDEA]
> Three pictures carry this guide: the heap view shows what exists in memory, the dispatch trace shows which method runs, and the class diagram shows how types relate. Learn to read them once, here.

## The heap view shows what is in memory

A running Java program keeps its data in two places. The stack holds the local variables of each method that is running, grouped into one frame per method call. The heap holds the objects, such as the ones you create with `new`. A variable whose type is a class, like `Dog`, never holds the object itself. It holds a reference to it, and the heap view draws that reference as an arrow from the variable to the object.

The code sits on the left and memory on the right: the stack, the heap, and a console for anything printed. A marker shows the line that just ran, and memory is drawn as it is right after it. Step through with Next and Back, and watch the gold: it marks what each line changed.

```heap-view
{
  "title": "Two variables, one Dog",
  "code": [
    "Dog a = new Dog(\"Rex\");",
    "Dog b = a;",
    "b.name = \"Max\";"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "new builds a Dog on the heap. The variable a, in main's frame, holds an arrow to it.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }]
    },
    {
      "line": 2,
      "caption": "Assignment copies the arrow, not the Dog. Two variables, still exactly one object.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }]
    },
    {
      "line": 3,
      "caption": "b.name follows b's arrow to the only Dog there is, so a sees the new name too.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } }]
    }
  ]
}
```

That answers the first question: one Dog, with two arrows to it, which is why a change made through `b` shows up through `a`. [Lesson 02](/learn/oop-java/02-classes-and-objects) builds this picture from the start.

Two more areas appear when a lesson needs them: the class area for `static` fields and the String pool for string literals. An object that no arrow reaches turns grey and says unreachable, which means the garbage collector may now reclaim it.

> [!TIP]
> Before you press Next, guess what the next step will show. Predicting, then checking, is what makes the pictures stick.

## The dispatch trace shows which method runs

The second question is about method calls, and Java answers every call twice. When the code compiles, the compiler looks at the declared type, the type written in the variable's declaration, and asks whether the call may be written at all. When the program runs, the JVM (the Java Virtual Machine, which runs compiled code) looks at the actual object's class and asks which code to run.

Here `Dog extends Animal`, so Dog is a subclass: it inherits Animal's methods and may override them, which means writing its own version. The dispatch trace draws the two questions as two lanes, each a chain of classes with the parent above the child. The compile-time lane checks the declared type. The run-time lane starts at the object's class and walks up until it finds the method. Step through three calls:

```dispatch-trace
{
  "title": "Animal a = new Dog(): what compiles, and what runs",
  "code": [
    "Animal a = new Dog();",
    "a.speak();   // Woof",
    "a.fetch();   // does not compile"
  ],
  "classes": [
    { "name": "Animal", "members": ["speak()"] },
    { "name": "Dog", "extends": "Animal", "members": ["speak()", "fetch()"] }
  ],
  "declared": "Animal",
  "object": "Dog",
  "steps": [
    {
      "call": "a.speak()",
      "stage": "compile",
      "at": "Animal",
      "find": "speak()",
      "result": "found",
      "caption": "The compiler knows only the declared type, Animal. Animal has speak(), so the call is allowed."
    },
    {
      "stage": "run",
      "at": "Dog",
      "find": "speak()",
      "result": "runs",
      "caption": "At run time the search starts at the object's class. Dog has its own speak(), so Woof is printed."
    },
    {
      "call": "a.fetch()",
      "stage": "compile",
      "at": "Animal",
      "find": "fetch()",
      "result": "missing",
      "caption": "Nothing in Animal's chain declares fetch(), so the line does not compile, even though the object is a Dog."
    }
  ]
}
```

So Dog's `speak()` runs, because the run-time search starts at the object. And the object being a Dog doesn't let you call `fetch()` through an `Animal` variable, because that check happens at compile time, when no object exists yet. [Lesson 19](/learn/oop-java/19-static-and-dynamic-type) takes both lanes apart in full.

## The class diagram shows how types relate

The third picture leaves the running program behind and shows the design: which types exist and how they connect. It uses UML (the Unified Modeling Language), the standard notation for drawing classes, which interviewers expect you to sketch in a design round. Here are three types. Look for the two ways they connect, `extends` and a field:

```java
class Animal { public String speak() { return "..."; } }
class Dog extends Animal { public String speak() { return "Woof"; } }
class Owner { private Animal pet; }
```

In the diagram, each type is a box with its name on top and its members underneath. A member starts with its visibility, `+` for public and `-` for private, then its name, a colon and its type. So `- pet : Animal` is a private field named `pet` of type `Animal`: UML writes the type after the name, the other way round from Java. Step through the two connections:

```class-diagram
{
  "title": "An Owner has an Animal, and a Dog is an Animal",
  "types": [
    { "name": "Animal", "at": [0, 0], "members": ["+ speak() : String"] },
    { "name": "Owner", "at": [1, 0], "members": ["- pet : Animal"] },
    { "name": "Dog", "at": [0, 1], "members": ["+ speak() : String"] }
  ],
  "relations": [
    { "from": "Dog", "to": "Animal", "type": "extends" },
    { "from": "Owner", "to": "Animal", "type": "association", "label": "pet" }
  ],
  "steps": [
    {
      "show": ["Animal", "Dog"],
      "focus": ["Dog->Animal"],
      "caption": "Dog extends Animal. Parents sit above their children, so the hollow triangle points up at the parent."
    },
    {
      "show": ["Animal", "Dog", "Owner"],
      "focus": ["Owner->Animal"],
      "caption": "Owner has a field of type Animal, named on the arrow. A solid line with an open arrowhead means has-a: an association."
    }
  ]
}
```

The association points at `Animal`, not at `Dog`, because that is the field's type, so an `Owner` can hold any kind of animal. On a phone the boxes show only their names; tap Fields and methods to see the members.

## Six arrows, and what each one means in code

The guide's class diagrams use six arrows, drawn the way UML defines them. Two say that one type is a kind of another. The other four say how tightly one type holds another, from a passing use to full ownership. Here they are on one small shop, lit one at a time:

```class-diagram
{
  "title": "The six arrows on one small shop",
  "types": [
    { "name": "Checkout", "at": [1, 0], "members": ["- order : Order", "+ pay(Payment p) : void"] },
    { "name": "Payment", "kind": "interface", "at": [2, 0], "members": ["+ fee(long amount) : long"] },
    { "name": "Coupon", "at": [0, 1], "members": ["- code : String"] },
    { "name": "Order", "at": [1, 1], "members": ["- coupon : Coupon", "- lines : List<OrderLine>"] },
    { "name": "Card", "at": [2, 1], "members": ["+ fee(long amount) : long"] },
    { "name": "OrderLine", "at": [1, 2], "members": ["- item : String", "- quantity : int"] },
    { "name": "GiftCard", "at": [2, 2], "members": ["- balance : long"] }
  ],
  "relations": [
    { "from": "GiftCard", "to": "Card", "type": "extends" },
    { "from": "Card", "to": "Payment", "type": "implements" },
    { "from": "Checkout", "to": "Payment", "type": "dependency", "label": "uses" },
    { "from": "Checkout", "to": "Order", "type": "association" },
    { "from": "Order", "to": "Coupon", "type": "aggregation" },
    { "from": "Order", "to": "OrderLine", "type": "composition" }
  ],
  "steps": [
    {
      "show": ["Checkout", "Payment", "Coupon", "Order", "Card", "OrderLine", "GiftCard"],
      "focus": ["GiftCard->Card"],
      "caption": "Extends: a solid line with a hollow triangle. A GiftCard is a kind of Card and inherits its code."
    },
    {
      "focus": ["Card->Payment"],
      "caption": "Implements: the same triangle on a dashed line. Card provides every method the Payment interface promises."
    },
    {
      "focus": ["Checkout->Payment"],
      "caption": "Dependency: a dashed line with an open arrowhead. Checkout only uses a Payment, as a parameter of pay(), and keeps no field."
    },
    {
      "focus": ["Checkout->Order"],
      "caption": "Association: a solid line with an open arrowhead. Checkout keeps the Order it is working on in a field."
    },
    {
      "focus": ["Order->Coupon"],
      "caption": "Aggregation: a hollow diamond on the whole. An Order holds a Coupon that exists on its own and that many orders can share."
    },
    {
      "focus": ["Order->OrderLine"],
      "caption": "Composition: a filled diamond. The Order creates its OrderLines and never shares them, so when the Order is gone, they are too."
    }
  ]
}
```

Come back to this table whenever an arrow looks unfamiliar. The last column is what to look for in the code:

| Arrow | Name | Read it as | In Java |
| --- | --- | --- | --- |
| `A ───▷ B` | extends | A is a kind of B | `class A extends B` |
| `A ┄┄┄▷ B` | implements | A keeps the promises of interface B | `class A implements B` |
| `A ┄┄┄> B` | dependency | A uses a B for a moment | a parameter, local variable or return type `B` |
| `A ───> B` | association | A has a B | a field of type `B` |
| `A ◇─── B` | aggregation | A has a B that lives on its own | a field holding a `B` that came from outside |
| `A ◆─── B` | composition | A owns B, and B goes when A goes | a field holding a `B` that A created and never hands out |

Aggregation and composition look the same in Java, because both are fields. The difference is who creates the part and whether anyone else holds it, and [lesson 34](/learn/oop-java/34-association-aggregation-composition) is about telling them apart.

## Run any snippet with java Main.java

You need no IDE or build tool for the code in this guide, only a JDK (Java Development Kit), version 21 or newer, because the code targets Java 21. Where Java 25 changes an answer, the lesson says so in one line. Since Java 11, the `java` command can run a source file directly: it compiles the file in memory and runs it, writing no `.class` files. Here is the heap view's code as a whole program:

```java title="Main.java"
public class Main {
    public static void main(String[] args) {
        Dog a = new Dog("Rex");
        Dog b = a;
        b.name = "Max";
        System.out.println(a.name);
    }
}

class Dog {
    String name;
    Dog(String name) { this.name = name; }
}
```

```text title="Output"
Max
```

Save it as `Main.java` and run `java Main.java` in that folder. It prints `Max`, just as the heap view predicted. Keep the class holding `main` first in the file, because Java 21 looks for `main` in the first class of the file. Other classes, like `Dog`, can follow it in the same file.

Larger examples give each class its own file and show the files as tabs. Save each tab under its title in one folder, compile them all together, then run the class that holds `main`:

```bash
javac *.java
java Bank
```

From Java 22, `java Bank.java` finds the other files in the folder by itself, but those two commands work on Java 21 too.

Every output in the guide, in an Output block, a heap view's console or a predict card, is what Java printed when the code was compiled for Java 21 and run. Each lesson is checked that way before it goes up.

## Two ways through the guide

The full path is lessons 00 to 71 in order: about 17 hours, or four weeks at 40 minutes a day. Each part leans on the ones before it: you can't understand overriding without references, or patterns without interfaces.

The 14-day interview sprint is for when the interview is close: the Core lessons plus the pattern map (44), about 50 minutes a day. The curriculum page marks every lesson Core, Common or Depth. Core topics come up in most Java or OOP interviews. Common ones come up often, especially in senior rounds and low-level design (LLD) rounds, where you design the classes for a small system. Depth ones make your other answers better but are rarely asked directly.

| Day | Lessons |
| --- | --- |
| 1 | 01–04 objects, references, `==` |
| 2 | 05–08 this, pass-by-value, constructors, static |
| 3 | 10–12 access, invariants, immutability |
| 4 | 13–17 the whole inheritance part |
| 5 | 18–20 polymorphism, dispatch, overloading |
| 6 | 22–24 abstract classes, interfaces, the diamond |
| 7 | 25–28 equals/hashCode, ordering, copying, exceptions |
| 8 | 34, 35, 39, 40 relationships, SRP, OCP |
| 9 | 41–43 LSP, ISP, DIP |
| 10 | 44–46, 48 patterns, Singleton, Factory, Builder |
| 11 | 50, 54, 55, 57 Decorator, Strategy, Observer, State |
| 12 | 61–62 LLD method, Parking Lot |
| 13 | 63, 65 Vending Machine, LRU Cache |
| 14 | 70–71 rapid fire and the gauntlet |

Tic-Tac-Toe (64) is the optional extra if day 13 goes fast.

## How the checks and ticks work

Every other lesson opens with a problem and the one idea to remember, teaches it in a few sections, and ends with the same four: Common mistakes, In the interview, Key takeaways and Test your knowledge. Common mistakes are predict-the-output cards, the trick snippets interviewers like: decide what the code prints before you pick, and the card shows the real output and why. In the interview gives a model answer to say out loud, then the follow-ups that tend to come next.

Test your knowledge holds three quick checks. Pick an answer and the check tells you straight away whether it is right. A wrong pick also says why it is wrong, which names the misunderstanding to fix, and you can pick again.

To track what you've covered, open the guide's [overview page](/learn/oop-java) and, under Topics, the full curriculum: all 72 lessons in order, each with the interview questions it prepares you for. Tick a lesson there once you can explain it without looking. Lessons not written yet say so. Each lesson also has a Mark complete button, which ticks it in the sidebar. All ticks are saved in your browser on this device only: there is no account, so they don't follow you to another device.

## Key takeaways

- The heap view shows what exists: variables in stack frames, objects on the heap, and references drawn as arrows. Assignment copies an arrow, never the object.
- The dispatch trace answers every call twice: the declared type decides what you may call, at compile time, and the object's class decides which code runs.
- Each of a class diagram's six arrows matches something in the code: `extends`, `implements`, a parameter, a field, a shared part or an owned part.
- A single-file program runs with `java Main.java` on JDK 21 or newer; a tabbed one needs `javac *.java` first.
- Take the lessons in order for the full path, or the 14-day sprint of Core lessons when an interview is close.

## Test your knowledge

```lesson-check
{
  "id": "oop-00-two-arrows",
  "label": "Quick check",
  "question": "A heap view shows arrows from both a and b to the same Dog box. What does that mean?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "b holds its own copy of the Dog.", "feedback": "No. One box means one object. A copy would be a second box, and b = a makes none." },
    { "id": "b", "text": "a and b refer to one object, so a change made through b shows through a.", "feedback": "Correct. Two arrows to one box are two names for the same Dog." },
    { "id": "c", "text": "The Dog is stored inside the variables, on the stack.", "feedback": "No. Objects live on the heap. The variables on the stack hold only the arrows." }
  ]
}
```

```lesson-check
{
  "id": "oop-00-run-time-lane",
  "label": "Quick check",
  "question": "Animal a = new Dog(); a.speak(); Where does the run-time lane of the dispatch trace start looking for speak()?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "At Animal, the declared type", "feedback": "No. The declared type is where the compile-time lane checks whether the call may be written." },
    { "id": "b", "text": "At Object, the top of every chain", "feedback": "No. The search walks up from the object's class and stops at the first speak() it finds." },
    { "id": "c", "text": "At Dog, the object's class", "feedback": "Correct. Run time looks at the real object, so the search starts at Dog." }
  ]
}
```

```lesson-check
{
  "id": "oop-00-which-arrow",
  "label": "Quick check",
  "question": "Checkout has a method pay(Payment p) and no Payment field. Which arrow goes from Checkout to Payment?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "A dashed line with an open arrowhead: dependency", "feedback": "Correct. A parameter means Checkout uses a Payment without keeping one." },
    { "id": "b", "text": "A solid line with an open arrowhead: association", "feedback": "No. Association means a field, and Checkout keeps no Payment." },
    { "id": "c", "text": "A dashed line with a hollow triangle: implements", "feedback": "No. That would say Checkout is a kind of Payment, which nothing in the code claims." }
  ]
}
```
