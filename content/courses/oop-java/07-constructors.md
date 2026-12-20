---
title: "Constructors and initialization order"
description: "What runs between new and a finished object: default values, field initializers and instance blocks in source order, then the constructor body, and how this(...) chains constructors."
section: "Objects and Memory"
order: 7
---

Here is a small class that surprises most people the first time they run it:

```java
class Account {
    String owner;

    {
        System.out.println("owner is " + owner);
    }

    Account(String owner) {
        this.owner = owner;
    }
}

new Account("Asha");   // prints: owner is null
```

You passed `"Asha"` to the constructor, and code inside the class printed `null`. Nothing is broken. That bare pair of braces ran before the constructor's body, at a moment when `owner` already existed but held only its default value.

Java builds every object in the same fixed order of steps. Once you know the order, you can predict what any class prints while it is being built, which interviewers love to ask, and you'll know where to put the code that makes a new object valid.

> [!IDEA]
> Building an object is a fixed sequence: every field gets its default value, then field initializers and instance blocks run in source order, then the constructor body runs.

## A constructor finishes an object that already exists

A constructor is the code that `new` runs to set up a fresh object. It looks like a method with two differences: its name is exactly the class's name, and it has no return type, not even `void`. It returns nothing because it doesn't make the object. `new` makes the object and hands back the reference; the constructor only fills it in.

By the time the constructor's first line runs, the object is already on the heap and every field holds its default value: 0 for numbers, `false` for booleans, `null` for references ([lesson 02](/learn/oop-java/02-classes-and-objects)). This program prints the fields before the constructor sets them, then asks for an account that should never exist:

```java title="Open.java"
public class Open {
    public static void main(String[] args) {
        Account a = new Account("Asha", 500);
        System.out.println(a.owner() + " has " + a.balance());
        Account b = new Account("Ravi", -100);
        System.out.println(b.owner() + " has " + b.balance());
    }
}

class Account {
    private String owner;
    private long balance;

    Account(String owner, long balance) {
        System.out.println("fields at start: " + this.owner + ", " + this.balance);
        if (balance < 0) {
            throw new IllegalArgumentException("balance must not be negative");
        }
        this.owner = owner;
        this.balance = balance;
    }

    String owner() { return owner; }
    long balance() { return balance; }
}
```

```text title="Output"
fields at start: null, 0
Asha has 500
fields at start: null, 0
Exception in thread "main" java.lang.IllegalArgumentException: balance must not be negative
	at Account.<init>(Open.java:17)
```

Both calls start the same way, with `null` and `0`: the fields were there before any of your code ran. The first call passes the check and fills both fields. The second throws before setting anything, and because the constructor never finished, `new` never handed back a reference. `b` is never assigned, so no variable anywhere can hold an Account with a negative balance. That guarantee is why checks belong in the constructor ([lesson 11](/learn/oop-java/11-encapsulation-and-invariants)).

The stack trace calls the constructor `Account.<init>`. That's the name the JVM gives every constructor, whatever its class.

## Java adds a constructor only when you write none

`new` always runs a constructor, so every class has at least one. If you don't write any, the compiler adds one for you, called the default constructor. It takes no arguments and does nothing except call the constructor of the parent class, which here is `Object`, the class every Java class extends ([lesson 14](/learn/oop-java/14-constructors-in-a-hierarchy)). That's why this class, with no constructor in sight, can still be built with `new Dog()`:

```java
class Dog {
    String name;
    // the compiler adds:  Dog() { super(); }
}
```

The moment you write a constructor of your own, the compiler stops adding the default one. That's deliberate. Once `Account(String owner)` says an account needs an owner, a free constructor that needs nothing would let any caller skip that rule. So with only `Account(String owner)` declared, `new Account()` no longer compiles. If you want a no-argument constructor as well, you write it yourself.

## Constructors share one set of rules with this(...)

