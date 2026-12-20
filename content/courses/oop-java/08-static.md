---
title: "static: it belongs to the class"
description: "A static field exists once, on the class, and every object shares it. A static method has no this. Why main is static, when static blocks run, and why shared static state bites."
section: "Objects and Memory"
order: 8
---

Say you want every bank account to know how many accounts the bank has opened. The obvious first try is to give `Account` a field called `count` and have the constructor add one to it. Then you open two accounts and ask the second one:

```java
Account a = new Account(100);   // the constructor runs count++
Account b = new Account(50);    // and runs it again
System.out.println(b.count);    // prints 1
```

Two accounts were opened, yet the count is 1. The fix is one keyword, `static`, the same word you have typed in front of every `main` method. The idea behind it also explains the error nearly everyone meets in their first week of Java: "non-static variable cannot be referenced from a static context".

> [!IDEA]
> A static member exists once, on the class, and every object shares it. A static method runs without an object, so it has no `this`.

## Each object gets its own copy of an instance field

Here is the first try as a complete program. Watch what the two accounts report:

```java title="Opening.java"
public class Opening {
    public static void main(String[] args) {
        Account a = new Account(100);
        Account b = new Account(50);
        System.out.println(a.count + " " + b.count);
    }
}

class Account {
    int count;
    long balance;

    Account(long balance) {
        this.balance = balance;
        count++;
    }
}
```

```text title="Output"
1 1
```

A field declared without `static` is an instance field: every object made with `new` gets its own copy, and that copy starts at its default value, which is 0 for numbers. So `count++` bumped the new object's own count from 0 to 1. The second `new` built a second object with a second count, which also went from 0 to 1. Nothing ever reached 2, because there were two counters.

That is exactly right for `balance`, since each account should have its own. It is wrong for `count`, which describes all the accounts together, not any single one.

## A static field exists once, on the class

Put `static` in front of the field and it stops belonging to the objects. Before a program first uses a class, the JVM loads it: it reads the class's code into memory once, and it sets aside room for each static field, also once. Objects come and go, but there is only ever one `Account.count`. A static field is also called a class variable, and an instance field an instance variable. Here is the same program with that one word added:

```java title="Counting.java"
public class Counting {
    public static void main(String[] args) {
        Account a = new Account(100);
        Account b = new Account(50);
        System.out.println(Account.count);
        System.out.println(a.balance + " " + b.balance);
    }
}

class Account {
    static int count;
    long balance;

    Account(long balance) {
        this.balance = balance;
        count++;
    }
}
```

```text title="Output"
2
100 50
```

`Account.count` names the class, not an object, so reading it needs no object at all. The constructor's `count++` didn't change: inside `Account`'s own code, a bare `count` now means the one on the class.

Here is the same idea in memory. This version puts `main` inside `Account`, which Java allows, so the whole class fits on one screen. Step through it and watch the class area under the stack: it holds `count`, while each object on the heap holds only its `balance`.

