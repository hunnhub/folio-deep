---
title: "Exceptions are objects too"
description: "An exception is an object that travels up the call stack until a catch stops it. Learn how unwinding and finally work, and why its class decides what the compiler makes you handle."
section: "What Every Class Must Get Right"
order: 28
---

Both of these methods can fail, yet the compiler accepts only one of them:

```java
String load(Path file) {
    return Files.readString(file);   // error: unreported exception IOException
}

void withdraw(long amount) {
    throw new IllegalStateException("insufficient funds");   // compiles
}
```

The difference isn't how serious each failure is. It is the class of the exception each one throws. To see why, you need to know what an exception is: an ordinary object that Java carries up the chain of method calls until some method catches it.

> [!IDEA]
> An exception is an object thrown up the call stack until some method catches it, and its class decides whether the compiler makes you handle it.

## An exception is an object you throw

When something goes wrong, Java code creates an object describing the problem and throws it. It is made with `new`, like any object, and its class names the kind of problem. Here one is created, inspected, and only then thrown:

```java title="Thrown.java"
public class Thrown {
    public static void main(String[] args) {
        IllegalStateException e = new IllegalStateException("insufficient funds");
        System.out.println(e.getMessage());
        System.out.println(e.getClass().getName());
        System.out.println("about to throw");
        throw e;
    }
}
```

```text title="Output"
insufficient funds
java.lang.IllegalStateException
about to throw
Exception in thread "main" java.lang.IllegalStateException: insufficient funds
	at Thrown.main(Thrown.java:3)
```

Creating the exception changed nothing: the program printed its message and class and carried on, because until it is thrown, an exception is just an object on the heap. `throw e` changes the flow. It stops the method at that line and hands the object to the JVM, which looks for code to catch it. Nothing did, so the JVM printed the exception and ended the program.

The `at` lines are the stack trace: the method calls in progress, innermost first. The trace says line 3, where the object was created, not 7, where it was thrown, because the constructor records it. That is why you create an exception where you throw it, with `throw new IllegalStateException(...)`.

## catch stops the exception, and the program carries on

To handle an exception, put the code that might throw in a `try` block, followed by a `catch` block. `catch (IllegalStateException e)` names the class it handles, and the variable `e` receives an arrow to the thrown object. Here is the account from [lesson 01](/learn/oop-java/01-why-objects), with a caller that catches the refusal:

```java title="Account.java"
public class Account {
    private long balance;

    public Account(long balance) {
        this.balance = balance;
    }

    public long balance() {
        return balance;
    }

    public void withdraw(long amount) {
        if (amount > balance) {
            throw new IllegalStateException("insufficient funds");
        }
        balance -= amount;
    }
}
```

```java title="Bank.java"
public class Bank {
    public static void main(String[] args) {
        Account account = new Account(700);
        try {
            account.withdraw(5_000);
            System.out.println("withdrew 5,000");
        } catch (IllegalStateException e) {
            System.out.println("refused: " + e.getMessage());
        }
        System.out.println("balance " + account.balance());
    }
}
```

```text title="Output"
refused: insufficient funds
balance 700
```

When `withdraw` throws, the rest of the try block is skipped, so `withdrew 5,000` never prints. Java runs the catch block, then continues after it. The balance is still 700, because `withdraw` threw before changing anything.

A catch also handles every subclass of its class, so `catch (RuntimeException e)` would catch this too. With several catch blocks, Java checks them from the top and runs only the first that matches.

> [!TIP]
> Catch the narrowest class you can handle. `catch (Exception e)` also catches every NullPointerException, hiding the bugs you most want to see.

## The stack unwinds until a catch, and finally runs on the way

Usually the method that throws is not the one that catches. Each method call gets a frame on the stack for its local variables, on top of its caller's frame. When a method throws and has no matching catch, Java abandons it: its frame is removed, and the exception arrives in the caller, at the line that made the call. The caller faces the same choice, catch it or be abandoned too. Removing frame after frame like this is called unwinding the stack.

Some code must run however a method ends, such as closing a file. That is what a `finally` block is for: it runs when the try block finishes, returns, or is left by an exception. Step through three nested calls on the account from above, and watch the frames come off the stack.