A class can declare several constructors, as long as their parameter lists differ, which is called overloading. The caller picks one by the arguments it passes: `new Account("Asha")` for an empty account, `new Account("Asha", 500)` for one that starts with money. The risk is that every constructor ends up with its own copy of the rules:

```java title="Bad: The same rules, written twice"
class Account {
    private final String owner;
    private long balance;

    Account(String owner) {
        if (owner == null || owner.isBlank()) {
            throw new IllegalArgumentException("owner is required");
        }
        this.owner = owner;
    }

    Account(String owner, long balance) {
        if (owner == null || owner.isBlank()) {
            throw new IllegalArgumentException("owner is required");
        }
        if (balance < 0) {
            throw new IllegalArgumentException("balance must not be negative");
        }
        this.owner = owner;
        this.balance = balance;
    }
}
```

Both constructors check the owner. The day that rule changes, say owners need at least two letters, someone updates one constructor and misses the other, and every account built the other way skips the new rule. The fix is to write the rules once and have the short constructor hand its work to the full one:

```java title="Good: One constructor holds the rules, the other chains to it"
class Account {
    private final String owner;
    private long balance;

    Account(String owner) {
        this(owner, 0);
    }

    Account(String owner, long balance) {
        if (owner == null || owner.isBlank()) {
            throw new IllegalArgumentException("owner is required");
        }
        if (balance < 0) {
            throw new IllegalArgumentException("balance must not be negative");
        }
        this.owner = owner;
        this.balance = balance;
    }
}
```

`this(owner, 0)` calls the other constructor of the same class, on the same object, passing 0 as the balance. Handing work from one constructor to another like this is called constructor chaining. The full constructor, the one that takes every value, holds every check, and the shorter ones only fill in defaults. A rule now lives in one place.

The call to `this(...)` has to be the constructor's first statement. Until the constructor it calls has finished, the object isn't set up, and Java won't let your code run first and see it half-built. Before Java 25 the rule had no exceptions: even a line that never touches the object, such as checking an argument, made the constructor fail to compile.

Java 25 relaxes it. Statements that don't touch the object being built, such as cleaning up or checking the arguments, may now come before `this(...)`. They still can't read the object's fields or call its methods, because it isn't set up yet. Here the short constructor trims the name and rejects a blank one before handing it on:

```java title="Signup.java" java25
public class Signup {
    public static void main(String[] args) {
        System.out.println(new Account("  Asha  ").owner());
        new Account("   ");
    }
}

class Account {
    private final String owner;
    private final long balance;

    Account(String owner) {
        String name = owner.strip();
        if (name.isEmpty()) {
            throw new IllegalArgumentException("owner is blank");
        }
        this(name, 0);
    }

    Account(String owner, long balance) {
        this.owner = owner;
        this.balance = balance;
    }

    String owner() { return owner; }
}
```

```text title="Output"
Asha
Exception in thread "main" java.lang.IllegalArgumentException: owner is blank
```

> [!NOTE]
> This program needs Java 25. On Java 21 the lines before `this(...)` don't compile, so the check goes in the full constructor instead.

## Initializers run between the defaults and the constructor body

A constructor isn't the only code that runs while an object is built. Two more kinds of code can sit directly in a class, outside any method:

- A **field initializer** is a value written on the field's declaration, such as `String currency = defaultCurrency();`. A field without one keeps its default until something assigns it.
- An **instance initializer block**, or instance block, is a bare pair of braces at the class level, like the one in the puzzle at the top. Its code runs for every new object.

Both run after the defaults and before the constructor body, top to bottom in the order they appear in the file. Here is everything together: two constructors joined by `this(owner, 0)`, a field initializer that prints, and an instance block. Step through `new Account("Asha")` and watch the stack on the left, where each constructor gets its own frame and both frames' `this` point at the same object.

