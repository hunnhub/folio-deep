---
title: "Liskov Substitution"
description: "A subtype must keep every promise its supertype makes, so code written for the parent works unchanged with the child. Why a mutable Square breaks Rectangle, and the rules that catch it."
section: "Design Principles"
order: 41
---

At school you learned that every square is a rectangle. So when you model shapes in Java, `class Square extends Rectangle` looks like the most natural line you could write. It compiles, every method works, and each class passes its own tests. Then a test that has passed against `Rectangle` for months fails the first time someone hands it a `Square`.

Neither class is buggy on its own. The bug lives in the relationship between them, and the Liskov Substitution Principle is the rule that explains it. It is the L in SOLID, and "Is a Square a Rectangle?" is one of the design questions Java interviewers ask most.

> [!IDEA]
> A subtype must keep every promise its supertype makes, so code written for the parent works unchanged with the child.

## Substitution means the caller can't tell

Barbara Liskov, whose language CLU you met in [lesson 01](/learn/oop-java/01-why-objects), described the idea in a 1987 talk. In plain words: if some code works with objects of a type `T`, it must keep working when you hand it an object of a subtype (a class that extends or implements `T`) instead, without that code knowing or caring.

You have relied on this since lesson 13: anywhere an `Animal` is expected, a `Dog` will do. The compiler checks part of that promise. It makes sure a `Dog` has every method an `Animal` has, with compatible signatures, which is what the overriding rules in [lesson 15](/learn/oop-java/15-overriding) enforce. What the compiler can't check is what those methods do. LSP is about that part: behaviour.

It also holds up the previous principle. In [lesson 40](/learn/oop-java/40-open-closed), `Checkout` called `payment.fee(amount)` without asking which kind of payment it had, so new payment types arrived as new classes. That only works if every new class really behaves like a `Payment`. Add one that doesn't, and `Checkout` needs an `if` for it again.

## A Square that extends Rectangle

Here is the hierarchy most people write first. `Rectangle` has a width and a height that can be set separately. `Square` extends it and overrides both setters so its sides always stay equal. The third file is a test someone wrote for `Rectangle` before `Square` existed. Click through the files, then look at the output:

```java title="Rectangle.java"
public class Rectangle {
    private int width;
    private int height;

    public Rectangle(int width, int height) {
        this.width = width;
        this.height = height;
    }

    public void setWidth(int width) {
        this.width = width;
    }

    public void setHeight(int height) {
        this.height = height;
    }

    public int area() {
        return width * height;
    }
}
```

```java title="Square.java"
public class Square extends Rectangle {
    public Square(int side) {
        super(side, side);
    }

    @Override
    public void setWidth(int side) {
        super.setWidth(side);
        super.setHeight(side);
    }

    @Override
    public void setHeight(int side) {
        super.setWidth(side);
        super.setHeight(side);
    }
}
```

```java title="AreaTest.java"
public class AreaTest {
    public static void main(String[] args) {
        check(new Rectangle(2, 3));
        check(new Square(2));
    }

    // Written for Rectangle, long before Square existed.
    static void check(Rectangle r) {
        r.setWidth(5);
        r.setHeight(4);
        String name = r.getClass().getSimpleName();
        if (r.area() == 20) {
            System.out.println(name + ": area is 20, PASS");
        } else {
            System.out.println(name + ": expected 20, got " + r.area() + ", FAIL");
        }
    }
}
```

```text title="Output"
Rectangle: area is 20, PASS
Square: expected 20, got 16, FAIL
```

A `Square` gets 16 instead of 20, because its `setHeight(4)` quietly set the width to 4 as well. `Square` did nothing wrong by its own rules: it is still a square, which is what it was written to guarantee. And the test isn't wrong either, because setting a rectangle's height shouldn't change its width.

## Why the test can't see it coming

The test was compiled against `Rectangle`, but at run time it holds a `Square`. Step through the three calls inside `check` with Next, and watch which class answers each one:

```dispatch-trace
{
  "title": "Rectangle r = new Square(2): the calls inside check(r)",
  "code": [
    "Rectangle r = new Square(2);",
    "r.setWidth(5);    // both sides become 5",
    "r.setHeight(4);   // both sides become 4",
    "r.area();         // 16, not the 20 check expects"
  ],
  "classes": [
    { "name": "Rectangle", "members": ["setWidth(int)", "setHeight(int)", "area()", "field width", "field height"] },
    { "name": "Square", "extends": "Rectangle", "members": ["setWidth(int)", "setHeight(int)"] }
  ],
  "declared": "Rectangle",
  "object": "Square",
  "steps": [
    {
      "call": "r.setWidth(5)",
      "stage": "compile",
      "at": "Rectangle",
      "find": "setWidth(int)",
      "result": "found",
      "caption": "check was compiled against Rectangle, which declares setWidth(int). The compiler has never heard of Square."
    },
    {
      "stage": "run",
      "at": "Square",
      "find": "setWidth(int)",
      "result": "runs",
      "caption": "At run time the search starts at the object's class. Square's override runs and sets both sides to 5."
    },
    {
      "call": "r.setHeight(4)",
      "stage": "compile",
      "at": "Rectangle",
      "find": "setHeight(int)",
      "result": "found",
      "caption": "Same check, same answer. Nothing in check's code can tell that a Square is coming."
    },
    {
      "stage": "run",
      "at": "Square",
      "find": "setHeight(int)",
      "result": "runs",
      "caption": "Square's override sets both sides to 4, undoing the width of 5 that check relies on."
    },
    {
      "call": "r.area()",
      "stage": "compile",
      "at": "Rectangle",
      "find": "area()",
      "result": "found",
      "caption": "area() is declared in Rectangle, so this compiles too."
    },
    {
      "stage": "run",
      "at": "Square",
      "find": "area()",
      "result": "not-here",
      "caption": "Square doesn't override area(), so the run-time search moves up one class."
    },
    {
      "stage": "run",
      "at": "Rectangle",
      "find": "area()",
      "result": "runs",
      "caption": "Rectangle's area() is correct, but it multiplies 4 by 4. check expected 20 and gets 16."
    }
  ]
}
```

The compiler approved every call against `Rectangle`, and at run time `Square`'s overrides ran instead. So the author of `check` had no way to guard against a `Square`: all they could rely on was what `Rectangle` promised. That is why keeping the promise is the subtype's job. It is the only class that knows it is being swapped in.

## Every method makes promises

What exactly did `Square` break? The promises a type makes to its callers are called its **contract**, and each method's contract has three kinds of promise:

- A **precondition** is what must be true before the call, which the caller has to make sure of: "the amount is between 1 and the balance".
- A **postcondition** is what the method guarantees once it returns: "the height is now 4, and the width hasn't changed".
- An **invariant** is a rule about the object that holds between every pair of calls, like "the balance is never negative" from [lesson 11](/learn/oop-java/11-encapsulation-and-invariants).

Most contracts are never written down. "The width hasn't changed" appears in no comment anywhere, yet every caller of `setHeight` relies on it. LSP turns the contract into three rules for a subtype:

| Rule | A subtype may | Why |
| --- | --- | --- |
| Preconditions can't get stricter | accept more, never less | the caller only knows the parent's rules, so a call that was valid must stay valid |
| Postconditions can't get weaker | guarantee more, never less | the caller relies on what the parent guaranteed after the call |
| Invariants must still hold | add rules of its own, never drop the parent's | the caller assumes the parent's rules are always true |

`Square` broke the second rule: its `setHeight` no longer guarantees the width is left alone. It broke it because of an invariant of its own, "width equals height", which can't live alongside that guarantee. When a child's invariant contradicts a parent's postcondition, no clever code inside the child can fix it.

The compiler already applies these rules to types: an override may return a more specific type, which guarantees more, and may throw fewer checked exceptions, never more. LSP asks the same of behaviour. Here is the first rule broken. `Account.withdraw` accepts any amount up to the balance (amounts are in cents), and a `StudentAccount` adds a limit of its own:

```java title="Account.java"
public class Account {
    private long balance;

    public Account(long balance) {
        this.balance = balance;
    }

    // Promise: any amount from 1 up to the balance is fine.
    public void withdraw(long amount) {
        if (amount <= 0 || amount > balance) {
            throw new IllegalArgumentException("bad amount " + amount);
        }
        balance -= amount;
    }

    public long balance() {
        return balance;
    }
}
```