```heap-view
{
  "title": "One exception, three frames unwound",
  "code": [
    "public static void main(String[] args) {",
    "    Account acc = new Account(700);",
    "    try {",
    "        checkout(acc);",
    "    } catch (IllegalStateException e) {",
    "        System.out.println(\"main caught: \"",
    "                + e.getMessage());",
    "    }",
    "    System.out.println(\"main goes on\");",
    "}",
    "static void checkout(Account acc) {",
    "    try {",
    "        pay(acc);",
    "    } finally {",
    "        System.out.println(\"checkout: finally\");",
    "    }",
    "}",
    "static void pay(Account acc) {",
    "    try {",
    "        acc.withdraw(5_000);",
    "        System.out.println(\"pay: done\");",
    "    } finally {",
    "        System.out.println(\"pay: finally\");",
    "    }",
    "}"
  ],
  "steps": [
    {
      "line": 20,
      "caption": "main made an Account holding 700, then called checkout, which called pay, which called withdraw. Each call pushed a frame.",
      "stack": [
        { "frame": "main", "vars": { "acc": "@acc" } },
        { "frame": "checkout(Account acc)", "vars": { "acc": "@acc" } },
        { "frame": "pay(Account acc)", "vars": { "acc": "@acc" } },
        { "frame": "withdraw(long amount)", "vars": { "this": "@acc", "amount": 5000 } }
      ],
      "heap": [{ "id": "acc", "class": "Account", "fields": { "balance": 700 } }]
    },
    {
      "line": 20,
      "caption": "5,000 is more than 700, so withdraw creates an exception object on the heap and throws it, marked <thrown>. The balance is untouched.",
      "stack": [
        { "frame": "main", "vars": { "acc": "@acc" } },
        { "frame": "checkout(Account acc)", "vars": { "acc": "@acc" } },
        { "frame": "pay(Account acc)", "vars": { "acc": "@acc" } },
        { "frame": "withdraw(long amount)", "vars": { "this": "@acc", "amount": 5000, "<thrown>": "@ex" } }
      ],
      "heap": [
        { "id": "acc", "class": "Account", "fields": { "balance": 700 } },
        { "id": "ex", "class": "IllegalStateException", "fields": { "message": "\"insufficient funds\"", "stackTrace": "4 frames, from withdraw" } }
      ]
    },
    {
      "line": 23,
      "caption": "withdraw had no catch, so its frame is gone. pay has none either, so only its finally runs, while a hidden slot holds the exception.",
      "stack": [
        { "frame": "main", "vars": { "acc": "@acc" } },
        { "frame": "checkout(Account acc)", "vars": { "acc": "@acc" } },
        { "frame": "pay(Account acc)", "vars": { "acc": "@acc", "<thrown>": "@ex" } }
      ],
      "heap": [
        { "id": "acc", "class": "Account", "fields": { "balance": 700 } },
        { "id": "ex", "class": "IllegalStateException", "fields": { "message": "\"insufficient funds\"", "stackTrace": "4 frames, from withdraw" } }
      ],
      "out": ["pay: finally"]
    },
    {
      "line": 15,
      "caption": "pay's frame is gone and the exception moves up again. checkout has no catch either, so its finally runs before its frame goes too.",
      "stack": [
        { "frame": "main", "vars": { "acc": "@acc" } },
        { "frame": "checkout(Account acc)", "vars": { "acc": "@acc", "<thrown>": "@ex" } }
      ],
      "heap": [
        { "id": "acc", "class": "Account", "fields": { "balance": 700 } },
        { "id": "ex", "class": "IllegalStateException", "fields": { "message": "\"insufficient funds\"", "stackTrace": "4 frames, from withdraw" } }
      ],
      "out": ["checkout: finally"]
    },
    {
      "line": 6,
      "caption": "main's catch matches. e receives an arrow to the very object withdraw created, and the unwinding stops here.",
      "stack": [{ "frame": "main", "vars": { "acc": "@acc", "e": "@ex" } }],
      "heap": [
        { "id": "acc", "class": "Account", "fields": { "balance": 700 } },
        { "id": "ex", "class": "IllegalStateException", "fields": { "message": "\"insufficient funds\"", "stackTrace": "4 frames, from withdraw" } }
      ],
      "out": ["main caught: insufficient funds"]
    },
    {
      "line": 9,
      "caption": "After the catch, main carries on below it. e is out of scope, nothing reaches the exception, and the Account still holds 700.",
      "stack": [{ "frame": "main", "vars": { "acc": "@acc" } }],
      "heap": [
        { "id": "acc", "class": "Account", "fields": { "balance": 700 } },
        { "id": "ex", "class": "IllegalStateException", "fields": { "message": "\"insufficient funds\"", "stackTrace": "4 frames, from withdraw" } }
      ],
      "out": ["main goes on"]
    }
  ]
}
```

