---
title: "final, and final vs finally vs finalize"
description: "final means a thing can't be changed again: a variable is assigned once, a method can't be overridden, a class can't be extended. Plus how finally and finalize differ."
section: "Inheritance"
order: 17
---

Here is some code that looks like it makes a list nobody can change:

```java
final List<String> names = new ArrayList<>();
names.add("Rex");
names.add("Bo");
System.out.println(names);    // prints [Rex, Bo]
```

The word `final` is right there, and the list changed anyway. `final` isn't broken. It locked something, just not the thing most people expect. Once you see exactly what it locks, its three uses, on variables, methods and classes, turn out to be one idea. Interviewers also love to ask how it differs from `finally` and `finalize`, two words that sound alike and have nothing to do with it.

> [!IDEA]
> `final` means "can't be changed again": a final variable is assigned once, a final method can't be overridden, and a final class can't be extended.

## A final variable can be assigned only once

Put `final` in front of a variable and the compiler lets you assign it exactly once. That works the same for local variables, method parameters and fields. Here are two `long` variables side by side, and only one of them is final:

```java title="Limits.java"
public class Limits {
    public static void main(String[] args) {
        long balance = 100;
        final long limit = 500;
        balance = 200;
        limit = 1_000;
    }
}
```

```text title="Output"
Limits.java:6: error: cannot assign a value to final variable limit
        limit = 1_000;
        ^
1 error
error: compilation failed
```

Line 5 changes `balance` and compiles. Line 6 tries the same with `limit`, and the compiler refuses before the program can run. `final` is a promise the compiler enforces, so a reader who sees `final long limit = 500` knows it is 500 on every later line without reading them.

A field that is both `static` and `final` exists once and never changes, which is how Java writes constants: `static final long MAX_DEPOSIT = 1_000_000;`. By convention, constants are named in capitals with underscores ([lesson 08](/learn/oop-java/08-static)).

## final locks the arrow, not the object

Now back to the puzzle. A variable of a class type holds a reference, an arrow to an object on the heap ([lesson 03](/learn/oop-java/03-references)). So a final reference variable locks the arrow: it will point at the same object forever. Step through this and watch what changes and what doesn't.

```heap-view
{
  "title": "A final reference locks the arrow, not the object",
  "code": [
    "final Dog rex = new Dog(\"Rex\");",
    "rex.name = \"Max\";",
    "final int[] scores = {10, 20};",
    "scores[0] = 99;",
    "System.out.println(rex.name + \" \" + scores[0]);"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "final is written on the variable rex. Its arrow to this Dog is set once and can never point anywhere else.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }]
    },
    {
      "line": 2,
      "caption": "rex.name follows the locked arrow and changes the Dog. The field name is not final, so this is allowed.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } }]
    },
    {
      "line": 3,
      "caption": "An array is an object too. scores gets a locked arrow to a new array of two ints.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "scores": "@arr" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } },
        { "id": "arr", "class": "int[]", "items": [10, 20] }
      ]
    },
    {
      "line": 4,
      "caption": "The array's slots are not final, so scores[0] can change. Only the arrow held in scores is locked.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "scores": "@arr" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } },
        { "id": "arr", "class": "int[]", "items": [99, 20] }
      ]
    },
    {
      "line": 5,
      "caption": "Both objects changed, and no rule was broken: neither change touched a final variable.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "scores": "@arr" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } },
        { "id": "arr", "class": "int[]", "items": [99, 20] }
      ],
      "out": ["Max 99"]
    }
  ]
}
```

What the compiler does stop is re-pointing the arrows. This program changes both objects, then tries to point both variables somewhere new:

```java title="Locked.java"
public class Locked {
    public static void main(String[] args) {
        final Dog rex = new Dog("Rex");
        final int[] scores = {10, 20};
        rex.name = "Max";
        scores[0] = 99;
        rex = new Dog("Bo");
        scores = new int[3];
    }
}

class Dog {
    String name;
    Dog(String name) { this.name = name; }
}
```

```text title="Output"
Locked.java:7: error: cannot assign a value to final variable rex
        rex = new Dog("Bo");
        ^
Locked.java:8: error: cannot assign a value to final variable scores
        scores = new int[3];
        ^
2 errors
error: compilation failed
```

Lines 5 and 6 compiled; only lines 7 and 8 failed. That is the whole rule: `final` protects the variable it is written on, and nothing at the other end of the arrow.

> [!WARNING]
> `final` does not mean immutable. A `final List` can still grow, and a `public static final` array is a constant arrow to slots anyone can overwrite. An object that can't change at all needs more: private final fields, no setters, and copies of what comes in and goes out ([lesson 12](/learn/oop-java/12-immutability)).

## A blank final must be set once on every path