```java title="StudentAccount.java"
public class StudentAccount extends Account {
    public StudentAccount(long balance) {
        super(balance);
    }

    @Override
    public void withdraw(long amount) {
        if (amount > 50_000) {    // a rule Account never had
            throw new IllegalArgumentException("student limit is 50000");
        }
        super.withdraw(amount);
    }
}
```

```java title="Rent.java"
public class Rent {
    public static void main(String[] args) {
        pay(new Account(100_000));
        pay(new StudentAccount(100_000));
    }

    // Written for Account: the balance covers the rent, so this is safe.
    static void pay(Account account) {
        account.withdraw(80_000);
        System.out.println("Rent paid, " + account.balance() + " left");
    }
}
```

```text title="Output"
Rent paid, 20000 left
Exception in thread "main" java.lang.IllegalArgumentException: student limit is 50000
```

`pay` checked everything `Account` asked for: the balance covers the rent. The student account added a precondition no caller had heard of, so a valid call now throws. If students really need a limit, make it part of `Account`'s contract, say a `limit()` method every caller can check, so the rule stops being a surprise.

## Whether a Square is a Rectangle depends on the contract

[Lesson 13](/learn/oop-java/13-inheritance) gave you the is-a test: `Dog extends Animal` because every Dog is an Animal. LSP sharpens it. The question isn't whether the English sentence sounds right; it's whether the child can keep every promise the parent makes. In maths a square is a rectangle, because shapes in maths never change. A mutable `Rectangle` object promises something maths never did: you can change its width without touching its height. A `Square` can't keep that promise, so in this design it is not a `Rectangle`, whatever the dictionary says.

There are two ways out, and both change the design rather than the test. The first is to make `Square` and `Rectangle` siblings that share only the promise both can keep:

```java title="Good: Rectangle and Square are siblings that share one promise"
interface Shape {
    int area();
}

final class Rectangle implements Shape {
    private int width;
    private int height;

    Rectangle(int width, int height) {
        this.width = width;
        this.height = height;
    }

    void setWidth(int width) { this.width = width; }
    void setHeight(int height) { this.height = height; }
    public int area() { return width * height; }
}

final class Square implements Shape {
    private int side;

    Square(int side) { this.side = side; }
    void setSide(int side) { this.side = side; }
    public int area() { return side * side; }
}
```

Now `check(Rectangle r)` can't be handed a `Square` at all: that is a compile error, not a test that fails in production. Code that only needs an area takes a `Shape`, and both classes keep that promise.

The second way is to remove the promise that caused the trouble. If shapes can't change, there is no setter to break. A resized rectangle is a new object, and the old one stays as it was:

```java title="Rectangle.java"
public sealed class Rectangle permits Square {
    private final int width;
    private final int height;

    public Rectangle(int width, int height) {
        this.width = width;
        this.height = height;
    }

    public Rectangle withWidth(int width) {
        return new Rectangle(width, height);
    }

    public Rectangle withHeight(int height) {
        return new Rectangle(width, height);
    }

    public int area() {
        return width * height;
    }
}
```

```java title="Square.java"
public final class Square extends Rectangle {
    public Square(int side) {
        super(side, side);
    }
}
```

```java title="ResizeTest.java"
public class ResizeTest {
    public static void main(String[] args) {
        check(new Rectangle(2, 3));
        check(new Square(2));
    }

    static void check(Rectangle r) {
        Rectangle resized = r.withWidth(5).withHeight(4);
        String name = r.getClass().getSimpleName();
        System.out.println(name + ": resized area is " + resized.area()
                + ", original area is still " + r.area());
    }
}
```

```text title="Output"
Rectangle: resized area is 20, original area is still 6
Square: resized area is 20, original area is still 4
```

On a 2 by 2 square, `withWidth(5).withHeight(4)` returns a new 5 by 4 `Rectangle`, which is the right answer, and the square itself never stops being square. With nothing that can change, every promise `Rectangle` makes is one a `Square` can keep, so the inheritance is safe again. `Rectangle` is `sealed` and `Square` is `final` ([lesson 31](/learn/oop-java/31-sealed-types)), so nobody can add a subclass with a setter later: the same trap [lesson 12](/learn/oop-java/12-immutability) closes by making immutable classes `final`.