`pay: done` never printed: once a line in a try block throws, the rest of the block is skipped. The hidden slot is real. For each finally, the compiler adds an unnamed local variable that holds the exception while the finally code runs, then throws it again.

## The exception's class decides what the compiler checks

Every exception class descends from `Throwable`, and where it sits in this family decides whether the compiler makes callers deal with it. Step through it one branch at a time:

```class-diagram
{
  "title": "The Throwable family, checked and unchecked",
  "types": [
    { "name": "Throwable", "at": [1, 0], "members": ["+ getMessage() : String", "+ getCause() : Throwable", "+ getSuppressed() : Throwable[]", "+ printStackTrace() : void"] },
    { "name": "Error", "at": [0, 1] },
    { "name": "Exception", "at": [2, 1] },
    { "name": "StackOverflowError", "at": [0, 2] },
    { "name": "IOException", "at": [1, 2] },
    { "name": "InsufficientFundsException", "at": [2, 2], "members": ["- shortBy : long", "+ shortBy() : long"] },
    { "name": "RuntimeException", "at": [3, 2] },
    { "name": "NullPointerException", "at": [2, 3] },
    { "name": "IllegalArgumentException", "at": [3, 3] }
  ],
  "relations": [
    { "from": "Error", "to": "Throwable", "type": "extends" },
    { "from": "Exception", "to": "Throwable", "type": "extends" },
    { "from": "StackOverflowError", "to": "Error", "type": "extends" },
    { "from": "IOException", "to": "Exception", "type": "extends" },
    { "from": "InsufficientFundsException", "to": "Exception", "type": "extends" },
    { "from": "RuntimeException", "to": "Exception", "type": "extends" },
    { "from": "NullPointerException", "to": "RuntimeException", "type": "extends" },
    { "from": "IllegalArgumentException", "to": "RuntimeException", "type": "extends" }
  ],
  "steps": [
    {
      "show": ["Throwable", "Error", "Exception"],
      "focus": ["Throwable"],
      "caption": "Only a Throwable can be thrown. Each one carries a message, an optional cause and the stack trace of where it was made."
    },
    {
      "show": ["Throwable", "Error", "Exception", "IOException", "InsufficientFundsException"],
      "focus": ["Exception", "IOException", "InsufficientFundsException"],
      "caption": "Checked: Exception and every subclass outside the RuntimeException branch. Callers must catch them or declare them with throws."
    },
    {
      "show": ["Throwable", "Error", "Exception", "IOException", "InsufficientFundsException", "RuntimeException", "NullPointerException", "IllegalArgumentException"],
      "focus": ["RuntimeException", "NullPointerException", "IllegalArgumentException"],
      "caption": "Unchecked: RuntimeException and its subclasses. They usually mean a bug in the calling code, so the compiler does not track them."
    },
    {
      "show": ["Throwable", "Error", "Exception", "IOException", "InsufficientFundsException", "RuntimeException", "NullPointerException", "IllegalArgumentException", "StackOverflowError"],
      "focus": ["Error", "StackOverflowError"],
      "caption": "Also unchecked: an Error is a serious problem, usually the JVM running out of memory or stack. Ordinary code should not catch it."
    }
  ]
}
```

A checked exception is one the compiler tracks. Code that can throw one compiles only if it catches it or declares it in the method's signature with `throws`, which hands the duty to the callers. That rule is called "catch or declare". Unchecked exceptions get no such check.

That solves the opening puzzle. `Files.readString` declares `throws IOException`, a checked exception, so `load` must catch or declare it too. Declaring it is enough to compile:

```java
String load(Path file) throws IOException {
    return Files.readString(file);   // compiles: load's callers must now handle it
}
```

`IllegalStateException` is a `RuntimeException`, so the compiler never asked about `withdraw`.

