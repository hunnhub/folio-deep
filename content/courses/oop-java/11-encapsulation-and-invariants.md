---
title: "Encapsulation means protecting invariants"
description: "Private fields with a getter and a setter each protect nothing. Encapsulation means a class lets callers do only what keeps its data valid, from the constructor to the lists it hands out."
section: "Encapsulation"
order: 11
---

Here is a class you have probably met in a tutorial, or written yourself. Its field is private, so it looks well protected. Then someone writes this:

```java
Account account = new Account();
account.setBalance(-500);   // compiles, runs, and nothing objects
```

Any line in the program can give the account a balance of -500. So what did `private` protect? Many people define encapsulation as "private fields with getters and setters", and interviewers ask about it precisely to find out who has thought past that. Encapsulation is about the rules the data must follow, and a class that enforces them.

> [!IDEA]
> Encapsulation is not getters and setters. It means the only ways to change an object are ones that keep its data valid, so no code outside the class can put it into an invalid state.

## An invariant is a rule that is always true

Every class that holds data has rules that data must follow. For a bank account they might be:

1. The owner is never null or blank.
2. The balance is never negative.
3. The history records every deposit and withdrawal, so it always adds up to the balance.

A rule like these, one that holds every time code outside the class looks at the object, is called an invariant: the values change all the time, but the fact that they obey the rule never does.

Who keeps an invariant true? If `balance` were a public field, every class in the program could write to it, so every class would have to know and obey rule 2. Make it `private` ([lesson 10](/learn/oop-java/10-access-modifiers)) and only code inside `Account` can write to it. A broken rule can now only be `Account`'s fault, and you can check every rule by reading one file, provided `Account`'s own methods refuse to break them.

"Every time outside code looks" means after the constructor finishes, and before and after every method call. Inside a method an invariant may be broken for a line or two, as long as it is true again when the method returns. (With several threads, another thread could look mid-method, which is why shared objects need locking.)

Outside code reaches an object's data through three doors: the methods that change it, the constructor that creates it, and the getters that hand something back. The sections below guard each door in turn.

## A setter is a public field with extra steps

The quickest way to lose the guarantee is to give every private field a getter and a setter, a habit many tutorials and IDEs teach. Click through three versions of the same account and compare their outputs:

```code-compare
{
  "title": "Three ways to write Account, and the one that can say no",
  "panes": [
    {
      "label": "Public field",
      "tone": "bad",
      "code": [
        "public class Main {",
        "    public static void main(String[] args) {",
        "        Account account = new Account();",
        "        account.balance = 300;",
        "        account.balance = -500;",
        "        System.out.println(account.balance);",
        "    }",
        "}",
        "",
        "class Account {",
        "    public long balance;",
        "}"
      ],
      "notes": [
        { "line": 5, "text": "Any line in the program can write any number, and no Account code runs when it does." }
      ],
      "output": ["-500"]
    },
    {
      "label": "Getter and setter",
      "tone": "bad",
      "code": [
        "public class Main {",
        "    public static void main(String[] args) {",
        "        Account account = new Account();",
        "        account.setBalance(300);",
        "        account.setBalance(-500);",
        "        System.out.println(account.getBalance());",
        "    }",
        "}",
        "",
        "class Account {",
        "    private long balance;",
        "",
        "    public long getBalance() {",
        "        return balance;",
        "    }",
        "",
        "    public void setBalance(long balance) {",
        "        this.balance = balance;",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 5, "text": "The same -500 as the first tab. Making the field private changed nothing a caller can do." },
        { "line": 18, "text": "The setter stores whatever it is given. It is the public field again, behind a method call." }
      ],
      "output": ["-500"]
    },
    {
      "label": "Operations that check",
      "tone": "good",
      "code": [
        "public class Main {",
        "    public static void main(String[] args) {",
        "        Account account = new Account();",
        "        account.deposit(300);",
        "        try {",
        "            account.withdraw(800);",
        "        } catch (IllegalArgumentException e) {",
        "            System.out.println(e.getMessage());",
        "        }",
        "        System.out.println(account.balance());",
        "    }",
        "}",
        "",
        "class Account {",
        "    private long balance;",
        "",
        "    public long balance() { return balance; }",
        "",
        "    public void deposit(long amount) {",
        "        if (amount <= 0)",
        "            throw new IllegalArgumentException(\"amount must be positive\");",
        "        balance += amount;",
        "    }",
        "",
        "    public void withdraw(long amount) {",
        "        if (amount <= 0 || amount > balance)",
        "            throw new IllegalArgumentException(\"cannot withdraw \" + amount);",
        "        balance -= amount;",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 6, "text": "The caller says what it wants done. It never works out a new balance itself." },
        { "line": 15, "text": "No setter. deposit and withdraw are the only ways to change the balance." },
        { "line": 27, "text": "The rule sits next to the field it protects and throws before line 28, so a refused withdrawal changes nothing." }
      ],
      "output": ["cannot withdraw 800", "300"]
    }
  ],
  "verdict": "All three compile, and two have a private field. Only the third can refuse a bad change, and that refusal is what encapsulation is for."
}
```