## The JDK argues about this too

The JDK's own `List` interface has a case people still debate. This method was written for any `List`, and it compiles, because every `List` has `add`:

```java title="Tags.java"
import java.util.ArrayList;
import java.util.List;

public class Tags {
    public static void main(String[] args) {
        List<String> mine = new ArrayList<>(List.of("java", "oop"));
        List<String> fixed = List.of("java", "oop");

        addDefault(mine);
        System.out.println(mine);
        addDefault(fixed);
        System.out.println(fixed);
    }

    // Written for List: every List has add(), so this compiles.
    static void addDefault(List<String> tags) {
        tags.add("new");
    }
}
```

```text title="Output"
[java, oop, new]
Exception in thread "main" java.lang.UnsupportedOperationException
```

The list from `List.of` is unmodifiable, so its `add` throws `UnsupportedOperationException`, and code written for `List` breaks when handed one.

Is that a violation? By the letter, no. `List`'s documentation calls `add` an "optional operation" that an implementation may refuse with this exception, so the contract warned you. In spirit it's a weak contract: the type `List` can't tell you whether `add` works, so a method that takes a `List` has to know where the list came from. The Collections designers chose this on purpose, because separate interfaces for read-only, fixed-size and growable lists would have multiplied the number of interfaces. Kotlin went the other way: its read-only `List` has no `add` at all, and `MutableList` adds it. Splitting a type by what its callers need is the next principle, Interface Segregation ([lesson 42](/learn/oop-java/42-interface-segregation)).

## Signs a subtype breaks its parent's promises

| You see | It means |
| --- | --- |
| an override that throws `UnsupportedOperationException` | the subtype can't do something the parent promised |
| an override with an empty body | the call "works", but the promised effect never happens |
| an override that adds a check the parent never had | a stricter precondition |
| a caller that tests `instanceof` to treat one subtype differently | the subtype can't stand in, and each new one may need another check, which breaks Open/Closed too |

> [!TIP]
> Write the parent's tests once and run them against every subtype. A subtype that fails them breaks LSP, and the failing test names the promise it broke.

## Common mistakes

Three traps, each compiling cleanly. Predict each before you reveal it.

```predict-output
{
  "title": "Set the height, then the width",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Rectangle r = new Square();",
    "        r.setHeight(4);",
    "        r.setWidth(5);",
    "        System.out.println(r.area());",
    "    }",
    "}",
    "",
    "class Rectangle {",
    "    int width, height;",
    "    void setWidth(int w) { width = w; }",
    "    void setHeight(int h) { height = h; }",
    "    int area() { return width * height; }",
    "}",
    "",
    "class Square extends Rectangle {",
    "    @Override void setWidth(int s) { width = s; height = s; }",
    "    @Override void setHeight(int s) { width = s; height = s; }",
    "}"
  ],
  "options": ["20", "16", "25"],
  "answer": 2,
  "output": ["25"],
  "why": "Each setter sets both sides, so whichever runs last wins: 5 by 5. Swap the two calls and it prints 16. Code written for Rectangle can't predict either answer."
}
```

```predict-output
{
  "title": "An override that refuses",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Payment p = new GiftCard();",
    "        System.out.println(\"Fee: \" + p.fee(1000));",
    "        p.refund(1000);",
    "        System.out.println(\"Refunded\");",
    "    }",
    "}",
    "",
    "interface Payment {",
    "    long fee(long amount);",
    "    void refund(long amount);",
    "}",
    "",
    "class GiftCard implements Payment {",
    "    public long fee(long amount) { return 0; }",
    "    public void refund(long amount) {",
    "        throw new UnsupportedOperationException(\"gift cards are final sale\");",
    "    }",
    "}"
  ],
  "options": ["Compile error: refund can't throw", "Fee: 0, then UnsupportedOperationException", "Fee: 0, then Refunded"],
  "answer": 1,
  "output": ["Fee: 0"],
  "error": "UnsupportedOperationException: gift cards are final sale",
  "why": "An override may always throw an unchecked exception, so the compiler is happy. But Payment promised that refund works, and code written for Payment now fails at run time."
}
```