The split has a reason. A checked exception is for a failure a correct program can still meet, because it depends on the world outside the code, like a deleted file, so planning for it is useful. An unchecked exception usually means a bug, such as a null where an object belongs. Making every caller catch bugs would bury real handling under noise; the fix for a bug is to change the code.

Two keywords look alike and do different jobs:

| | `throw` | `throws` |
| --- | --- | --- |
| Where it goes | a statement in a method body | a method's signature |
| What it does | throws one exception object, now | lists the checked exceptions the method may let escape |
| Example | `throw new IOException("disk full");` | `String load(Path file) throws IOException` |

## A custom exception names the problem

`IllegalStateException("insufficient funds")` says that something went wrong, but only the message says what. A caller that wants to offer a smaller amount has to compare strings:

```java title="Bad: The caller reads the message to learn what failed"
try {
    account.withdraw(5_000);
} catch (IllegalStateException e) {
    if (e.getMessage().equals("insufficient funds")) {
        offerSmallerAmount();   // smaller by how much?
    }
}
```

A message is for people reading logs. Reword it and this check silently stops matching, and the caller still can't tell how much was missing. Give the problem a class of its own, with the details as fields. A custom exception is an ordinary class that extends `Exception` or `RuntimeException` and passes its message to the parent with `super`:

```java title="InsufficientFundsException.java"
public class InsufficientFundsException extends Exception {
    private final long shortBy;

    public InsufficientFundsException(long shortBy) {
        super("short by " + shortBy);
        this.shortBy = shortBy;
    }

    public long shortBy() {
        return shortBy;
    }
}
```

```java title="Account.java"
public class Account {
    private long balance;

    public Account(long balance) {
        this.balance = balance;
    }

    public long balance() {
        return balance;
    }

    public void withdraw(long amount) throws InsufficientFundsException {
        if (amount <= 0) {
            throw new IllegalArgumentException("amount must be positive");
        }
        if (amount > balance) {
            throw new InsufficientFundsException(amount - balance);
        }
        balance -= amount;
    }
}
```

```java title="Bank.java"
public class Bank {
    public static void main(String[] args) throws InsufficientFundsException {
        Account account = new Account(700);
        try {
            account.withdraw(5_000);
        } catch (InsufficientFundsException e) {
            System.out.println("Refused: " + e.getMessage());
            System.out.println("Offer at most " + (5_000 - e.shortBy()));
        }
        account.withdraw(-1);
    }
}
```

```text title="Output"
Refused: short by 4300
Offer at most 700
Exception in thread "main" java.lang.IllegalArgumentException: amount must be positive
	at Account.withdraw(Account.java:14)
```

The caller now catches exactly this problem and reads `shortBy()` as a number. `main` shows both ways to satisfy the compiler: it catches the first call and declares `throws` for the second.

Which parent to extend is the real decision. Ask whether a correct caller can still hit the problem and do something about it. A negative amount means the caller has a bug, so it stays an unchecked `IllegalArgumentException`, which flies past the catch and stops the program, as a bug should. Asking for more than the balance is not a bug: the caller doesn't control the balance, and a bank meets this case daily. So `InsufficientFundsException` is checked, and no caller of `withdraw` can forget it.

The cost: every method between `withdraw` and the handler needs a `throws` clause, and a lambda passed to `stream().map()` can't let a checked exception escape, so many teams make custom exceptions unchecked. In an interview, either choice is fine with a reason.

## try-with-resources closes what you opened

Files and network connections hold something outside the JVM and must be closed, even when the work fails halfway. Closing them in finally gets clumsy: two resources mean nested blocks, and if `close()` throws too, its exception replaces the one that mattered.

Since Java 7, you can declare resources in parentheses after `try`, and Java calls their `close()` when the block ends, however it ends. A resource is any object whose class implements `AutoCloseable`, an interface with that one method. This `Ledger` prints when it opens and closes:

```java title="Ledger.java"
public class Ledger implements AutoCloseable {
    private final String name;

    public Ledger(String name) {
        this.name = name;
        System.out.println("open " + name);
    }

    public void record(long amount) {
        if (amount <= 0) {
            throw new IllegalArgumentException("amount must be positive");
        }
        System.out.println(name + ": recorded " + amount);
    }

    @Override
    public void close() {
        System.out.println("close " + name);
    }
}
```