```heap-view
{
  "title": "new Account(\"Asha\"), one step at a time",
  "code": [
    "class Account {",
    "    String owner;",
    "    long balance;",
    "    String currency = defaultCurrency();",
    "",
    "    {",
    "        System.out.println(\"block: \" + owner);",
    "    }",
    "    Account(String owner) {",
    "        this(owner, 0);",
    "        System.out.println(\"one-arg body\");",
    "    }",
    "    Account(String owner, long balance) {",
    "        this.owner = owner;",
    "        this.balance = balance;",
    "        System.out.println(\"two-arg body\");",
    "    }",
    "    String defaultCurrency() {",
    "        System.out.println(\"field initializer\");",
    "        return \"INR\";",
    "    }",
    "    public static void main(String[] args) {",
    "        Account a = new Account(\"Asha\");",
    "    }",
    "}"
  ],
  "steps": [
    {
      "line": 23,
      "caption": "new reserves one Account with every field at its default, then calls Account(String), whose this points at it.",
      "stack": [
        { "frame": "main" },
        { "frame": "Account(String)", "vars": { "this": "@acc", "owner": "\"Asha\"" } }
      ],
      "heap": [{ "id": "acc", "class": "Account", "fields": { "owner": null, "balance": 0, "currency": null } }]
    },
    {
      "line": 10,
      "caption": "this(owner, 0) calls the two-arg constructor on the same object. Account(String) waits, its own line not yet run.",
      "stack": [
        { "frame": "main" },
        { "frame": "Account(String)", "vars": { "this": "@acc", "owner": "\"Asha\"" } },
        { "frame": "Account(String, long)", "vars": { "this": "@acc", "owner": "\"Asha\"", "balance": 0 } }
      ],
      "heap": [{ "id": "acc", "class": "Account", "fields": { "owner": null, "balance": 0, "currency": null } }]
    },
    {
      "line": 4,
      "caption": "This constructor has no this(...), so before its body it runs the initializers, top to bottom. currency gets INR.",
      "stack": [
        { "frame": "main" },
        { "frame": "Account(String)", "vars": { "this": "@acc", "owner": "\"Asha\"" } },
        { "frame": "Account(String, long)", "vars": { "this": "@acc", "owner": "\"Asha\"", "balance": 0 } }
      ],
      "heap": [{ "id": "acc", "class": "Account", "fields": { "owner": null, "balance": 0, "currency": "\"INR\"" } }],
      "out": ["field initializer"]
    },
    {
      "line": 7,
      "caption": "The instance block comes next in the file. owner is still null, because no constructor body has run yet.",
      "stack": [
        { "frame": "main" },
        { "frame": "Account(String)", "vars": { "this": "@acc", "owner": "\"Asha\"" } },
        { "frame": "Account(String, long)", "vars": { "this": "@acc", "owner": "\"Asha\"", "balance": 0 } }
      ],
      "heap": [{ "id": "acc", "class": "Account", "fields": { "owner": null, "balance": 0, "currency": "\"INR\"" } }],
      "out": ["block: null"]
    },
    {
      "line": 16,
      "caption": "Only now does a constructor body run. It sets owner to Asha and balance to 0, then prints.",
      "stack": [
        { "frame": "main" },
        { "frame": "Account(String)", "vars": { "this": "@acc", "owner": "\"Asha\"" } },
        { "frame": "Account(String, long)", "vars": { "this": "@acc", "owner": "\"Asha\"", "balance": 0 } }
      ],
      "heap": [{ "id": "acc", "class": "Account", "fields": { "owner": "\"Asha\"", "balance": 0, "currency": "\"INR\"" } }],
      "out": ["two-arg body"]
    },
    {
      "line": 11,
      "caption": "The two-arg constructor returns, and the rest of Account(String) runs. The constructor you called finishes last.",
      "stack": [
        { "frame": "main" },
        { "frame": "Account(String)", "vars": { "this": "@acc", "owner": "\"Asha\"" } }
      ],
      "heap": [{ "id": "acc", "class": "Account", "fields": { "owner": "\"Asha\"", "balance": 0, "currency": "\"INR\"" } }],
      "out": ["one-arg body"]
    },
    {
      "line": 23,
      "caption": "Every constructor has returned, so new hands back the arrow. a never sees a half-built Account.",
      "stack": [{ "frame": "main", "vars": { "a": "@acc" } }],
      "heap": [{ "id": "acc", "class": "Account", "fields": { "owner": "\"Asha\"", "balance": 0, "currency": "\"INR\"" } }]
    }
  ]
}
```