```heap-view
{
  "title": "One count on the class, one balance per object",
  "code": [
    "class Account {",
    "    static int count;",
    "    long balance;",
    "",
    "    Account(long balance) {",
    "        this.balance = balance;",
    "        count++;",
    "    }",
    "",
    "    void deposit(long amount) {",
    "        balance += amount;",
    "    }",
    "",
    "    public static void main(String[] args) {",
    "        Account a = new Account(100);",
    "        Account b = new Account(50);",
    "        a.deposit(25);",
    "        System.out.println(Account.count);",
    "    }",
    "}"
  ],
  "steps": [
    {
      "line": 14,
      "caption": "To run main, the JVM first loads Account and makes its one static count. No Account object exists yet.",
      "stack": [{ "frame": "main", "vars": {} }],
      "statics": [{ "class": "Account", "fields": { "count": 0 } }],
      "heap": []
    },
    {
      "line": 15,
      "caption": "new builds an object that holds only a balance. The constructor's count++ bumps the counter on the class.",
      "stack": [{ "frame": "main", "vars": { "a": "@acc1" } }],
      "statics": [{ "class": "Account", "fields": { "count": 1 } }],
      "heap": [{ "id": "acc1", "class": "Account", "fields": { "balance": 100 } }]
    },
    {
      "line": 16,
      "caption": "A second object gets its own balance. There is still exactly one count, and it now says 2.",
      "stack": [{ "frame": "main", "vars": { "a": "@acc1", "b": "@acc2" } }],
      "statics": [{ "class": "Account", "fields": { "count": 2 } }],
      "heap": [
        { "id": "acc1", "class": "Account", "fields": { "balance": 100 } },
        { "id": "acc2", "class": "Account", "fields": { "balance": 50 } }
      ]
    },
    {
      "line": 11,
      "caption": "An instance method's frame gets this, the arrow to the object it was called on. Here balance means this.balance.",
      "stack": [
        { "frame": "main", "vars": { "a": "@acc1", "b": "@acc2" } },
        { "frame": "deposit(long amount)", "vars": { "this": "@acc1", "amount": 25 } }
      ],
      "statics": [{ "class": "Account", "fields": { "count": 2 } }],
      "heap": [
        { "id": "acc1", "class": "Account", "fields": { "balance": 125 } },
        { "id": "acc2", "class": "Account", "fields": { "balance": 50 } }
      ]
    },
    {
      "line": 18,
      "caption": "main is static, so its frame never had a this. Account.count needs none, but a bare balance here would not compile.",
      "stack": [{ "frame": "main", "vars": { "a": "@acc1", "b": "@acc2" } }],
      "statics": [{ "class": "Account", "fields": { "count": 2 } }],
      "heap": [
        { "id": "acc1", "class": "Account", "fields": { "balance": 125 } },
        { "id": "acc2", "class": "Account", "fields": { "balance": 50 } }
      ],
      "out": ["2"]
    }
  ]
}
```

The objects never held a `count` at all. That is the picture to keep whenever you see `static`: a field outside every object, owned by the class itself. Look at the frames too. The `deposit` frame had a `this`, and `main`'s never did.

> [!NOTE]
> The class area is this guide's picture, and the JVM specification leaves the real layout to each JVM. In HotSpot, the standard JVM, static fields are stored with the class's `Class` object on the heap. What matters for your code is the count: one copy per class.

## A static method has no this

[Lesson 05](/learn/oop-java/05-methods-and-this) showed that every instance method gets a hidden parameter, `this`, the arrow to the object the method was called on. A static method is called on the class instead, as in `Math.max(3, 7)` or `Integer.parseInt("42")`, so there is no object and no `this`. Code inside a static method or a static block is called a static context. `main` is static, which is why this program fails even though `main` sits inside `Account`:

```java title="Account.java"
public class Account {
    static int count;
    long balance;

    public static void main(String[] args) {
        System.out.println(count);
        System.out.println(balance);
        System.out.println(this.balance);
    }
}
```

```text title="Output"
Account.java:7: error: non-static variable balance cannot be referenced from a static context
        System.out.println(balance);
                           ^
Account.java:8: error: non-static variable this cannot be referenced from a static context
        System.out.println(this.balance);
                           ^
2 errors
error: compilation failed
```

Line 6 compiles, because `count` belongs to the class and there is exactly one. Line 7 asks for `balance`, and the compiler's real question is: whose? There might be no accounts yet, or a thousand, and with no `this` there is no way to pick one. Line 8 says it outright: in a static context, `this` does not exist. The fix is to make or receive an object and name it:

```java title="Good: Make an account, then use its balance"
Account mine = new Account();
mine.balance = 100;
System.out.println(mine.balance);
```

The rule only works in one direction. Instance code can always reach static members, because there is just one of each. Static code can reach instance members only through an object:

| Code in | reaching a static member | reaching an instance member |
| --- | --- | --- |
| an instance method | directly: `count` | directly, through `this`: `balance` |
| a static method | directly: `count` | only through an object: `mine.balance` |

## A static factory makes the objects

A static method is the right tool when the job doesn't belong to any one object. Making objects is the classic case: you can't ask an account to open the first account, because there isn't one yet. A static method that builds and returns objects is called a static factory. Here `Account.open` checks the first deposit, numbers the account and builds it. The constructor is `private`, so `open` is the only way in. Switch tabs to see `Bank.java`:

```java title="Account.java"
public class Account {
    private static int opened;

    private int number;
    private long balance;

    private Account(int number, long balance) {
        this.number = number;
        this.balance = balance;
    }

    public static Account open(long firstDeposit) {
        if (firstDeposit <= 0) {
            throw new IllegalArgumentException("first deposit must be positive");
        }
        opened++;
        return new Account(opened, firstDeposit);
    }

    public static int total() {
        return opened;
    }

    public String describe() {
        return "Account " + number + ": " + balance;
    }
}
```

```java title="Bank.java"
public class Bank {
    public static void main(String[] args) {
        Account asha = Account.open(1_000);
        Account ravi = Account.open(250);
        System.out.println(asha.describe());
        System.out.println(ravi.describe());
        System.out.println(Account.total() + " accounts opened");
        Account.open(0);
    }
}
```

```text title="Output"
Account 1: 1000
Account 2: 250
2 accounts opened
Exception in thread "main" java.lang.IllegalArgumentException: first deposit must be positive
```

`open` and `total` both work on the class's one `opened` field. Once `open` has called `new`, everything else is an instance: `describe()` reads that one account's `number` and `balance` through `this`. Because the constructor is private, writing `new Account(...)` in `Bank` would not compile, so no caller can skip the check. The JDK is full of static factories, such as `List.of(...)` and `Integer.valueOf(...)`, and [lesson 46](/learn/oop-java/46-factory-method) covers what they can do that constructors can't.

## A static block runs once, when the class is first used

Sometimes the static fields need setup that one expression can't do, such as reading a setting or filling a lookup table. A static block, written `static { ... }`, holds that code. It runs when the JVM initializes the class: the one moment, after loading, when the static fields get their starting values and the static blocks run. Each class is initialized only once. Watch when that happens:

```java title="Loading.java"
public class Loading {
    public static void main(String[] args) {
        System.out.println("main starts");
        new Account();
        new Account();
        System.out.println("count: " + Account.count);
    }
}

class Account {
    static int count;

    static {
        System.out.println("Account class loaded");
    }

    Account() {
        count++;
        System.out.println("new Account");
    }
}
```

```text title="Output"
main starts
Account class loaded
new Account
new Account
count: 2
```

`main starts` printed first, so the block did not run when the program started. It ran once, just before the first `new Account()`, and never again. Calling a static method or using a static field also counts as a first use, with one exception you'll meet in the mistakes below. Static field initializers, such as `static int count = 0;`, and static blocks run top to bottom in the order they are written.

Compare that with the instance setup in [lesson 07](/learn/oop-java/07-constructors), which runs for every new object. Static setup runs once for the whole class. In the heap view, `main` lived inside `Account`, so running `main` was itself a use of the class, and that's why `count` was already there at the first step.

## Static state is shared by every test and thread

One copy for everyone is exactly what you wanted for the counter, and it is also the danger. Here is a small test, run twice in one program, the way a test runner runs a suite:

```java title="Tests.java"
public class Tests {
    public static void main(String[] args) {
        firstAccountIsNumberOne();
        firstAccountIsNumberOne();
    }

    static void firstAccountIsNumberOne() {
        int number = Account.open(100).number();
        System.out.println(number == 1 ? "pass" : "FAIL: got " + number);
    }
}

class Account {
    private static int opened;

    private int number;
    private long balance;

    private Account(int number, long balance) {
        this.number = number;
        this.balance = balance;
    }

    static Account open(long firstDeposit) {
        opened++;
        return new Account(opened, firstDeposit);
    }

    int number() { return number; }
}
```

