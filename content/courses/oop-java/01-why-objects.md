---
title: "Why objects exist"
description: "How programming got from GOTO to objects, what each step fixed and what it left broken, and why an object that guards its own data is the idea Java is built on."
section: "Objects and Memory"
order: 1
---

Before you learn what classes and objects are, it helps to see the problem they were invented to solve. Once you see it, object-oriented programming stops feeling like a list of rules to memorize. Encapsulation, inheritance, polymorphism and every design pattern later in this guide answer the same question: **who is allowed to change this data, and how do we keep it correct?**

It took programming about thirty years to bring objects to most programmers. This lesson retraces that path in four steps, using one tiny bank account the whole way. At each step you'll see what got better and what still went wrong, because what still went wrong is exactly what the next step fixed.

> [!IDEA]
> An object keeps some data together with the rules for changing it, so the rest of the program cannot put that data into a bad state.

## Step 1: one long list of instructions

The first programs, in the 1950s and early 1960s, were long lists of instructions that ran from top to bottom. To repeat something or skip something, you jumped to another line with `GOTO`. Here is a bank balance written that way, in the style of early BASIC:

```text title="BASIC, 1960s style"
10 BALANCE = 1000
20 INPUT AMOUNT
30 IF AMOUNT > BALANCE THEN GOTO 60
40 BALANCE = BALANCE - AMOUNT
50 GOTO 20
60 PRINT "INSUFFICIENT FUNDS"
70 GOTO 20
```

Seven lines are easy to follow. Now imagine five thousand. To understand what line 40 does, you need to know every line that can jump to it, and any line in the program can. People called the result spaghetti code: paths through the program that tangle like noodles in a bowl.

## Step 2: functions organize the code

In 1968 the computer scientist Edsger Dijkstra wrote a short letter that ran under the title "Go To Statement Considered Harmful". He argued that programs should be built from a few well-behaved shapes instead of arbitrary jumps: `if` and `else`, loops, and functions, which are named blocks of code that you call and that return to where you called them. This became known as structured programming, and languages like Pascal (1970) and C (1972) made it the normal way to write code.

Functions were a big step forward, because you can read `withdraw` on its own and know what it does. This style is also called procedural programming: the program is a set of procedures that work on data. Here is the bank in procedural style, written in Java:

```java title="Bad: The rule is in one function, the data is open to all"
class Bank {
    static long[] balances = new long[100];

    static void withdraw(int id, long amount) {
        if (amount > balances[id]) {
            throw new IllegalStateException("insufficient funds");
        }
        balances[id] -= amount;
    }
}

class Report {
    static void fixRounding(int id) {
        Bank.balances[id] = -500;
    }
}
```

The code is organized, but look at where the data lives. `balances` is a static field, which in Java means one shared copy that any class in the program can read and write. The overdraft rule is written once, inside `withdraw`, and nothing forces anyone to go through `withdraw`. `Report.fixRounding` sets a balance straight to -500, it compiles, and nothing stops it.

In a codebase of four hundred classes, a negative balance turns into a hunt, because any of them could have written it.

> [!NOTE]
> Procedural code is not bad code. Plenty of good programs are procedural. The trouble starts when many procedures share the same data and each one has to remember the rules.

## Step 3: hide the data behind its rules

The fix arrived in the early 1970s. In 1972 David Parnas argued that each part of a program should hide its data behind a small set of operations, an idea he called information hiding. In 1974 Barbara Liskov's language CLU made this a language feature with abstract data types: types whose data can only be reached through the operations they define. Languages that work this way are called object-based. They have objects that bundle data with operations, and the data stays hidden.

In Java you get this with a class and the keyword `private`. Here is the account again, now as an object. The example has two files: switch tabs to see `Bank.java`, which uses the account.

```java title="Account.java"
public class Account {
    private long balance;

    public long balance() {
        return balance;
    }

    public void deposit(long amount) {
        if (amount <= 0) {
            throw new IllegalArgumentException("amount must be positive");
        }
        balance += amount;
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
        Account account = new Account();
        account.deposit(1_000);
        account.withdraw(300);
        System.out.println("Balance: " + account.balance());
        account.withdraw(5_000);
    }
}
```

```text title="Output"
Balance: 700
Exception in thread "main" java.lang.IllegalStateException: insufficient funds
	at Account.withdraw(Account.java:17)
	at Bank.main(Bank.java:7)
```

Three things changed, and each one matters:

1. `balance` is `private`, so only code inside `Account` can touch it. If any other class writes `account.balance = -500;`, the compiler refuses. The bug from step 2 can no longer be written at all.
2. The rules sit right next to the data they protect. To learn every rule about a balance, you read one file.
3. The only ways to change the balance are `deposit` and `withdraw`, and both check their input before changing anything.

The stack trace in the output shows where the refusal happened: inside `Account.withdraw`, on line 17, before the subtraction. Step through the same four lines to watch the object protect itself:

```heap-view
{
  "title": "An account that refuses",
  "code": [
    "Account account = new Account();",
    "account.deposit(1_000);",
    "account.withdraw(300);",
    "account.withdraw(5_000);"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "new builds an Account on the heap. Its balance starts at 0, the default for a long field.",
      "stack": [{ "frame": "main", "vars": { "account": "@acc" } }],
      "heap": [{ "id": "acc", "class": "Account", "fields": { "balance": 0 } }]
    },
    {
      "line": 2,
      "caption": "deposit checks that 1,000 is positive, then adds it.",
      "stack": [{ "frame": "main", "vars": { "account": "@acc" } }],
      "heap": [{ "id": "acc", "class": "Account", "fields": { "balance": 1000 } }]
    },
    {
      "line": 3,
      "caption": "withdraw checks that there is enough money, then subtracts 300.",
      "stack": [{ "frame": "main", "vars": { "account": "@acc" } }],
      "heap": [{ "id": "acc", "class": "Account", "fields": { "balance": 700 } }]
    },
    {
      "line": 4,
      "caption": "5,000 is more than 700, so withdraw throws before touching the balance. The object is still valid.",
      "stack": [{ "frame": "main", "vars": { "account": "@acc" } }],
      "heap": [{ "id": "acc", "class": "Account", "fields": { "balance": 700 } }],
      "error": "IllegalStateException: insufficient funds"
    }
  ]
}
```

Look at the last step: the withdrawal fails and the balance is still 700. An object that refuses a change leaves itself in a valid state. Keeping data private and changing it only through methods that check the rules is called encapsulation, and [Part 2](/learn/oop-java/10-access-modifiers) of this guide is about doing it well.

> [!TIP]
> When you design a class, start with every field `private`. Then add methods for what callers need to do, such as `withdraw`, rather than a setter for every field.

## Step 4: many kinds of account, one way to use them

Object-based code still had a gap. A bank has more than one kind of account: a savings account can't go below zero, while a current account may be overdrawn up to a limit. In an object-based language those are two unrelated types, so every piece of code that handles accounts needs an `if` to ask which kind it has. Add a third kind and you edit every one of those `if`s.

The answer had appeared years earlier. Simula 67, designed in Norway by Ole-Johan Dahl and Kristen Nygaard, introduced classes, subclasses and methods that a subclass can redefine. A subclass extends another class and inherits its data and methods, which is called inheritance. In the 1970s Alan Kay and his team at Xerox PARC built Smalltalk entirely around objects, and Kay coined the term object-oriented. C++ (1985) and Java (1995) brought these ideas to most programmers.

With inheritance, one `withdraw` can serve every kind of account. Each kind answers a single question its own way: how far below zero may I go?

```java title="Account.java"
public abstract class Account {
    private long balance;

    public long balance() {
        return balance;
    }

    abstract long overdraftLimit();

    public void deposit(long amount) {
        if (amount <= 0) {
            throw new IllegalArgumentException("amount must be positive");
        }
        balance += amount;
    }

    public void withdraw(long amount) {
        if (amount > balance + overdraftLimit()) {
            throw new IllegalStateException("insufficient funds");
        }
        balance -= amount;
    }
}
```

```java title="Savings.java"
public class Savings extends Account {
    @Override
    long overdraftLimit() {
        return 0;
    }
}
```

```java title="Current.java"
public class Current extends Account {
    @Override
    long overdraftLimit() {
        return 10_000;
    }
}
```

```java title="Bank.java"
public class Bank {
    public static void main(String[] args) {
        Account[] accounts = { new Savings(), new Current() };
        for (Account account : accounts) {
            account.deposit(600);
            String kind = account.getClass().getSimpleName();
            try {
                account.withdraw(1_000);
                System.out.println(kind + ": balance " + account.balance());
            } catch (IllegalStateException e) {
                System.out.println(kind + ": refused, " + e.getMessage());
            }
        }
    }
}
```

```text title="Output"
Savings: refused, insufficient funds
Current: balance -400
```

