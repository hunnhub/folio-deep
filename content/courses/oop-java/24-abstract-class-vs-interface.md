---
title: "Abstract class or interface, and the diamond"
description: "When a type should be an interface and when an abstract class, the three questions that decide it, and the three rules Java uses when two default methods collide."
section: "Abstraction"
order: 24
---

`Shape` from [lesson 22](/learn/oop-java/22-abstract-classes) is an abstract class. `Payment` from [lesson 23](/learn/oop-java/23-interfaces) is an interface. Both are types with gaps that other classes fill, and since Java 8 an interface can hold method bodies too. So why does Java have both, and when you design a new type, which one should it be?

"Abstract class vs interface?" comes up in almost every Java interview, and reciting a list of differences is the weak answer. The strong answer picks one for a reason, then survives the follow-up: if a class implements two interfaces that each have a body for the same method, which body runs?

> [!IDEA]
> Use an interface for a capability that many unrelated classes share, and an abstract class for a family that shares state and code.

## What still separates the two

Both can declare abstract methods, and both can hold methods with bodies. Five differences remain, and most of them follow from one fact: an abstract class is a class, so it can describe what its objects store, while an interface only describes what objects can do.

| Difference | Abstract class | Interface |
| --- | --- | --- |
| State | instance fields, one set per object | constants only: every field is `public static final` |
| Constructors | yes, run whenever a subclass object is built | none |
| How many a class can have | one, after `extends` | as many as it needs, after `implements` |
| Access of members | any: `private`, `protected`, package-private, `public` | `public`, apart from `private` helper methods (Java 9) |
| Adding a method later | a concrete method or a new field: subclasses still compile | a `default` method: implementers still compile; a field, never |

The first two rows are really one difference. A `Circle` object holds Shape's `name` field, so `Shape` needs a constructor to set it. An interface puts nothing inside the object, so it has nothing to construct.

The third row is why most designs lean on interfaces. A class gets exactly one superclass, so making a type an abstract class spends that one slot in every class that wants to be one. Implementing an interface costs a class nothing: it can still extend whatever it likes.

The fourth row comes from what an interface is for: a public contract, so everything a caller can see in it is public. An abstract class can keep a helper `protected`, for its subclasses only.

The last row is about change. Adding an abstract method breaks every concrete class below either kind, because each one must now write it. Adding a method with a body is safe in both, apart from one catch for interfaces that comes up below, but only the abstract class can ever gain state.

## Three questions that decide it

When you design a new type, ask these in order:

1. **Will unrelated classes, or classes that already extend something, need this type?** Then it has to be an interface, because their one superclass slot may already be taken.
2. **Does the shared code need fields?** Code built only from the type's own methods fits in a `default` method. Code that reads or writes stored state needs a class.
3. **Do you need a constructor or members that aren't public?** A check that must run as every object is built, or a helper only subclasses should see, needs an abstract class.

If every answer is no, choose an interface, because it asks the least of the classes that implement it.

Run the two types you know through them. A gift card might already extend a `Voucher` class, so question 1 makes `Payment` an interface, and its `receipt()` was built from `label()` and `fee()`, so a default method was enough. Every shape, though, belongs to one family with a `name` field that `describe()` reads, so question 2 makes `Shape` an abstract class.

Here is what question 1 protects you from. Make `Payment` an abstract class, and a gift card can't be a voucher and a payment at once:

```java title="GiftCards.java"
public class GiftCards {
    public static void main(String[] args) {
        System.out.println("never runs");
    }
}

abstract class Payment {
    abstract long fee(long amount);
}

class Voucher {
    long balance = 5_000;
}

class GiftCard extends Voucher, Payment {
    long fee(long amount) { return 0; }
}
```

```text title="Output"
GiftCards.java:15: error: '{' expected
class GiftCard extends Voucher, Payment {
                              ^
1 error
error: compilation failed
```

Java's grammar has room for one class after `extends`, so the compiler gives up at the comma. With `Payment` as an interface, the gift card keeps its parent and signs the contract as well:

```java title="Good: With Payment as an interface, GiftCard can extend Voucher too"
interface Payment {
    long fee(long amount);
}

class Voucher {
    long balance = 5_000;
}

class GiftCard extends Voucher implements Payment {
    @Override
    public long fee(long amount) { return 0; }
}
```

## Often the answer is both