Read the console from top to bottom and you have the order for any object: initializers and blocks in source order, then the constructor bodies, with the one you called finishing last because `this(...)` handed control away before its own line could run.

## Initializers run once, whichever constructor you call

Why did the block run inside the two-arg constructor, not the one you called? Because the compiler doesn't keep initializers as separate code. It copies every field initializer and instance block, in source order, into the start of each constructor that doesn't begin with `this(...)`, right after the call to the parent's constructor. The two-arg constructor from the heap view compiles to roughly this:

```java
Account(String owner, long balance) {
    super();                                    // Object's constructor runs first
    currency = defaultCurrency();               // copied in: the field initializer,
    System.out.println("block: " + this.owner); // then the instance block
    this.owner = owner;                         // then the body you wrote
    this.balance = balance;
    System.out.println("two-arg body");
}
```

`Account(String)` starts with `this(...)`, so it gets no copy: the constructor it calls will run them. A chain of constructors always ends at one that calls the parent's constructor, and that's where the initializers run. So they run exactly once per object, whichever constructor you call.

> [!TIP]
> Give a class one full constructor that takes every field and checks every rule, and chain the others to it. Instance blocks are rare in real code, because a field initializer or the full constructor says the same thing more plainly.

## Common mistakes

Three traps interviewers use. Try each one before you reveal the answer.

```predict-output
{
  "title": "Write one constructor, lose another",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Account a = new Account();",
    "        System.out.println(a.balance);",
    "    }",
    "}",
    "",
    "class Account {",
    "    String owner;",
    "    long balance;",
    "    Account(String owner) { this.owner = owner; }",
    "}"
  ],
  "options": ["0", "null", "Compile error"],
  "answer": 2,
  "error": "error: constructor Account in class Account cannot be applied to given types",
  "why": "Declaring Account(String) stopped the compiler from adding the default constructor. No constructor takes zero arguments, so new Account() does not compile."
}
```

```predict-output
{
  "title": "A constructor with a return type",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Account a = new Account();",
    "        System.out.println(a.owner);",
    "    }",
    "}",
    "",
    "class Account {",
    "    String owner = \"nobody\";",
    "",
    "    void Account() {",
    "        owner = \"Asha\";",
    "        System.out.println(\"built\");",
    "    }",
    "}"
  ],
  "options": ["built, then Asha", "nobody", "Compile error"],
  "answer": 1,
  "output": ["nobody"],
  "why": "void makes Account() an ordinary method that happens to share the class's name. The class declares no constructor, so the compiler adds the default one, and nothing calls the method."
}
```

```predict-output
{
  "title": "A block above its field",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new Account().balance);",
    "    }",
    "}",
    "",
    "class Account {",
    "    {",
    "        balance = 500;",
    "    }",
    "    long balance = 100;",
    "}"
  ],
  "options": ["500", "100", "0", "Compile error"],
  "answer": 1,
  "output": ["100"],
  "why": "Initializers and blocks run in source order. The block sets 500 first, then the field's own initializer sets 100. A block may assign a field declared below it, but not read it."
}
```

## In the interview

### "Can a constructor be private, final or static? Can it return a value?"

