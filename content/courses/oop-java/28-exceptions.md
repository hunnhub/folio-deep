---
title: "Exceptions are objects too"
description: "An exception is an object that travels up the call stack until a catch stops it. See how unwinding and finally work, and why the exception's class decides what the compiler makes you handle."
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

Reading a file fails when the file is missing, and a withdrawal fails when the money isn't there. The difference isn't how serious each failure is. It is the class of the exception each one throws, and to see why the class matters, you need to know what an exception really is: an ordinary object, which Java carries up the chain of method calls until some method catches it.

> [!IDEA]
> An exception is an object thrown up the call stack until some method catches it, and its class decides whether the compiler makes you handle it.

## An exception is an object you throw

When something goes wrong, Java code creates an object that describes the problem and throws it. The object is made with `new`, like any other, and its class says what kind of problem it is. Here one is created, inspected, and only then thrown:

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

Creating the exception changed nothing. The program printed its message and its class and carried on, because until it is thrown, an exception is just an object on the heap. `throw e` is what changes the flow: it stops the method at that line and hands the object to the JVM, which looks for code that will catch it. Nothing did, so the JVM printed the exception and ended the program.

The `at` lines are the stack trace: the method calls that were in progress, innermost first. Look at the line number. It says 3, where the object was created, not 7, where it was thrown, because the constructor records the trace. That is why you almost always write `throw new IllegalStateException(...)` as one statement: the trace then points at the throw.

## catch stops the exception, and the program carries on

To handle an exception, put the code that might throw inside a `try` block, followed by a `catch` block. `catch (IllegalStateException e)` names the class of exception it handles, and `e` is a variable that receives an arrow to the thrown object. Here is the account from [lesson 01](/learn/oop-java/01-why-objects), with a caller that catches the refusal:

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

When `withdraw` throws, the rest of the try block is skipped, so `withdrew 5,000` never prints. Java runs the catch block instead, then continues with the first line after it. The balance is still 700, because `withdraw` threw before changing anything.

A catch handles its class and every subclass of it, so `catch (RuntimeException e)` would have caught this one too. When a try has several catch blocks, Java checks them from top to bottom and runs only the first that matches.

> [!TIP]
> Catch the narrowest class you can actually handle. `catch (Exception e)` also catches every NullPointerException, so it hides the bugs you most want to see.

## The stack unwinds until a catch, and finally runs on the way

Usually the method that throws is not the one that catches. Every method call gets a frame on the stack for its local variables, and each call piles a frame on top of its caller's. When a method throws and has no matching catch, Java abandons it on the spot: its frame is removed, and the exception arrives in the caller, at the line that made the call. The caller faces the same choice: catch it, or be abandoned too. Removing frame after frame like this is called unwinding the stack.

Some code has to run however a method ends, such as closing a file or releasing a lock. That is what a `finally` block is for: it runs when the try block finishes, when it returns, and when an exception passes through it. Below, `main` calls `checkout`, which calls `pay`, which calls `withdraw` on the account from above. Step through it and watch the frames come off the stack one at a time.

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
      "caption": "5,000 is more than 700, so withdraw creates an exception object on the heap and throws it. The balance is untouched.",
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

Three frames unwound, `withdraw`, `pay` and `checkout`, and both finally blocks ran on the way up, innermost first. `pay: done` never printed, because once a line in a try block throws, the rest of the block is skipped. The hidden slot is real: for each finally, the compiler adds an unnamed local variable that holds the exception while the finally code runs, then throws it again at the end.

## The exception's class decides what the compiler checks