```java title="Books.java"
public class Books {
    public static void main(String[] args) {
        try (Ledger cash = new Ledger("cash");
             Ledger card = new Ledger("card")) {
            cash.record(500);
            card.record(-1);
            System.out.println("all recorded");
        } catch (IllegalArgumentException e) {
            System.out.println("caught: " + e.getMessage());
        }
    }
}
```

```text title="Output"
open cash
open card
cash: recorded 500
close card
close cash
caught: amount must be positive
```

The ledgers close in reverse order, because something opened later may depend on something opened earlier. They close even though `record(-1)` threw, and before the catch runs. If a `close()` throws while another exception is on its way, Java keeps the original and attaches the second as a suppressed exception, returned by `getSuppressed()`.

## Chaining keeps the original cause

A low-level exception often means little to the code above. A checkout that sees `IOException: bank timed out` learns that some input or output failed, not that a payment did. So the layer that knows what it was attempting catches it and throws one that says so, passing the original as its cause. This is called chaining, and `Throwable` and most of its standard subclasses have a constructor that takes a cause:

```java title="PaymentException.java"
public class PaymentException extends RuntimeException {
    public PaymentException(String message, Throwable cause) {
        super(message, cause);
    }
}
```

```java title="Checkout.java"
import java.io.IOException;

public class Checkout {
    public static void main(String[] args) {
        pay(500);
    }

    static void pay(long amount) {
        try {
            sendToBank(amount);
        } catch (IOException e) {
            throw new PaymentException("payment of " + amount + " failed", e);
        }
    }

    static void sendToBank(long amount) throws IOException {
        throw new IOException("bank timed out");
    }
}
```

```text title="Output"
Exception in thread "main" PaymentException: payment of 500 failed
	at Checkout.pay(Checkout.java:12)
	at Checkout.main(Checkout.java:5)
Caused by: java.io.IOException: bank timed out
	at Checkout.sendToBank(Checkout.java:17)
	at Checkout.pay(Checkout.java:10)
	... 1 more
```

The trace tells the whole story: the payment failed in `pay` because the bank timed out in `sendToBank`. `... 1 more` means the rest matches the trace above. Code can reach the original with `getCause()`. Leave out the cause and the second half of this trace is lost, so always pass it.

## Common mistakes

The last trap is the override rule from [lesson 15](/learn/oop-java/15-overriding), seen from the exception's side.

```predict-output
{
  "title": "A return inside finally",
  "code": [
    "static long withdraw(long amount) {",
    "    try {",
    "        throw new IllegalStateException(\"no funds\");",
    "    } finally {",
    "        return 0;",
    "    }",
    "}",
    "System.out.println(withdraw(5_000));"
  ],
  "options": ["0", "IllegalStateException: no funds", "Compile error"],
  "answer": 0,
  "output": ["0"],
  "why": "A return in finally replaces whatever the try block was doing, and here it was throwing. The exception is discarded without a trace. Never return from finally."
}
```

```predict-output
{
  "title": "finally after System.exit",
  "code": [
    "try {",
    "    System.out.println(\"paying\");",
    "    System.exit(0);",
    "} finally {",
    "    System.out.println(\"finally\");",
    "}"
  ],
  "options": ["paying, then finally", "paying", "finally"],
  "answer": 1,
  "output": ["paying"],
  "why": "System.exit stops the JVM on the spot. finally runs when control leaves the try block, and here control never leaves: the program is simply gone."
}
```

```predict-output
{
  "title": "An override that adds a checked exception",
  "code": [
    "import java.io.IOException;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Payment p = new CardPayment();",
    "        p.pay(500);",
    "    }",
    "}",
    "",
    "class Payment {",
    "    void pay(long amount) { System.out.println(\"paid \" + amount); }",
    "}",
    "",
    "class CardPayment extends Payment {",
    "    @Override",
    "    void pay(long amount) throws IOException {",
    "        System.out.println(\"card paid \" + amount);",
    "    }",
    "}"
  ],
  "options": ["card paid 500", "paid 500", "Compile error"],
  "answer": 2,
  "error": "overridden method does not throw IOException",
  "why": "Main calls pay through a Payment, whose pay throws nothing checked, so Main never prepared for an IOException. An override may throw fewer or narrower checked exceptions, never new or broader ones."
}
```