Sometimes questions 1 and 2 both say yes: callers need a contract that any class can sign, yet most implementations would share the same stored state and code. Then you write both. The interface is the type everyone uses, and an abstract class implements it with the shared parts, leaving a few gaps. This is called a skeletal implementation.

The JDK's collections are built this way. `List` is the interface. `AbstractList` is an abstract class that implements `List` and writes the rest of a read-only list on top of two gaps, `get(int)` and `size()`. Watch how little `Countdown` has to write:

```java title="Launch.java"
import java.util.AbstractList;
import java.util.List;

public class Launch {
    public static void main(String[] args) {
        List<Integer> countdown = new Countdown(3);
        System.out.println(countdown);
        System.out.println(countdown.contains(2) + " " + countdown.indexOf(1));
        for (int n : countdown) {
            System.out.print(n + "... ");
        }
        System.out.println("liftoff");
    }
}

class Countdown extends AbstractList<Integer> {
    private final int from;

    Countdown(int from) { this.from = from; }

    @Override
    public Integer get(int index) {
        return from - index;
    }

    @Override
    public int size() {
        return from;
    }
}
```

```text title="Output"
[3, 2, 1]
true 2
3... 2... 1... liftoff
```

`Countdown` wrote two methods, and the skeleton supplied the rest of what `main` used: printing, `contains`, `indexOf` and the iterator behind the loop. `AbstractList` even keeps state for its subclasses, a `protected` field called `modCount` that its iterators check to notice a list changing mid-loop. That is the table's first and fourth rows at work.

Notice that `AbstractList` implements `List` without writing `get` or `size`. An abstract class may leave interface methods open, and as in lesson 22, the first concrete subclass must fill them. Callers still see only `List`, and a class that already has a parent isn't shut out: it can implement `List` directly and write every method itself.

## Two defaults with one name stop the compiler

Lesson 23 explained why a class may implement many interfaces: abstract methods bring no code, so one method in the class keeps every promise. Default methods do bring code. Here a dog is both a family pet and a guard, and each interface has its own `greet()`:

```java title="Diamond.java"
public class Diamond {
    public static void main(String[] args) {
        System.out.println(new Dog().greet());
    }
}

interface Pet {
    default String greet() {
        return "wags its tail";
    }
}

interface Guard {
    default String greet() {
        return "barks at the door";
    }
}

class Dog implements Pet, Guard {
}
```

```text title="Output"
Diamond.java:19: error: types Pet and Guard are incompatible;
class Dog implements Pet, Guard {
^
  class Dog inherits unrelated defaults for greet() from types Pet and Guard
1 error
error: compilation failed
```

Java refuses to guess. Picking by the order of the `implements` list would mean that swapping two names changes what the program does, so the compiler makes `Dog` decide. Interviewers call this the diamond problem, after the shape the arrows make when both parents also share an ancestor. The trouble is the same either way: one class inherits two bodies for one method. It is also the catch with adding defaults later: had `Guard` gained `greet()` after `Dog` was written, `Dog` would stop compiling.

The fix is to write `greet()` in `Dog`. Inside it, `Pet.super.greet()` calls Pet's default and `Guard.super.greet()` calls Guard's, so you can pick one, combine them, or write something new:

```java title="Diamond.java"
public class Diamond {
    public static void main(String[] args) {
        System.out.println(new Dog().greet());
    }
}

interface Pet {
    default String greet() {
        return "wags its tail";
    }
}

interface Guard {
    default String greet() {
        return "barks at the door";
    }
}

class Dog implements Pet, Guard {
    @Override
    public String greet() {
        return Pet.super.greet() + ", then " + Guard.super.greet();
    }
}
```

```text title="Output"
wags its tail, then barks at the door
```

Read `Pet.super.greet()` as "the `greet()` that Pet gives me". It works only for an interface the class implements directly, so it always names one exact body.

## Three rules decide which default runs

Two defaults with one name don't always fail to compile. Before Java makes a class choose, two other rules get a chance to settle it. Look at what `Cat` and `Puppy` print, though neither writes `greet()`:

```java title="Rules.java"
public class Rules {
    public static void main(String[] args) {
        System.out.println("Cat:   " + new Cat().greet());
        System.out.println("Puppy: " + new Puppy().greet());
    }
}

interface Pet {
    default String greet() { return "wags its tail"; }
}

interface TrainedPet extends Pet {
    @Override
    default String greet() { return "sits and offers a paw"; }
}

class Animal {
    public String greet() { return "looks up"; }
}

class Cat extends Animal implements Pet {}

class Puppy implements Pet, TrainedPet {}
```