Every exception class descends from `Throwable`, and where a class sits in this family decides one thing: whether the compiler makes callers deal with it. Step through the family, one branch at a time:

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
      "caption": "Also unchecked: an Error means the JVM itself is in trouble, out of memory or out of stack. Ordinary code should not catch it."
    }
  ]
}
```

A checked exception is one the compiler tracks. If a method can throw one, the compiler rejects the code unless the method catches it or declares it in its signature with `throws`, which hands the duty to its callers. That rule is called "catch or declare". Unchecked exceptions get no such check: you may catch them, but nothing forces you to.

This solves the puzzle from the top. `Files.readString` declares `throws IOException`, and `IOException` is checked, so `load` has to catch it or declare it too. `withdraw` threw an `IllegalStateException`, which is a `RuntimeException`, so the compiler never asked.

```java
String load(Path file) throws IOException {
    return Files.readString(file);   // compiles: load's callers must now handle it
}
```

The split has a reason. A checked exception is for a failure a correct program can still meet, because it depends on the world outside the code: a deleted file, a dropped connection. Making callers plan for it is useful. An unchecked exception usually means a bug, such as a null where an object belongs or an argument that breaks the rules. Forcing every caller to catch bugs would bury real handling under noise, and the fix for a bug is to change the calling code anyway.

Two keywords here look alike and do different jobs:

| | `throw` | `throws` |
| --- | --- | --- |
| Where it goes | a statement in a method body | a method's signature |
| What it does | throws one exception object, now | lists the checked exceptions the method may let escape |
| Example | `throw new IOException("disk full");` | `String load(Path file) throws IOException` |

## A custom exception names the problem

`IllegalStateException("insufficient funds")` tells a caller that something went wrong, but only the message says what. A caller that wants to react, say by offering a smaller amount, has to compare strings:

```java title="Bad: The caller reads the message to learn what failed"
try {
    account.withdraw(5_000);
} catch (IllegalStateException e) {
    if (e.getMessage().equals("insufficient funds")) {
        offerSmallerAmount();   // smaller by how much?
    }
}
```

A message is for people reading logs, not for code. Reword it and this check silently stops matching, and the caller still can't tell how much money was missing. Give the problem a class of its own instead, with the details as fields. A custom exception is an ordinary class that extends `Exception` or `RuntimeException` and passes its message to the parent's constructor with `super`:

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

The caller now catches exactly this problem and reads `shortBy()` as a number, with no string matching. `main` shows both ways to satisfy the compiler: it catches the first call, and for the second it declares `throws InsufficientFundsException`, passing the duty on.

Which parent to extend is the real decision. Ask whether a correct caller can still run into the problem and do something sensible about it. A negative amount means the calling code has a bug, so it stays an unchecked `IllegalArgumentException`, and the output shows it flying past the catch and stopping the program, which is what a bug should do. Asking for more than the balance is not a bug: the caller doesn't control the balance, and a bank meets this case every day. So `InsufficientFundsException` extends `Exception`, and the compiler makes sure no caller of `withdraw` forgets it.

That choice has a cost. Every method between `withdraw` and the code that handles the problem must add a `throws` clause, and a lambda passed to something like `stream().map()` can't let a checked exception escape. That is why many teams make most custom exceptions unchecked. Either choice is fine in an interview when you give the reason.

## try-with-resources closes what you opened

Files and network connections hold something outside the JVM, and they must be closed when you're done, even when the work fails halfway. You could close them in a finally block, but two resources mean nested blocks, and if `close()` throws too, its exception replaces the one that mattered.

Since Java 7 there is a safer form. Declare the resources in parentheses after `try`, and Java calls their `close()` method when the block ends, however it ends. A resource is any object whose class implements `AutoCloseable`, an interface with that one method. This `Ledger` prints when it opens and closes, so you can see the order:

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

The ledgers close in reverse order, card before cash, because something opened later may depend on something opened earlier. They close even though `record(-1)` threw, and before the catch block runs, so by the time you handle the error, everything is released. If a `close()` throws while another exception is already on its way, Java keeps the original and attaches the second to it as a suppressed exception, which `getSuppressed()` returns.

## Chaining keeps the original cause

A low-level exception often means little to the code above it. A checkout that sees `IOException: bank timed out` learns that some input or output failed, not that a payment did. So the layer that knows what it was attempting catches the low-level exception and throws one that says so, passing the original along as its cause. This is called chaining, and every standard exception class has a constructor that takes a cause:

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

The trace tells the whole story: the payment failed in `pay`, because the bank timed out in `sendToBank`. `... 1 more` means the rest of that trace matches the one above it. Code can reach the original too, with `getCause()`. Throw the new exception without the cause and the second half of this trace is gone for good, so always pass it on.

## Common mistakes

Three traps interviewers like. The last is the override rule from [lesson 15](/learn/oop-java/15-overriding), seen from the exception's side.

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

A checked exception is `Exception` or any subclass outside `RuntimeException`, such as `IOException`. The compiler makes every method that can throw one either catch it or declare it with `throws`. Unchecked exceptions are `RuntimeException`, `Error` and their subclasses, such as `NullPointerException`, and the compiler doesn't track them. The split has a purpose: checked exceptions are for failures a correct program can still meet and recover from, like a missing file, while unchecked ones usually signal a bug to fix. At run time both kinds behave the same; the difference exists only for the compiler.

**Next they ask:** "Would you make your own exception checked?" Checked when a correct caller can hit it and recover, like `InsufficientFundsException`; unchecked when it means the caller has a bug. Many teams default to unchecked, because checked ones spread `throws` clauses and don't fit lambdas.

### "Does finally always run?"

It runs whenever control leaves the try block: when the block finishes, when it returns, breaks or continues, and when an exception passes through, caught or not. It doesn't run if the JVM stops first, through `System.exit`, a killed process or a crash, and it never starts if the try block loops forever. The trap is a `return` inside `finally`: it replaces whatever the try was doing, so it can overwrite a return value or silently swallow an exception.

**Next they ask:** "What is try-with-resources for?" It closes anything that implements `AutoCloseable`, in reverse order, however the block ends. If `close()` throws during another exception, that exception is attached as suppressed instead of hiding the original.

### "What is the difference between throw and throws?"

`throw` is a statement that throws one exception object right now, as in `throw new IllegalArgumentException("amount must be positive")`. `throws` belongs to a method's signature and lists the checked exceptions the method may let escape, as in `void withdraw(long amount) throws InsufficientFundsException`, so the compiler can make callers handle them. You may list unchecked exceptions after `throws` as documentation, but the compiler only enforces the checked ones.

**Next they ask:** "What is exception chaining?" Catching a low-level exception and throwing a higher-level one with the original passed as its cause, so the stack trace shows both, joined by `Caused by:`.

## Key takeaways

- An exception is an ordinary object. `throw` hands it to the JVM, and its stack trace records where it was created.
- An uncaught exception unwinds the stack frame by frame until a catch matches its class, and every finally on the way runs.
- Checked exceptions, `Exception` outside the `RuntimeException` branch, must be caught or declared with `throws`; `RuntimeException` and `Error` are unchecked.
- Make an exception checked when a correct caller can recover from it, and unchecked when it signals a bug.
- Close resources with try-with-resources, pass the cause when you wrap an exception, and never return from finally.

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