`Account` is now `abstract`, which means you can't create a plain `Account`, only a `Savings` or a `Current`. It leaves `overdraftLimit()` for each subclass to fill in. `Bank` never asks which kind of account it is holding. It calls `withdraw` on each one, and each object supplies its own limit. One call that behaves differently depending on the object is called polymorphism. Adding a fixed-deposit account later means writing one new class, while `Account` and `Bank` stay exactly as they are.

Here is the same design as a class diagram, the picture this guide uses for how types relate. The hollow triangle means "extends", and the dashed arrow means "uses":

```class-diagram
{
  "title": "One withdraw for every kind of account",
  "types": [
    { "name": "Account", "kind": "abstract", "at": [0, 0], "members": ["- balance : long", "+ deposit(long amount) : void", "+ withdraw(long amount) : void", "~ abstract overdraftLimit() : long"] },
    { "name": "Bank", "at": [1, 0], "members": ["+ static main(String[] args) : void"] },
    { "name": "Savings", "at": [0, 1], "members": ["~ overdraftLimit() : long"] },
    { "name": "Current", "at": [1, 1], "members": ["~ overdraftLimit() : long"] }
  ],
  "relations": [
    { "from": "Bank", "to": "Account", "type": "dependency", "label": "uses" },
    { "from": "Savings", "to": "Account", "type": "extends" },
    { "from": "Current", "to": "Account", "type": "extends" }
  ]
}
```

How Java finds the right `overdraftLimit()` at run time is [lesson 19](/learn/oop-java/19-static-and-dynamic-type), and why "add a class, change nothing else" is such a valuable property is [lesson 40](/learn/oop-java/40-open-closed).

## Java today

Modern Java mixes objects with a few newer tools: lambdas in Java 8 ([lesson 33](/learn/oop-java/33-lambdas-and-functional-interfaces)), records in Java 16 ([lesson 29](/learn/oop-java/29-records)), and sealed types with pattern matching in Java 17 and 21 ([lesson 31](/learn/oop-java/31-sealed-types)). The habit is objects where behaviour varies and plain data where it doesn't.

## The whole journey at a glance

| Step | When, and in what | What it added | What still went wrong |
| --- | --- | --- | --- |
| Unstructured | 1950s and 60s: assembly, early FORTRAN and BASIC | jumps to any line with `GOTO` | nobody could follow the flow of a large program |
| Procedural | 1960s and 70s: ALGOL, Pascal, C | `if`, loops and functions instead of jumps | data stayed shared, so any function could break any rule |
| Object-based | 1970s and 80s: CLU, Modula-2, Ada 83 | data hidden behind the operations that guard it | each kind of thing was a separate type that code could not treat alike |
| Object-oriented | Simula 67, Smalltalk-80, C++ (1985), Java (1995) | classes, inheritance and polymorphism | deep class trees tie code together ([lesson 35](/learn/oop-java/35-composition-over-inheritance)) |

The steps follow ideas, not dates. Simula had classes and inheritance in 1967, before Pascal existed, but objects reached most programmers only with C++ and Java. The line between the last two steps was drawn by Peter Wegner in 1987: a language with objects is object-based, and it becomes object-oriented once it adds classes and inheritance.

## Common mistakes

Three ideas trip people up when they first meet objects. Try each one before you reveal the answer.

```predict-output
{
  "title": "Reaching past the methods",
  "code": [
    "Savings account = new Savings();",
    "account.balance = -500;",
    "System.out.println(account.balance());"
  ],
  "options": ["-500", "Compile error", "IllegalStateException at run time"],
  "answer": 1,
  "error": "error: balance has private access in Account",
  "why": "balance is private to Account, so the compiler rejects any code outside Account that touches it. The rule in withdraw cannot be skipped, not even by a subclass object."
}
```

```predict-output
{
  "title": "Classes, but not objects",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Account account = new Account();",
    "        AccountUtils.deposit(account, 1_000);",
    "        account.balance = -500;",
    "        System.out.println(account.balance);",
    "    }",
    "}",
    "",
    "class Account {",
    "    public long balance;",
    "}",
    "",
    "class AccountUtils {",
    "    static void deposit(Account a, long amount) {",
    "        if (amount <= 0) throw new IllegalArgumentException(\"not positive\");",
    "        a.balance += amount;",
    "    }",
    "}"
  ],
  "options": ["1000", "-500", "IllegalArgumentException", "Compile error"],
  "answer": 1,
  "output": ["-500"],
  "why": "The rule lives in AccountUtils and the data is public, so any line can skip the rule. A class with public fields and static helpers is procedural code wearing a class."
}
```