```text title="Output"
Cat:   looks up
Puppy: sits and offers a paw
```

`Cat` got Animal's method, not Pet's default. That rule protects old code: defaults were added so interfaces could grow, and if a new default could beat a method a class already had, adding one would change programs that never asked for it. `Puppy` got TrainedPet's version because `TrainedPet` extends `Pet` and has already replaced Pet's `greet()`, so naming `Pet` as well adds nothing.

Step through the three rules in the order Java checks them, one class per rule:

```class-diagram
{
  "title": "Three rules, checked in order",
  "types": [
    { "name": "Animal", "at": [0, 0], "members": ["+ greet() : String"] },
    { "name": "Pet", "kind": "interface", "at": [1, 0], "members": ["+ default greet() : String"] },
    { "name": "Guard", "kind": "interface", "at": [2, 0], "members": ["+ default greet() : String"] },
    { "name": "Cat", "at": [0, 1] },
    { "name": "Dog", "at": [2, 1], "members": ["+ greet() : String"] },
    { "name": "TrainedPet", "kind": "interface", "at": [2, 2], "members": ["+ default greet() : String"] },
    { "name": "Puppy", "at": [2, 3] }
  ],
  "relations": [
    { "from": "Cat", "to": "Animal", "type": "extends" },
    { "from": "Cat", "to": "Pet", "type": "implements" },
    { "from": "Dog", "to": "Pet", "type": "implements" },
    { "from": "Dog", "to": "Guard", "type": "implements" },
    { "from": "TrainedPet", "to": "Pet", "type": "extends" },
    { "from": "Puppy", "to": "Pet", "type": "implements" },
    { "from": "Puppy", "to": "TrainedPet", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["Animal", "Pet", "Cat"],
      "focus": ["Animal", "Cat->Animal"],
      "caption": "Rule 1, a class wins: Cat gets greet() from its superclass Animal and from Pet. The class's method beats the default."
    },
    {
      "show": ["Animal", "Pet", "Cat", "TrainedPet", "Puppy"],
      "focus": ["TrainedPet", "TrainedPet->Pet"],
      "caption": "Rule 2, the more specific interface wins: TrainedPet extends Pet and replaces its greet(), so Puppy gets TrainedPet's."
    },
    {
      "show": ["Animal", "Pet", "Guard", "Cat", "Dog", "TrainedPet", "Puppy"],
      "focus": ["Dog", "Dog->Pet", "Dog->Guard"],
      "caption": "Rule 3: Pet and Guard are unrelated and no class helps, so nothing wins. Dog must write greet() and choose with Pet.super.greet()."
    }
  ]
}
```

Only the third rule can stop the build. And once `Dog` writes `greet()` itself, the conflict is settled by rule 1, because `Dog` is a class.

## Common mistakes

```predict-output
{
  "title": "Two defaults clash, but there is a superclass",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new Dog().greet());",
    "    }",
    "}",
    "",
    "interface Pet {",
    "    default String greet() { return \"wags its tail\"; }",
    "}",
    "",
    "interface Guard {",
    "    default String greet() { return \"barks at the door\"; }",
    "}",
    "",
    "class Animal {",
    "    public String greet() { return \"looks up\"; }",
    "}",
    "",
    "class Dog extends Animal implements Pet, Guard {}"
  ],
  "options": ["looks up", "wags its tail", "Compile error: unrelated defaults"],
  "answer": 0,
  "output": ["looks up"],
  "why": "Rule 1 runs first. Dog inherits a public greet() from its class, Animal, and a method from a class beats every default, so the two defaults never get to clash."
}
```

```predict-output
{
  "title": "A default meets an abstract method",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new Dog().greet());",
    "    }",
    "}",
    "",
    "interface Pet {",
    "    String greet();",
    "}",
    "",
    "interface Guard {",
    "    default String greet() { return \"barks at the door\"; }",
    "}",
    "",
    "class Dog implements Pet, Guard {}"
  ],
  "options": ["barks at the door", "Compile error", "AbstractMethodError at run time"],
  "answer": 1,
  "error": "error: Dog is not abstract and does not override abstract method greet() in Pet",
  "why": "A default from an unrelated interface doesn't count as keeping Pet's promise. Dog must write greet() itself, and it may simply return Guard.super.greet()."
}
```