A final field doesn't need its value where it's declared. One without an initializer is called a blank final, and then every constructor must assign it exactly once, whichever path through it runs. That lets the value depend on the constructor's arguments and still never change afterwards. Here an account's overdraft limit depends on whether it is premium, and one branch forgets to set it:

```java title="Premium.java"
public class Premium {
    public static void main(String[] args) {
        Account account = new Account("Asha", true);
        System.out.println(account.limit());
    }
}

class Account {
    private final String owner;
    private final long limit;

    Account(String owner, boolean premium) {
        this.owner = owner;
        if (premium) {
            limit = 50_000;
        }
    }

    long limit() { return limit; }
}
```

```text title="Output"
Premium.java:17: error: variable limit might not have been initialized
    }
    ^
1 error
error: compilation failed
```

The error points at the constructor's closing brace, because that is where `limit` had to be set by, and on the path where `premium` is false it never was. The compiler checks every path through the constructor, the same check it runs on local variables, called definite assignment ([lesson 02](/learn/oop-java/02-classes-and-objects)). Give the other branch a value and it compiles:

```java title="Accounts.java"
public class Accounts {
    public static void main(String[] args) {
        Account asha = new Account("Asha", true);
        Account ravi = new Account("Ravi", false);
        System.out.println(asha.owner() + ": " + asha.limit());
        System.out.println(ravi.owner() + ": " + ravi.limit());
    }
}

class Account {
    private final String owner;
    private final long limit;

    Account(String owner, boolean premium) {
        this.owner = owner;
        if (premium) {
            limit = 50_000;
        } else {
            limit = 0;
        }
    }

    String owner() { return owner; }
    long limit() { return limit; }
}
```

```text title="Output"
Asha: 50000
Ravi: 0
```

Assigning `limit` twice on one path fails too, with "variable limit might already have been assigned". So the compiler proves both halves of the promise: every Account leaves its constructor with a limit, and no Account ever gets a second one.

> [!TIP]
> Make fields `final` by default, and drop the word only when a field really has to change. The compiler then checks that each one is set exactly once, and a reader sees at a glance which parts of an object can move.

## Effectively final: what a lambda may use

A lambda is a short piece of code you can store in a variable and run later, written with an arrow: `() -> System.out.println("Hi")`. Here you only need to know that `Runnable` is the type for code that takes nothing and returns nothing, and that `run()` runs it ([lesson 33](/learn/oop-java/33-lambdas-and-functional-interfaces) covers the rest). A lambda may use the local variables of the method around it:

```java title="Greeter.java"
public class Greeter {
    public static void main(String[] args) {
        String name = "Rex";
        Runnable greet = () -> System.out.println("Hi " + name);
        greet.run();
        greet.run();
    }
}
```

```text title="Output"
Hi Rex
Hi Rex
```

`name` isn't marked final, but nothing assigns it again after its first value. A variable like that is called effectively final: final in everything but the keyword. Now change `name` after the lambda is made:

```java title="Rename.java"
public class Rename {
    public static void main(String[] args) {
        String name = "Rex";
        Runnable greet = () -> System.out.println("Hi " + name);
        name = "Bo";
        greet.run();
    }
}
```

```text title="Output"
Rename.java:4: error: local variables referenced from a lambda expression must be final or effectively final
        Runnable greet = () -> System.out.println("Hi " + name);
                                                          ^
1 error
error: compilation failed
```

The reason is how a lambda holds on to a variable. A lambda can outlive the method that made it: it may sit in a list, or run on another thread, after the method's stack frame is gone. So it doesn't keep a link to the variable. It gets a copy of the variable's value when the lambda is created. A copy only stays true if the variable never changes, so Java requires exactly that, instead of leaving you to guess which value the lambda sees.

The rule covers local variables and parameters only. A lambda can read and change fields freely, because it reaches them through the object, not through a copy. Anonymous and local classes follow the same rule.

## A final method can't be overridden

On a method, `final` means no subclass may override it. Why would you want that? Think of `withdraw` from [lesson 01](/learn/oop-java/01-why-objects): it holds the overdraft check, the one rule that keeps a balance valid. If a subclass could override `withdraw`, it could replace the check with code that skips it, and every call to that object through an `Account` reference would run the version without the check. Marking `withdraw` final keeps the rule in one place, while `overdraftLimit()` stays open for each kind of account to answer its own way. Here `Sneaky` tries to override it anyway:

```java title="Rules.java"
public class Rules {
    public static void main(String[] args) {
        Account account = new Sneaky();
        account.withdraw(5_000);
    }
}

class Account {
    private long balance;

    public final void withdraw(long amount) {
        if (amount > balance + overdraftLimit()) {
            throw new IllegalStateException("insufficient funds");
        }
        balance -= amount;
    }

    protected long overdraftLimit() { return 0; }
}

class Sneaky extends Account {
    @Override
    public void withdraw(long amount) {
        System.out.println("Withdrew " + amount + ", no questions asked");
    }
}
```