Private, yes: a private constructor stops other classes from calling `new`, so the class can hand out objects through a static method of its own, or refuse to be built at all, like a class of static helpers. Final, static and abstract, no. Constructors are never inherited, so there is nothing to override or leave abstract, and `final` would mean nothing. Static code runs without an object, and a constructor exists to set one up. It has no return type, so it can't return a value: `new` returns the reference, and a bare `return;` only ends it early.

**Next they ask:** "If the only constructor is private, how does anyone get an object?" Code inside the class can still call it. A static method such as `Account.open("Asha")` calls `new` itself and returns the result ([lesson 08](/learn/oop-java/08-static)).

### "What is constructor chaining?"

One constructor handing its work to another: `this(...)` calls a constructor of the same class, and `super(...)` calls one of the parent class. The usual design is one full constructor that holds every check, and shorter ones that fill in defaults and chain to it, like `Account(String owner)` calling `this(owner, 0)`. The call must be the first statement, though Java 25 allows statements before it that don't touch the object. Field initializers and instance blocks run once, in the constructor that doesn't start with `this(...)`, so chaining never runs them twice.

**Next they ask:** "Can two constructors call each other?" Not in a loop. If `Account()` calls `this(0)` and `Account(long)` calls `this()`, the chain never reaches the parent's constructor, so the compiler rejects it with "recursive constructor invocation".

> [!INTERVIEW]
> Interviewers often hand you a class full of print statements and ask for the output. Walk it in order: defaults, then the parent's constructor, then initializers and blocks top to bottom, then the constructor body.

## Key takeaways

- `new` creates the object with every field at its default (0, `false`, `null`) before any of your code runs.
- Field initializers and instance blocks run next, top to bottom in source order, and the constructor body runs last.
- The compiler adds a no-argument default constructor only to a class that declares none, so writing any constructor makes `new Account()` stop compiling.
- `this(...)` hands the work to another constructor of the same class. Keep the rules in one full constructor and chain the others to it.
- `this(...)` must be a constructor's first statement; Java 25 allows statements before it that don't touch the object.
- A constructor has no return type, and it can be private but never final, static or abstract.

## Test your knowledge

```lesson-check
{
  "id": "oop-07-block-sees-null",
  "label": "Quick check",
  "question": "Why does the instance block in the puzzle at the top print null?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "owner does not exist yet when the block runs.", "feedback": "No. The field exists from the moment new reserves the object. It just holds its default." },
    { "id": "b", "text": "The block runs before the constructor body, so owner still holds its default.", "feedback": "Correct. Defaults first, then initializers and blocks, then the body that sets owner." },
    { "id": "c", "text": "The constructor's parameter owner hides the field from the block.", "feedback": "No. The block never sees the constructor's parameters. It reads the field, which nothing has assigned yet." }
  ]
}
```

```lesson-check
{
  "id": "oop-07-default-constructor",
  "label": "Quick check",
  "question": "A class declares only Account(String owner). When does the compiler add a no-argument constructor to it?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Never. It adds one only to a class that declares no constructor.", "feedback": "Correct. Writing any constructor turns the default one off, so new Account() does not compile." },
    { "id": "b", "text": "Always, so new Account() keeps working.", "feedback": "No. The default constructor is added only when the class has none of its own." },
    { "id": "c", "text": "Only if every field has an initializer.", "feedback": "No. Initializers play no part. The only question is whether the class declares any constructor." }
  ]
}
```

```lesson-check
{
  "id": "oop-07-block-runs-once",
  "label": "Quick check",
  "question": "Account(String) starts with this(owner, 0), and Account has one instance block. How many times does the block run for new Account(\"Asha\")?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Twice, once for each constructor.", "feedback": "No. Only a constructor that does not start with this(...) gets a copy of the block." },
    { "id": "b", "text": "Never, because chaining skips the block.", "feedback": "No. The two-arg constructor runs it, right before its own body." },
    { "id": "c", "text": "Once, inside the two-arg constructor, before its body.", "feedback": "Correct. The chain ends at the two-arg constructor, which runs every initializer once." }
  ]
}
```