```predict-output
{
  "title": "Plain super inside the override",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new Dog().greet());",
    "    }",
    "}",
    "",
    "interface Pet {",
    "    default String greet() { return \"wags its tail\"; }",
    "}",
    "",
    "interface Guard {",
    "    default String greet() { return \"barks at the door\"; }",
    "}",
    "",
    "class Dog implements Pet, Guard {",
    "    @Override",
    "    public String greet() { return super.greet(); }",
    "}"
  ],
  "options": ["wags its tail", "barks at the door", "Compile error"],
  "answer": 2,
  "error": "error: cannot find symbol",
  "why": "super means the superclass, and Dog's superclass is Object, which has no greet(). An interface's default is reached by naming it: Pet.super.greet()."
}
```

## In the interview

### "Abstract class vs interface?"

An interface is a contract for a capability: no instance fields, no constructor, every method callers see is public, and a class can implement many. An abstract class is a partial implementation for one family: it can hold fields, constructors and protected or private members, but a class extends only one. Since Java 8 both can have method bodies, so the real question is state. If subtypes share fields, use an abstract class; if unrelated classes need the type, use an interface. Often you use both, like `List` and `AbstractList`.

**Next they ask:** "Why not always use an abstract class, since it can do more?" Because it spends every implementer's only superclass slot and ties each one to its fields. An interface asks a class for nothing but the methods.

### "How does Java handle the diamond problem?"

For state there is no diamond, because a class extends only one class and interfaces have no instance fields. Since Java 8, two interfaces can supply default bodies for the same method, and three rules decide. A method from a class always wins. Otherwise the most specific interface wins, so a sub-interface's default beats its parent's. Otherwise the class doesn't compile until it overrides the method, and inside the override it can call the default it wants as `Pet.super.greet()`.

**Next they ask:** "Why does the class win?" So that adding a default to an interface can never change a class that already had that method. Defaults exist to let interfaces grow without breaking or changing old code.

> [!INTERVIEW]
> Answer the comparison with a decision, not a list: "shared state means an abstract class, a capability means an interface, and often both." Then name a JDK example. Interviewers hear the list from every candidate.

## Key takeaways

- Since Java 8 both can have method bodies; what still separates them is state, constructors, access and how many a class can have.
- Use an interface for a capability that unrelated classes share, and an abstract class when subtypes share fields and the code that uses them.
- Often the answer is both: an interface for callers and an abstract skeletal class for implementers, as with `List` and `AbstractList`.
- Two unrelated defaults with the same signature stop the implementing class from compiling until it overrides the method.
- Java checks three rules in order: a class's method wins, then the more specific interface, and otherwise you override and pick with `Pet.super.greet()`.

## Test your knowledge

```lesson-check
{
  "id": "oop-24-capability",
  "label": "Quick check",
  "question": "Order, Account and Shape are unrelated classes, and each must turn itself into a CSV line. What should CsvExportable be?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "An abstract class with an abstract toCsv()", "feedback": "No. It would take each class's only superclass slot, and Shape already has its own family." },
    { "id": "b", "text": "A concrete class whose toCsv() returns an empty string", "feedback": "No. That is the placeholder trap from lesson 22, and it still takes the superclass slot." },
    { "id": "c", "text": "An interface with toCsv()", "feedback": "Correct. It is a capability shared by unrelated classes, with no state to share." }
  ]
}
```

```lesson-check
{
  "id": "oop-24-shared-state",
  "label": "Quick check",
  "question": "Every kind of Account needs a balance field and a constructor check that the opening balance isn't negative. What should Account be?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "An abstract class", "feedback": "Correct. Only a class can hold a per-object field and run a constructor." },
    { "id": "b", "text": "An interface with a default method that checks the balance", "feedback": "No. A default method can't store a field, and an interface has no constructor to run the check." },
    { "id": "c", "text": "An interface with a field called balance", "feedback": "No. Interface fields are public static final constants, one value shared by every account." }
  ]
}
```

```lesson-check
{
  "id": "oop-24-diamond-rule",
  "label": "Quick check",
  "question": "Dog implements Pet and Guard, both have default String greet(), and Dog has no superclass besides Object. Dog writes no greet(). What happens?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Pet's greet() runs, because Pet is listed first", "feedback": "No. The order of the implements list never decides anything." },
    { "id": "b", "text": "Dog doesn't compile until it overrides greet()", "feedback": "Correct. No class method and no more specific interface settles it, so Dog must choose." },
    { "id": "c", "text": "It compiles, and calling greet() throws at run time", "feedback": "No. The compiler catches the clash before the program can run." }
  ]
}
```