```text title="Output"
Rules.java:23: error: withdraw(long) in Sneaky cannot override withdraw(long) in Account
    public void withdraw(long amount) {
                ^
  overridden method is final
1 error
error: compilation failed
```

The compiler names both methods and gives the reason: "overridden method is final". A final method that fixes the steps, calling overridable methods for the parts that vary, is the Template Method pattern ([lesson 58](/learn/oop-java/58-template-method)). And since no subclass can replace a final method, a call to it always runs that one body, which is why [lesson 19](/learn/oop-java/19-static-and-dynamic-type) counts final methods as bound early.

## A final class can't be extended

On a class, `final` means no class may extend it. The JDK does this to some of its most used classes, including `String` and `Integer`. Try to extend both:

```java title="Extend.java"
public class Extend {
    public static void main(String[] args) {
        System.out.println("never runs");
    }
}

class LoudString extends String { }

class Count extends Integer {
    Count() { super(0); }
}
```

```text title="Output"
Extend.java:7: error: cannot inherit from final String
class LoudString extends String { }
                         ^
Extend.java:9: error: cannot inherit from final Integer
class Count extends Integer {
                    ^
Extend.java:10: warning: [removal] Integer(int) in Integer has been deprecated and marked for removal
    Count() { super(0); }
              ^
2 errors
1 warning
error: compilation failed
```

Both `extends` clauses are rejected. The warning is a side note: `Integer`'s constructors are deprecated in favour of `Integer.valueOf`, which can reuse cached objects ([lesson 04](/learn/oop-java/04-identity-and-equality)).

A final class closes its whole design. No subclass can override its methods, add fields to it, or be passed in wherever the class is expected. For `String`, which is immutable, that is the point: every `String` anywhere in a program really is a `java.lang.String`, running the JDK's own code, so no String can turn out to be a subclass that changes.

## final, finally and finalize are three different things

The three words sound alike and are unrelated. `final` is the modifier you have just learned. `finally` belongs to a `try` statement: it is a block that runs when the `try` ends, whether it ended normally, with a `return`, or by throwing. That makes it the place for cleanup that must always happen:

```java title="Cleanup.java"
public class Cleanup {
    public static void main(String[] args) {
        try {
            System.out.println("open file");
            throw new IllegalStateException("disk full");
        } finally {
            System.out.println("close file");
        }
    }
}
```

```text title="Output"
open file
close file
Exception in thread "main" java.lang.IllegalStateException: disk full
	at Cleanup.main(Cleanup.java:5)
```

The exception was thrown on line 5, yet `close file` printed before the stack trace. The `finally` block ran on the way out, and then the exception carried on.

`finalize()` was a method on `Object` that the garbage collector might call some time before reclaiming an object. It was never a destructor: it could run late or never, so no program could rely on it. Java 9 deprecated it, and Java 18 marked it for removal. Cleanup belongs in `finally`, or in try-with-resources, which writes the `finally` for you ([lesson 09](/learn/oop-java/09-object-lifetime-and-gc)).

| | `final` | `finally` | `finalize()` |
| --- | --- | --- | --- |
| What it is | a modifier | a block of a `try` statement | a method of `Object` |
| Written on | variables, methods, classes | after `try` or `catch` | overridden in a class |
| What it does | stops reassigning, overriding, extending | runs cleanup however the `try` ends | maybe ran before the GC reclaimed the object |
| Use it today | yes, freely | yes, or try-with-resources | no, it is deprecated for removal |

## Common mistakes

Three traps built from this lesson. Predict each one before you reveal it.

```predict-output
{
  "title": "A final field behind a getter",
  "code": [
    "import java.util.ArrayList;",
    "import java.util.List;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Order order = new Order();",
    "        order.items().add(\"pen\");",
    "        order.items().add(\"ink\");",
    "        System.out.println(order.items());",
    "    }",
    "}",
    "",
    "class Order {",
    "    private final List<String> items = new ArrayList<>();",
    "",
    "    List<String> items() { return items; }",
    "}"
  ],
  "options": ["[]", "[pen, ink]", "UnsupportedOperationException", "Compile error"],
  "answer": 1,
  "output": ["[pen, ink]"],
  "why": "final only stops items from pointing at another list. The getter hands every caller the arrow to the same list, and the list itself has no lock. Return List.copyOf(items) to keep it read-only."
}
```