## In the interview

### "What is the difference between checked and unchecked exceptions?"

A checked exception is `Exception` or any subclass outside `RuntimeException`, such as `IOException`. The compiler makes code that can throw one catch it or declare it with `throws`. Unchecked exceptions are `RuntimeException`, `Error` and their subclasses, such as `NullPointerException`, and the compiler doesn't track them. Checked exceptions are for failures a correct program can still meet and recover from, like a missing file; unchecked ones usually signal a bug. At run time both behave the same; only the compiler treats them differently.

**Next they ask:** "Would you make your own exception checked?" Checked when a correct caller can recover, like `InsufficientFundsException`; unchecked when it means the caller has a bug.

### "Does finally always run?"

It runs whenever control leaves the try block: when it finishes, returns, breaks or continues, and when an exception passes through, caught or not. It doesn't run if the JVM stops first, through `System.exit`, a killed process or a crash, or if the try block never ends. The trap is a `return` inside `finally`: it replaces whatever the try was doing, so it can overwrite a return value or swallow an exception.

**Next they ask:** "What is try-with-resources for?" It closes every `AutoCloseable` resource, in reverse order, however the block ends, and keeps a failing `close()` as a suppressed exception instead of losing the original.

### "What is the difference between throw and throws?"

`throw` is a statement that throws one exception object now: `throw new IllegalArgumentException("amount must be positive")`. `throws` is part of a method's signature and lists the checked exceptions it may let escape, as in `void withdraw(long amount) throws InsufficientFundsException`, so the compiler can make callers handle them. Unchecked exceptions may be listed after `throws` as documentation, but the compiler only enforces checked ones.

**Next they ask:** "What is exception chaining?" Catching a low-level exception and throwing a higher-level one with the original as its cause, so the trace shows both, joined by `Caused by:`.

## Key takeaways

- An exception is an ordinary object. `throw` hands it to the JVM, and its stack trace records where it was created.
- An uncaught exception unwinds the stack frame by frame until a catch matches its class, running every finally on the way.
- Checked exceptions (`Exception` outside the `RuntimeException` branch) must be caught or declared; `RuntimeException` and `Error` are unchecked.
- Make an exception checked when a correct caller can recover from it, unchecked when it signals a bug.
- Use try-with-resources for anything you close, pass the cause when you wrap, and never return from finally.

## Test your knowledge

```lesson-check
{
  "id": "oop-28-must-handle",
  "label": "Quick check",
  "question": "Which of these exceptions must a caller catch or declare?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "NullPointerException", "feedback": "No. It extends RuntimeException, so it is unchecked and the compiler never asks." },
    { "id": "b", "text": "StackOverflowError", "feedback": "No. Errors are unchecked, and ordinary code should not catch them at all." },
    { "id": "c", "text": "IOException", "feedback": "Correct. It extends Exception outside the RuntimeException branch, so it is checked." }
  ]
}
```

```lesson-check
{
  "id": "oop-28-unwind-order",
  "label": "Quick check",
  "question": "main calls pay(), and pay() calls withdraw(), which throws. Only main has a matching catch, and pay() has a finally. What runs, in order?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "pay's finally, then main's catch", "feedback": "Correct. finally runs while pay's frame unwinds, before the exception reaches main." },
    { "id": "b", "text": "main's catch, then pay's finally", "feedback": "No. pay's frame is gone by the time main catches, so its finally has already run." },
    { "id": "c", "text": "Only main's catch, because pay has no catch", "feedback": "No. finally runs whenever control leaves the try block, whether or not that method catches." }
  ]
}
```

```lesson-check
{
  "id": "oop-28-trace-line",
  "label": "Quick check",
  "question": "var e = new IllegalStateException(\"x\"); is on line 3, and throw e; is on line 7. Which line does the stack trace name?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Line 7, where it was thrown", "feedback": "No. Throwing doesn't record anything. The trace was filled in earlier." },
    { "id": "b", "text": "Line 3, where it was created", "feedback": "Correct. The constructor records the stack trace, so it points at the new." },
    { "id": "c", "text": "The line of the catch that handles it", "feedback": "No. The trace describes where the exception came from, not who caught it." }
  ]
}
```