```predict-output
{
  "title": "Whose private field?",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Account mine = new Account(100);",
    "        Account yours = new Account(900);",
    "        mine.takeFrom(yours);",
    "        System.out.println(mine.balance() + \" \" + yours.balance());",
    "    }",
    "}",
    "",
    "class Account {",
    "    private long balance;",
    "    Account(long balance) { this.balance = balance; }",
    "    long balance() { return balance; }",
    "    void takeFrom(Account other) {",
    "        balance += other.balance;",
    "        other.balance = 0;",
    "    }",
    "}"
  ],
  "options": ["Compile error: balance is private", "1000 0", "100 900"],
  "answer": 1,
  "output": ["1000 0"],
  "why": "private means private to the Account class, not to one object. Code inside Account may read and change any Account's balance. The wall stands between classes, not between objects."
}
```

## In the interview

### "What is object-oriented programming, and why use it?"

Object-oriented programming organizes a program as objects. Each object holds some data together with the only code allowed to change it, so the rest of the program can't put that data into an invalid state, and each rule lives in exactly one place. On top of that, inheritance and polymorphism let different kinds of objects answer the same method call in their own way, so you can add a new kind of object without changing the code that uses it.

Interviewers usually follow up by asking for the four ideas behind it, the "four pillars":

| Pillar | What it means | In Java | Where this guide teaches it |
| --- | --- | --- | --- |
| Encapsulation | an object guards its own data | `private` fields, methods that check | [Part 2](/learn/oop-java/10-access-modifiers) |
| Inheritance | a class reuses and extends another | `extends` | [Part 3](/learn/oop-java/13-inheritance) |
| Polymorphism | one call, different behaviour per object | overriding | [Part 4](/learn/oop-java/18-polymorphism) |
| Abstraction | depend on what a thing does, not how | interfaces, abstract classes | [Part 5](/learn/oop-java/22-abstract-classes) |

**Next they ask:** "What is the difference between object-based and object-oriented?" An object-based language has objects that hide their data, like Ada 83 or Visual Basic 6. An object-oriented language adds classes with inheritance, and with it polymorphism, like Java.

**And then:** "Is Java purely object-oriented?" No. Primitives such as `int` are not objects, static methods belong to no object, and modern Java adds lambdas and records alongside its objects.

> [!INTERVIEW]
> You rarely score points for reciting the pillars. You score them when your design shows them: fields kept private, kinds of things modelled as types, and no `switch` asking what type an object is.

## Key takeaways

- Each step in programming's history moved the rules closer to the data they protect.
- Procedural code organizes the code but leaves the data open to every function.
- An object keeps its data `private` and changes it only through methods that check the rules, so it can never be left in a bad state.
- Inheritance and polymorphism let one piece of code work with many kinds of object, and let you add new kinds without editing it.
- A class with public fields and static helper methods is procedural code, even though it uses classes.

## Test your knowledge

```lesson-check
{
  "id": "oop-01-procedural-gap",
  "label": "Quick check",
  "question": "What problem did structured, procedural programming leave unsolved?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Code jumped around with GOTO.", "feedback": "No. Removing GOTO was what structured programming fixed." },
    { "id": "b", "text": "Any function could change any data, so one line could break a rule everywhere.", "feedback": "Correct. Functions organized the code, but the data stayed open to all of it." },
    { "id": "c", "text": "Programs could not be split into functions.", "feedback": "No. Functions were exactly what procedural programming added." }
  ]
}
```

```lesson-check
{
  "id": "oop-01-object-based",
  "label": "Quick check",
  "question": "What does an object-oriented language have that an object-based one lacks?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Data hidden behind the methods that guard it", "feedback": "No. Object-based languages already hide data. That is what makes them object-based." },
    { "id": "b", "text": "Objects at all", "feedback": "No. Object-based languages have objects. The name says so." },
    { "id": "c", "text": "Classes with inheritance, and with it polymorphism", "feedback": "Correct. That is the line Wegner drew in 1987, and the reason one withdraw can serve every kind of account." }
  ]
}
```

```lesson-check
{
  "id": "oop-01-utility-class",
  "label": "Quick check",
  "question": "A class has only public fields, and another class has static methods that check and change them. Is this object-oriented design?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "No. The data and its rules live apart, so this is procedural code in classes.", "feedback": "Correct. Any line can change the public fields without passing the checks." },
    { "id": "b", "text": "Yes, because it uses classes.", "feedback": "No. Using the class keyword is not the point. Keeping rules with their data is." },
    { "id": "c", "text": "Yes, if the static methods check every change.", "feedback": "No. The checks only help code that calls them. Public fields let everyone else skip them." }
  ]
}
```