```predict-output
{
  "title": "A loop counter in a lambda",
  "code": [
    "List<Runnable> tasks = new ArrayList<>();",
    "for (int i = 0; i < 3; i++) {",
    "    tasks.add(() -> System.out.println(i));",
    "}",
    "for (Runnable task : tasks) {",
    "    task.run();",
    "}"
  ],
  "options": ["0, 1, 2", "3, 3, 3", "Compile error"],
  "answer": 2,
  "error": "local variables referenced from a lambda expression must be final or effectively final",
  "why": "i++ reassigns i, so i is not effectively final and no lambda may capture it. A for-each loop works, because each pass declares a fresh variable that is never reassigned."
}
```

```predict-output
{
  "title": "A return inside try",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(pick());",
    "    }",
    "",
    "    static String pick() {",
    "        try {",
    "            return \"try\";",
    "        } finally {",
    "            System.out.println(\"finally\");",
    "        }",
    "    }",
    "}"
  ],
  "options": ["try", "finally, then try", "try, then finally"],
  "answer": 1,
  "output": ["finally", "try"],
  "why": "return \"try\" works out the value, then the finally block runs before pick() actually returns. main can print the value only after pick() has finished."
}
```

## In the interview

### "What is the difference between final, finally and finalize?"

They are unrelated. `final` is a modifier: a final variable can be assigned only once, a final method can't be overridden, and a final class can't be extended. `finally` is the block of a `try` statement that runs however the `try` ends, normally, by `return` or by an exception, so it holds cleanup such as closing a file. `finalize()` was a method on `Object` that the garbage collector might call before reclaiming an object, with no promise of when or whether. It was deprecated in Java 9 and marked for removal in Java 18.

**Next they ask:** "Does `finally` always run?" It runs however the `try` block ends, but not if the JVM stops first: `System.exit()` inside the `try`, or the process being killed, skips it.

### "Why is String final?"

Because Java relies on Strings never changing, and `final` guarantees no subclass can break that. If you could extend String, a subclass could override its methods to act like a changeable string and be passed anywhere a String is expected. Then the String pool couldn't safely share one object between literals, a HashMap key's hash code could change after it was stored, a file name checked by security code could change after the check, and Strings couldn't be shared between threads without locks. Final means every String is the JDK's own immutable String.

**Next they ask:** "So does making a class final make it immutable?" No. `final` on a class only stops subclassing. An immutable class also needs private final fields, no setters and defensive copies of anything mutable it takes in or hands out.

> [!INTERVIEW]
> When you say "final means it can't change", add "the variable, not the object" in the same breath. The next question is usually about a final List, and that phrase is the answer.

## Key takeaways

- A final variable is assigned exactly once, and the compiler rejects any second assignment.
- On a reference, `final` locks the arrow, not the object, so a final List can grow and a final array's slots can change.
- A blank final field must be assigned exactly once on every path through every constructor.
- A lambda may use only local variables that are final or effectively final, because it holds a copy of their values.
- A final method can't be overridden and a final class can't be extended; `String` and `Integer` are final classes.
- `finally` runs cleanup however a `try` ends, while `finalize()` was never a destructor and is deprecated for removal.

## Test your knowledge

```lesson-check
{
  "id": "oop-17-final-array",
  "label": "Quick check",
  "question": "final int[] a = {1, 2}; Which of these lines compiles?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "a = new int[] {3, 4};", "feedback": "No. That re-points the final variable a, which is exactly what final forbids." },
    { "id": "b", "text": "a[0] = 3;", "feedback": "Correct. final locks the arrow in a. The array's slots are not final, so they can change." },
    { "id": "c", "text": "Neither, because a final array can't change.", "feedback": "No. final protects the variable, not the object it points at, and an array is an object." }
  ]
}
```

```lesson-check
{
  "id": "oop-17-blank-final",
  "label": "Quick check",
  "question": "A class declares private final long limit; with no initializer. What must each of its constructors do?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Nothing. limit starts at 0 like any long field.", "feedback": "No. A blank final has no default you can rely on: the class doesn't compile until every constructor assigns it." },
    { "id": "b", "text": "Assign it at least once. Later assignments replace the value.", "feedback": "No. A second assignment is a compile error: \"variable limit might already have been assigned\"." },
    { "id": "c", "text": "Assign it exactly once, on every path.", "feedback": "Correct. The compiler checks every path through every constructor for exactly one assignment." }
  ]
}
```

```lesson-check
{
  "id": "oop-17-why-string-final",
  "label": "Quick check",
  "question": "Why is the String class final?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "So no subclass can act like a String that changes, which the pool, hashing and security checks rely on.", "feedback": "Correct. final guarantees that every String really is the JDK's own immutable String." },
    { "id": "b", "text": "Because a final class makes its fields immutable.", "feedback": "No. final on a class only stops subclassing. String is immutable because its fields are private and none of its methods change its characters." },
    { "id": "c", "text": "So that calls to its methods run faster.", "feedback": "No. Speed is not the reason. The guarantee that no String can change is." }
  ]
}
```