```text title="Output"
pass
FAIL: got 2
```

The test is correct, and it passes when it runs alone. Run after another test, it fails, because `opened` lives on the class, and the class was loaded once for the whole run. Test runners such as JUnit usually run a whole suite in one JVM, so whatever one test leaves in a static field, the next one inherits. A test whose result depends on what ran before it is one of the most tiring bugs to chase.

Threads share it too. `opened++` is three steps: read the value, add one, write it back. Two threads opening accounts at the same moment can both read 4 and both write 5, and two accounts end up numbered 5. A Singleton, a class that keeps its only instance in a static field, inherits both problems, which is why it is so often argued about ([lesson 45](/learn/oop-java/45-singleton)).

> [!TIP]
> Static is safe for things that never change or hold no state: constants such as `static final long MAX_DEPOSIT`, factories such as `open`, and helpers such as `Math.max`. Treat a static field that changes as a warning sign.

## Common mistakes

Four traps interviewers like. Try each one before you reveal the answer.

```predict-output
{
  "title": "Calling an instance method from main",
  "code": [
    "public class Account {",
    "    long balance;",
    "",
    "    void deposit(long amount) {",
    "        balance += amount;",
    "    }",
    "",
    "    public static void main(String[] args) {",
    "        deposit(100);",
    "        System.out.println(\"Deposited\");",
    "    }",
    "}"
  ],
  "options": ["Deposited", "Compile error", "NullPointerException"],
  "answer": 1,
  "error": "error: non-static method deposit(long) cannot be referenced from a static context",
  "why": "A plain deposit(100) means this.deposit(100), and static main has no this. Into which account? Make one first: new Account().deposit(100)."
}
```

```predict-output
{
  "title": "Writing a static field through one object",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Account a = new Account();",
    "        Account b = new Account();",
    "        a.count = 10;",
    "        System.out.println(b.count);",
    "    }",
    "}",
    "",
    "class Account {",
    "    static int count;",
    "}"
  ],
  "options": ["0", "10", "Compile error"],
  "answer": 1,
  "output": ["10"],
  "why": "a.count compiles to Account.count. There is only one count, so writing it through a changes it for b and every other account. Write Account.count so the code says what it does."
}
```

```predict-output
{
  "title": "A static method on a null reference",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Account a = null;",
    "        System.out.println(a.count());",
    "    }",
    "}",
    "",
    "class Account {",
    "    static int count;",
    "",
    "    static int count() {",
    "        return count;",
    "    }",
    "}"
  ],
  "options": ["0", "NullPointerException", "Compile error"],
  "answer": 0,
  "output": ["0"],
  "why": "count() is static, so the compiler turns a.count() into Account.count(), using only a's declared type. The arrow is never followed, so null doesn't matter."
}
```

```predict-output
{
  "title": "Reading a constant",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(Account.LIMIT);",
    "        System.out.println(Account.count);",
    "    }",
    "}",
    "",
    "class Account {",
    "    static final int LIMIT = 5;",
    "    static int count;",
    "",
    "    static {",
    "        System.out.println(\"Account loaded\");",
    "    }",
    "}"
  ],
  "question": "In what order are the lines printed?",
  "options": ["Account loaded, 5, 0", "5, Account loaded, 0", "5, 0"],
  "answer": 1,
  "output": ["5", "Account loaded", "0"],
  "why": "LIMIT is a constant whose value the compiler knows, so it copies 5 into Main and never touches Account. Reading count is the class's first real use, which runs the static block."
}
```

## In the interview

### "Why is `main` static?"