The first two tabs print the same -500. Making the field private and adding `setBalance` changed the spelling, not what a caller can do, because the setter accepts any number. A class that is only fields, with a getter and a setter for each, is a struct (C's name for a plain bundle of fields with no rules) with extra steps.

The third version has no setter at all. Callers say what they want to happen, `deposit(300)` or `withdraw(800)`, and the account checks the rule before it changes anything. Methods like these, named after what the business does rather than after a field, are called operations.

> [!NOTE]
> Not every getter or setter is a problem. A getter that returns a number gives nothing away, and a setter that checks its input, such as a `setEmail` that rejects a malformed address, is really an operation. Data with no rules at all needs no guarding, and Java's records ([lesson 29](/learn/oop-java/29-records)) are made for it.

## Tell the object what to do, don't ask for its data

Operations also change how callers are written. With a getter and a setter, a caller has to ask for the data, decide, and write the result back. Here are two callers doing that, written a year apart:

```java title="Bad: Each caller asks for the balance and decides for itself"
// in Checkout
if (account.getBalance() >= price) {
    account.setBalance(account.getBalance() - price);
}

// in Subscriptions, added a year later
account.setBalance(account.getBalance() - monthlyFee);
```

`Checkout` remembered the rule. `Subscriptions` didn't, so a customer with 50 in the account and a monthly fee of 100 ends up at -50. The rule "never below zero" now lives in every caller, and the class that owns the data has no say. Here are the same callers using an operation:

```java title="Good: Each caller tells the account what it wants"
// in Checkout
account.withdraw(price);

// in Subscriptions
account.withdraw(monthlyFee);
```

Now each caller states what it wants, and the account decides. The rule lives in one place, so no caller can forget it, and changing it later, say to allow an overdraft for premium customers, means editing one method. This habit has a name: tell, don't ask.

> [!TIP]
> When code gets an object's data, makes a decision with it and then changes the object, that decision usually belongs inside the object as a method.

## The constructor guards the first state

An object also has a first state: whatever its constructor leaves it in. If the constructor accepts anything, an invalid account can be born, and `withdraw` can't help, because it only checks changes. So the constructor checks the rules too. Here is `Account` with an owner and an opening balance; switch to `Bank.java` to see it used:

```java title="Account.java"
public class Account {
    private final String owner;
    private long balance;

    public Account(String owner, long opening) {
        if (owner == null || owner.isBlank())
            throw new IllegalArgumentException("owner is required");
        if (opening < 0)
            throw new IllegalArgumentException("opening balance is negative");
        this.owner = owner;
        this.balance = opening;
    }

    public String owner() { return owner; }

    public long balance() { return balance; }

    public void deposit(long amount) {
        if (amount <= 0)
            throw new IllegalArgumentException("amount must be positive");
        balance += amount;
    }

    public void withdraw(long amount) {
        if (amount <= 0 || amount > balance)
            throw new IllegalArgumentException("cannot withdraw " + amount);
        balance -= amount;
    }
}
```

```java title="Bank.java"
public class Bank {
    public static void main(String[] args) {
        Account asha = new Account("Asha", 1_000);
        asha.withdraw(300);
        System.out.println(asha.owner() + ": " + asha.balance());

        Account ravi = new Account("Ravi", -500);
        System.out.println(ravi.owner() + ": " + ravi.balance());
    }
}
```

```text title="Output"
Asha: 700
Exception in thread "main" java.lang.IllegalArgumentException: opening balance is negative
	at Account.<init>(Account.java:9)
	at Bank.main(Bank.java:7)
```

`Account.<init>` in the stack trace is the JVM's name for a constructor. The exception left the constructor before `new` could hand back a reference, so `ravi` was never assigned and line 8 never ran. No invalid `Account` exists for code to use. The error also points at the line that passed the bad value, instead of surfacing later as a wrong total.

Together, these two doors give a strong guarantee. The constructor makes the rules true when the object is born, every method that changes the object keeps them true, and no other code can touch the fields. So outside code never sees a broken account, and the class's other methods can trust its fields without checking them again.

## A getter can hand out the inside

The last door is easy to miss, because a getter looks read-only. Here `Account` keeps its history as a `List<Transaction>` and has a getter for it. The owner is left out to keep the file short. Click through the files, then look at what `Bank` does after the withdrawal:

```java title="Transaction.java"
public class Transaction {
    private final long amount;

    public Transaction(long amount) {
        this.amount = amount;
    }

    public long amount() { return amount; }
}
```

```java title="Account.java"
import java.util.ArrayList;
import java.util.List;

public class Account {
    private final List<Transaction> history = new ArrayList<>();
    private long balance;

    public long balance() { return balance; }

    public List<Transaction> history() {
        return history;
    }

    public void deposit(long amount) {
        if (amount <= 0)
            throw new IllegalArgumentException("amount must be positive");
        balance += amount;
        history.add(new Transaction(amount));
    }

    public void withdraw(long amount) {
        if (amount <= 0 || amount > balance)
            throw new IllegalArgumentException("cannot withdraw " + amount);
        balance -= amount;
        history.add(new Transaction(-amount));
    }
}
```

```java title="Bank.java"
import java.util.List;

public class Bank {
    public static void main(String[] args) {
        Account account = new Account();
        account.deposit(1_000);
        account.withdraw(300);

        List<Transaction> history = account.history();
        history.clear();
        System.out.println("Balance: " + account.balance());
        System.out.println("Transactions: " + account.history().size());
    }
}
```

```text title="Output"
Balance: 700
Transactions: 0
```

The balance says 700, the history says nothing happened, and rule 3 is broken, yet `Account` never ran a line of code to allow it and the compiler didn't warn. A caller could just as easily `add` a fake transaction. Step through the same lines and watch how many arrows reach the list:

```heap-view
{
  "title": "A getter hands out the account's own list",
  "code": [
    "Account account = new Account();",
    "account.deposit(1_000);",
    "account.withdraw(300);",
    "List<Transaction> history = account.history();",
    "history.clear();",
    "System.out.println(account.balance());",
    "System.out.println(account.history().size());"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "The account starts with a balance of 0 and an empty ArrayList for its history.",
      "stack": [{ "frame": "main", "vars": { "account": "@acc" } }],
      "heap": [
        { "id": "acc", "class": "Account", "fields": { "history": "@list", "balance": 0 } },
        { "id": "list", "class": "ArrayList", "items": [] }
      ]
    },
    {
      "line": 2,
      "caption": "deposit adds 1,000 and records it as a Transaction in the list.",
      "stack": [{ "frame": "main", "vars": { "account": "@acc" } }],
      "heap": [
        { "id": "acc", "class": "Account", "fields": { "history": "@list", "balance": 1000 } },
        { "id": "list", "class": "ArrayList", "items": ["@t1"] },
        { "id": "t1", "class": "Transaction", "fields": { "amount": 1000 } }
      ]
    },
    {
      "line": 3,
      "caption": "withdraw subtracts 300 and records -300. The history adds up to the balance, so rule 3 holds.",
      "stack": [{ "frame": "main", "vars": { "account": "@acc" } }],
      "heap": [
        { "id": "acc", "class": "Account", "fields": { "history": "@list", "balance": 700 } },
        { "id": "list", "class": "ArrayList", "items": ["@t1", "@t2"] },
        { "id": "t1", "class": "Transaction", "fields": { "amount": 1000 } },
        { "id": "t2", "class": "Transaction", "fields": { "amount": -300 } }
      ]
    },
    {
      "line": 4,
      "caption": "history() returns the field's arrow, not a copy. The caller now holds a second arrow to the account's own list.",
      "stack": [{ "frame": "main", "vars": { "account": "@acc", "history": "@list" } }],
      "heap": [
        { "id": "acc", "class": "Account", "fields": { "history": "@list", "balance": 700 } },
        { "id": "list", "class": "ArrayList", "items": ["@t1", "@t2"] },
        { "id": "t1", "class": "Transaction", "fields": { "amount": 1000 } },
        { "id": "t2", "class": "Transaction", "fields": { "amount": -300 } }
      ]
    },
    {
      "line": 5,
      "caption": "clear() follows the caller's arrow and empties the only list there is. No Account code ran, yet both records are gone.",
      "stack": [{ "frame": "main", "vars": { "account": "@acc", "history": "@list" } }],
      "heap": [
        { "id": "acc", "class": "Account", "fields": { "history": "@list", "balance": 700 } },
        { "id": "list", "class": "ArrayList", "items": [] },
        { "id": "t1", "class": "Transaction", "fields": { "amount": 1000 } },
        { "id": "t2", "class": "Transaction", "fields": { "amount": -300 } }
      ]
    },
    {
      "line": 6,
      "caption": "The balance still says 700.",
      "stack": [{ "frame": "main", "vars": { "account": "@acc", "history": "@list" } }],
      "heap": [
        { "id": "acc", "class": "Account", "fields": { "history": "@list", "balance": 700 } },
        { "id": "list", "class": "ArrayList", "items": [] },
        { "id": "t1", "class": "Transaction", "fields": { "amount": 1000 } },
        { "id": "t2", "class": "Transaction", "fields": { "amount": -300 } }
      ],
      "out": ["700"]
    },
    {
      "line": 7,
      "caption": "The history now explains none of that 700. The account is in a state its own methods could never produce.",
      "stack": [{ "frame": "main", "vars": { "account": "@acc", "history": "@list" } }],
      "heap": [
        { "id": "acc", "class": "Account", "fields": { "history": "@list", "balance": 700 } },
        { "id": "list", "class": "ArrayList", "items": [] },
        { "id": "t1", "class": "Transaction", "fields": { "amount": 1000 } },
        { "id": "t2", "class": "Transaction", "fields": { "amount": -300 } }
      ],
      "out": ["0"]
    }
  ]
}
```

`private` stopped other classes from naming the field, but `history()` handed them the arrow the field holds ([lesson 03](/learn/oop-java/03-references)), and with it the list. The field was `final` all along, and that didn't help either: `final` locks the arrow, not the list at the end of it.

> [!WARNING]
> Any mutable object you return leaks the same way: an array, a `java.util.Date`, a `StringBuilder`, or a list whose elements have setters. Ask of every getter: can the caller change my object through what I hand back?

## Return a read-only view instead

The fix is to hand out something the caller can read but not change. `Collections.unmodifiableList(history)` wraps the list in a view: an object that passes every read through to the real list and throws `UnsupportedOperationException` on every write. Only `history()` changes. Switch to `Bank.java` to see a caller try to clear the list again:

```java title="Transaction.java"
public class Transaction {
    private final long amount;

    public Transaction(long amount) {
        this.amount = amount;
    }

    public long amount() { return amount; }
}
```

```java title="Account.java"
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Account {
    private final List<Transaction> history = new ArrayList<>();
    private long balance;

    public long balance() { return balance; }

    public List<Transaction> history() {
        return Collections.unmodifiableList(history);
    }

    public void deposit(long amount) {
        if (amount <= 0)
            throw new IllegalArgumentException("amount must be positive");
        balance += amount;
        history.add(new Transaction(amount));
    }

    public void withdraw(long amount) {
        if (amount <= 0 || amount > balance)
            throw new IllegalArgumentException("cannot withdraw " + amount);
        balance -= amount;
        history.add(new Transaction(-amount));
    }
}
```

```java title="Bank.java"
import java.util.List;

public class Bank {
    public static void main(String[] args) {
        Account account = new Account();
        account.deposit(1_000);

        List<Transaction> history = account.history();
        try {
            history.clear();
        } catch (UnsupportedOperationException e) {
            System.out.println("clear() was refused");
        }
        account.withdraw(300);
        System.out.println("Balance: " + account.balance());
        System.out.println("Transactions: " + history.size());
    }
}
```

```text title="Output"
clear() was refused
Balance: 700
Transactions: 2
```

The `clear()` was refused, so the history survived. Look at the last line: the caller fetched `history` before the withdrawal, yet it counts 2 transactions. A view is a window onto the real list, not a copy, so callers always see the current history but can never edit it. The transactions themselves are safe to hand out too, because a `Transaction` has one `private final` field and no setters.

> [!NOTE]
> A copy, such as `List.copyOf(history)`, protects the account too, but it is a snapshot that never shows later changes. When to return a view and when a copy is part of [lesson 12](/learn/oop-java/12-immutability).

## Common mistakes

Each of these looks careful. Try them before you reveal the answers.

```predict-output
{
  "title": "A careful deposit",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Account account = new Account(-500);",
    "        account.deposit(100);",
    "        System.out.println(account.balance());",
    "    }",
    "}",
    "",
    "class Account {",
    "    private long balance;",
    "",
    "    Account(long opening) { balance = opening; }",
    "",
    "    long balance() { return balance; }",
    "",
    "    void deposit(long amount) {",
    "        if (amount <= 0) throw new IllegalArgumentException(\"not positive\");",
    "        balance += amount;",
    "    }",
    "}"
  ],
  "options": ["-400", "100", "IllegalArgumentException"],
  "answer": 0,
  "output": ["-400"],
  "why": "deposit checks every change, but the constructor let -500 in unchecked. Methods can only keep a rule true. The constructor has to make it true first."
}
```

```predict-output
{
  "title": "A setter that checks",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Account account = new Account();",
    "        account.deposit(100);",
    "        account.setBalance(900);",
    "        System.out.println(account.balance() + \" \" + account.deposited());",
    "    }",
    "}",
    "",
    "class Account {",
    "    private long balance, deposited;",
    "    long balance() { return balance; }",
    "    long deposited() { return deposited; }",
    "    void deposit(long amount) { balance += amount; deposited += amount; }",
    "    void setBalance(long value) {",
    "        if (value < 0) throw new IllegalArgumentException(\"negative\");",
    "        balance = value;",
    "    }",
    "}"
  ],
  "options": ["900 100", "900 900", "IllegalArgumentException"],
  "answer": 0,
  "output": ["900 100"],
  "why": "setBalance checks its own field, and 900 is not negative, so it passes. But the balance should match what was deposited, a rule across two fields that a setter for one field cannot see."
}
```

```predict-output
{
  "title": "Writing to a read-only view",
  "code": [
    "Account account = new Account();",
    "account.deposit(500);",
    "account.history().add(new Transaction(1_000_000));",
    "System.out.println(account.history().size());"
  ],
  "options": ["2", "Compile error", "UnsupportedOperationException at run time"],
  "answer": 2,
  "error": "UnsupportedOperationException",
  "why": "history() still returns a List, and List declares add, so the call compiles. The view refuses only when add runs. A read-only view is enforced at run time, not by the compiler."
}
```

## In the interview

### "What is encapsulation? Is a class with private fields and public getters and setters encapsulated?"

Encapsulation means a class keeps its data private and offers only operations that keep that data valid, so no code outside the class can put an object into an invalid state. The rules it protects are its invariants, such as "the balance is never negative". So private fields with a plain setter each are not encapsulated: any caller can still write any value, which makes the class a public struct with extra steps. An encapsulated `Account` validates in its constructor, changes its balance only through `deposit` and `withdraw`, and never hands out its internal list.

**Next they ask:** "So are getters and setters always wrong?" No. A getter that returns a number or a read-only view gives nothing away, and a setter that validates its input is really an operation. What breaks encapsulation is a setter for every field by default.

### "What is the difference between encapsulation and abstraction?"

Abstraction decides what a type shows: the operations a caller needs, with the details left out, the way `List` offers `add` and `get` without saying whether an array or linked nodes sit behind them. Encapsulation is how a class protects what it hides: private data that only its own methods change, and only in ways that keep its invariants true. Abstraction is about the outside of a type, encapsulation about guarding its inside. They work together: `Account` abstracts a bank account into `deposit` and `withdraw`, and encapsulation makes those the only ways to change its balance.

**Next they ask:** "Can't reflection reach private fields anyway?" Yes: reflection, Java's API for inspecting classes at run time, can call `setAccessible(true)` and then read and write the private fields of classes on the class path, so `private` guards against mistakes, not against code that deliberately breaks in. Since Java 17 the JDK's own internals refuse it unless a package is opened with `--add-opens`.

> [!INTERVIEW]
> Name an invariant when you define encapsulation. "The balance never goes below zero, so there is no `setBalance`, only a `withdraw` that checks" shows you understand it, where "private fields with getters and setters" shows a memorized definition.

## Key takeaways

- An invariant is a rule about an object's data that holds whenever outside code can look, such as "the balance is never negative".
- Encapsulation means only the class's own code can break its invariants, so every rule lives in one place.
- A getter and a setter for every field is a public field with extra steps: `private` protects nothing when a setter accepts any value.
- Validate in the constructor so an invalid object never exists, and in every method that changes state so it stays valid.
- Tell the object what to do, such as `withdraw(fee)`, instead of asking for its data and deciding outside it.
- Never return a mutable internal collection: return a read-only view or a copy.

## Test your knowledge

```lesson-check
{
  "id": "oop-11-invariant",
  "label": "Quick check",
  "question": "Which of these is an invariant of a bank account?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "balance is a private field", "feedback": "No. That is how the class protects its rules, not a rule about the data." },
    { "id": "b", "text": "The balance is never negative", "feedback": "Correct. It is a rule about the data that must hold whenever outside code looks at the account." },
    { "id": "c", "text": "withdraw takes a long", "feedback": "No. That is a method signature. An invariant is a rule the object's data always obeys." }
  ]
}
```

```lesson-check
{
  "id": "oop-11-getter-setter",
  "label": "Quick check",
  "question": "Account has a private balance, a public getBalance() and a public setBalance(long) that stores any value. How well does it keep the balance from going negative?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Not at all: any caller can still store -500, just as with a public field.", "feedback": "Correct. The setter accepts any value, so the field is public in all but name." },
    { "id": "b", "text": "Fully, because the field is private.", "feedback": "No. private only forces callers through the setter, and the setter checks nothing." },
    { "id": "c", "text": "Well enough, if every caller checks the balance before calling the setter.", "feedback": "No. Then the rule is copied into every caller, and the one that forgets breaks it." }
  ]
}
```

```lesson-check
{
  "id": "oop-11-leaked-list",
  "label": "Quick check",
  "question": "history() returns the account's own ArrayList. A caller runs account.history().clear(). What happens?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Only the caller's copy of the list is emptied.", "feedback": "No. return hands back an arrow to the list, not a copy. There is only one list." },
    { "id": "b", "text": "It does not compile, because history is private.", "feedback": "No. private stops other classes from naming the field, not from using an object they were handed." },
    { "id": "c", "text": "The account's own history is emptied, while its balance stays the same.", "feedback": "Correct. The caller and the account share one list, so the history no longer matches the balance." }
  ]
}
```