```predict-output
{
  "title": "Arrays.asList is a List too",
  "code": [
    "List<String> list = Arrays.asList(\"a\", \"b\");",
    "list.set(0, \"z\");",
    "System.out.println(list);",
    "list.add(\"c\");",
    "System.out.println(list);"
  ],
  "options": ["[z, b] then [z, b, c]", "[z, b] then UnsupportedOperationException", "UnsupportedOperationException at set"],
  "answer": 1,
  "output": ["[z, b]"],
  "error": "UnsupportedOperationException",
  "why": "Arrays.asList returns a fixed-size list backed by the array: set is supported, add is not. Both are List methods, so the type alone never tells you which ones work."
}
```

## In the interview

### "Explain the Liskov Substitution Principle. Is a Square a Rectangle?"

LSP says a subtype must work anywhere its supertype is expected, without the calling code noticing. So it may not demand more than the parent, guarantee less, or break the parent's invariants. Whether a Square is a Rectangle depends on Rectangle's contract. If Rectangle has independent `setWidth` and `setHeight`, a Square can't promise that setting the height leaves the width alone, so a test that sets 5 by 4 and expects 20 gets 16. I'd make them siblings under a `Shape` interface, or make the shapes immutable, and then a Square can safely extend Rectangle.

**Next they ask:** "Doesn't the compiler check this?" Only the part it can see: parameter and return types, access and checked exceptions. What the methods do is invisible to it, so LSP is kept by design and by running the parent's tests against every subtype.

**And then:** "Does `List.of(...).add(x)` violate LSP?" Not by the letter, since `List` documents `add` as optional and allowed to throw. But it shows the cost of a weak contract: the type alone doesn't tell a caller whether `add` works.

> [!INTERVIEW]
> Name the exact promise that breaks: "setHeight promises the width stays the same, and a Square can't keep that." It shows you understand the principle, not just its slogan.

## Key takeaways

- LSP means code written against a supertype must work, unchanged, with any subtype handed to it.
- The compiler checks that a subtype has the right methods; only you can make sure those methods keep the parent's promises.
- A subtype may accept more and guarantee more, but never demand more, guarantee less, or break the parent's invariants.
- "Is-a" in English is not enough: a mutable Square is not a Rectangle, because it can't let width and height change separately.
- Fix a violation by changing the hierarchy: make the types siblings behind a shared interface, or make them immutable.
- An override that throws `UnsupportedOperationException`, does nothing, or needs an `instanceof` check in its callers is the usual sign.

## Test your knowledge

```lesson-check
{
  "id": "oop-41-which-breaks",
  "label": "Quick check",
  "question": "Which override breaks the Liskov Substitution Principle?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "One that returns a more specific type than the parent's method", "feedback": "No. A covariant return type guarantees more than the parent, which is allowed." },
    { "id": "b", "text": "One that rejects an argument the parent's method accepted", "feedback": "Correct. That is a stricter precondition, so calls that were valid for the parent now fail." },
    { "id": "c", "text": "One that logs the call and then calls super", "feedback": "No. It keeps every promise the parent made; the extra logging breaks nothing a caller relies on." }
  ]
}
```

```lesson-check
{
  "id": "oop-41-square-fix",
  "label": "Quick check",
  "question": "Which change makes it safe for Square to extend Rectangle?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Make Square's setters throw UnsupportedOperationException", "feedback": "No. Code written for Rectangle still breaks, now with an exception instead of a wrong area." },
    { "id": "b", "text": "Mark Square's setters with @Override", "feedback": "No. @Override checks the signature, not what the method does to the width." },
    { "id": "c", "text": "Make both shapes immutable, so there are no setters", "feedback": "Correct. With no setters there is no promise about changing sides separately, and a Square keeps every other promise." }
  ]
}
```

```lesson-check
{
  "id": "oop-41-compiler",
  "label": "Quick check",
  "question": "When Square overrides Rectangle's setHeight, what does the compiler check?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "The signature: parameter and return types, access and checked exceptions", "feedback": "Correct. Those are the promises it can see. What the method does is up to you." },
    { "id": "b", "text": "That the override keeps the parent's postconditions", "feedback": "No. The compiler can't see behaviour: the mutable Square compiled and still broke the test." },
    { "id": "c", "text": "Nothing: any method with the same name is accepted", "feedback": "No. Narrower access or a broader checked exception does not compile." }
  ]
}
```