The JVM has to call `main` before any object of your program exists. A static method can be called on the class alone, so the launcher just loads the class and calls `main(args)`, without having to pick a constructor or invent its arguments. That is also why `main` can't use instance fields directly: it has no `this`, so it creates the objects it needs. Since Java 25 the launcher also accepts an instance `void main()`: it creates the object with the no-argument constructor, then calls `main` on it.

**Next they ask:** "Can you use `this` inside a static method?" No. `this` is the object a method was called on, and a static method wasn't called on one, so `this.balance` in `main` is a compile error.

### "Can you override a static method?"

No. Overriding means the object's class picks the method at run time, and a static method isn't called on an object. A subclass may declare a static method with the same signature, but that hides the parent's method instead of overriding it: the compiler picks the version from the type the variable was declared with. With a static `describe()` in both classes, `Animal a = new Dog(); a.describe()` runs Animal's. Putting `@Override` on it does not compile. [Lesson 16](/learn/oop-java/16-hiding-and-private-methods) covers hiding in full.

**Next they ask:** "Can a static method be overloaded?" Yes. Overloads are chosen at compile time from the argument types, which works the same for static methods: `Math.max` has versions for `int`, `long`, `float` and `double`.

### "When do static blocks run?"

Once per class, when the JVM initializes it, which happens just before the class is first used: the first `new`, the first static method call, or the first read or write of a static field that isn't a compile-time constant. Not when the program starts, and never again afterwards. Static field initializers and static blocks run top to bottom in the order they are written, and a parent class is initialized before its child ([lesson 14](/learn/oop-java/14-constructors-in-a-hierarchy)).

**Next they ask:** "How is a static block different from an instance block?" A static block runs once, for the class. An instance block, written `{ ... }` without `static`, runs as part of every `new`, before the constructor's own body.

## Key takeaways

- An instance field has one copy per object; a static field has one copy per class, shared by every object.
- Reach static members through the class name, as in `Account.count`. Going through a reference compiles, but it still means the class and ignores the object.
- A static method has no `this`, so it can use instance fields and methods only through an object it creates or is given.
- A static block runs once, just before the class is first used, never once per object.
- Static state that changes is shared by every test and every thread, so keep `static` for constants, factories and helpers that hold no state.

## Test your knowledge

```lesson-check
{
  "id": "oop-08-how-many-copies",
  "label": "Quick check",
  "question": "Account has static int count and long balance. After three new Account(...) calls, how many of each exist?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Three counts and three balances", "feedback": "No. Only instance fields are copied into each object. count is static, so it lives once, on the class." },
    { "id": "b", "text": "One count and three balances", "feedback": "Correct. Each object gets its own balance, and all three share the one count." },
    { "id": "c", "text": "One count and one balance", "feedback": "No. balance is an instance field, so each of the three objects has its own." }
  ]
}
```

```lesson-check
{
  "id": "oop-08-whose-balance",
  "label": "Quick check",
  "question": "Why does a bare balance inside static main fail to compile, even when main is inside Account?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "main has no this, so there is no account whose balance it could mean.", "feedback": "Correct. A static method runs on no object, so an instance field needs an object named in front of it." },
    { "id": "b", "text": "Static methods may only use local variables.", "feedback": "No. A static method can use static fields like count, and any object's fields through that object. Only a bare instance field fails." },
    { "id": "c", "text": "balance has not been given a value yet.", "feedback": "No. Fields start at default values. The compiler refuses because there is no this, not because of the value." }
  ]
}
```

```lesson-check
{
  "id": "oop-08-static-block-once",
  "label": "Quick check",
  "question": "Account has a static block that prints a line. main, in another class, creates three accounts. How often does the line print?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Three times, once per new Account()", "feedback": "No. That is an instance block. A static block runs once, for the class." },
    { "id": "b", "text": "Once, as soon as the program starts", "feedback": "No. The class is initialized just before its first use, so anything main prints first comes out before it." },
    { "id": "c", "text": "Once, just before the first account is made", "feedback": "Correct. The first new Account() initializes the class, and a class is initialized only once." }
  ]
}
```
