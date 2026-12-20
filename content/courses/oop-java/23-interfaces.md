---
title: "Interfaces: a contract for a capability"
description: "What an interface is, why code that depends on one works with classes written later, how one class signs many, and what an interface may hold since Java 8 and 9."
section: "Abstraction"
order: 23
---

Your shop's checkout takes card payments, and its code says so: `pay(CardPayment card, long amount)`. Now the shop adds UPI and a wallet. All three classes have the same two methods, `fee` and `label`, yet the checkout can't treat them alike. Try to keep a list of a customer's saved payment methods, and you hit a question with no good answer: what type goes in `List<...>`?

Java has no type that means "anything that can pay" until you declare one. That declaration is an interface. Most of the designs later in this guide, from SOLID to Strategy to every machine-coding round, are built on it.

> [!IDEA]
> An interface is a contract for a capability: classes sign it with `implements`, one class can sign many, and callers depend on the contract instead of the class.

## Matching methods don't make a shared type

Here is the checkout before any interface exists. `CardPayment` and `UpiPayment` both have `fee(long)` and `label()`, but nothing in the code connects them:

```java title="Bad: Checkout needs one method per payment class"
class Checkout {
    void pay(CardPayment card, long amount) {
        long total = amount + card.fee(amount);
        System.out.println(card.label() + " charges " + total);
    }

    void pay(UpiPayment upi, long amount) {
        long total = amount + upi.fee(amount);
        System.out.println(upi.label() + " charges " + total);
    }
}
```

The two methods are copies with a different parameter type, and the wallet would add a third. Worse, there is still no type for "the payment the customer picked". A `List<Object>` would hold both, but you can't call `fee()` through an `Object` reference, because the compiler only allows the methods of the declared type ([lesson 19](/learn/oop-java/19-static-and-dynamic-type)).

Java doesn't care that two classes happen to have methods with the same names. Two types are related only when the code declares it.

## An interface is a contract the compiler checks

An interface is a type that lists methods without writing their bodies. It says what a class must be able to do, never how. A method declared with just a semicolon instead of a body is an abstract method: a promise that some class will supply the code.

A class signs the contract with the keyword `implements`, and from then on the compiler holds it to every promise. If `CardPayment` left out `label()`, it would not compile. Start at `Payment.java`, then click through the classes that sign it and the checkout that uses it:

```java title="Payment.java"
public interface Payment {
    long fee(long amount);

    String label();
}
```

```java title="CardPayment.java"
public class CardPayment implements Payment {
    @Override
    public long fee(long amount) {
        return amount * 2 / 100;
    }

    @Override
    public String label() {
        return "Card";
    }
}
```

```java title="UpiPayment.java"
public class UpiPayment implements Payment {
    @Override
    public long fee(long amount) {
        return 0;
    }

    @Override
    public String label() {
        return "UPI";
    }
}
```

```java title="WalletPayment.java"
public class WalletPayment implements Payment {
    @Override
    public long fee(long amount) {
        return amount / 100;
    }

    @Override
    public String label() {
        return "Wallet";
    }
}
```

```java title="Checkout.java"
import java.util.List;

public class Checkout {
    static void pay(Payment payment, long amount) {
        long total = amount + payment.fee(amount);
        System.out.println(payment.label() + " charges " + total);
    }

    public static void main(String[] args) {
        List<Payment> saved = List.of(
                new CardPayment(), new UpiPayment(), new WalletPayment());
        for (Payment payment : saved) {
            pay(payment, 10_000);
        }
    }
}
```

```text title="Output"
Card charges 10200
UPI charges 10000
Wallet charges 10100
```

One `pay` method now handles all three. It asks for a `Payment` and calls only what the contract promises, yet each call runs the right class's code, because the object decides which method runs ([lesson 18](/learn/oop-java/18-polymorphism)). And `List<Payment>` answers the opening question: a payment is anything that signed the contract.

`@Override` works on interface methods too. It asks the compiler to confirm that the method really implements one from the contract, so a typo in a name becomes a compile error. What you can't do is `new Payment()`: an interface has no code behind its promises, so it only ever describes objects made from classes that implement it.

## Callers depend on the contract, not the class

Step through the class diagram to see the shape this gives the code, and watch which arrows touch `Checkout`:

```class-diagram
{
  "title": "Checkout depends only on the Payment contract",
  "types": [
    { "name": "Checkout", "at": [0, 0], "members": ["+ static pay(Payment, long) : void"] },
    { "name": "Payment", "kind": "interface", "at": [1, 0], "members": ["+ fee(long amount) : long", "+ label() : String"] },
    { "name": "CardPayment", "at": [0, 1], "members": ["+ fee(long amount) : long", "+ label() : String"] },
    { "name": "UpiPayment", "at": [1, 1], "members": ["+ fee(long amount) : long", "+ label() : String"] },
    { "name": "WalletPayment", "at": [2, 1], "members": ["+ fee(long amount) : long", "+ label() : String"] }
  ],
  "relations": [
    { "from": "Checkout", "to": "Payment", "type": "dependency", "label": "uses" },
    { "from": "CardPayment", "to": "Payment", "type": "implements" },
    { "from": "UpiPayment", "to": "Payment", "type": "implements" },
    { "from": "WalletPayment", "to": "Payment", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["Checkout", "Payment"],
      "caption": "Checkout has one arrow, to the Payment interface. A dashed open arrow means it uses Payment, here as a parameter type."
    },
    {
      "show": ["Checkout", "Payment", "CardPayment", "UpiPayment"],
      "focus": ["CardPayment->Payment", "UpiPayment->Payment"],
      "caption": "A dashed line with a hollow triangle means implements. Each class signs the contract and supplies both methods."
    },
    {
      "show": ["Checkout", "Payment", "CardPayment", "UpiPayment", "WalletPayment"],
      "focus": ["WalletPayment", "WalletPayment->Payment"],
      "caption": "WalletPayment signs the same contract. No arrow into Checkout changed, so Checkout needs no edit to accept it."
    }
  ]
}
```

That shape has a name, programming to an interface: you give variables, parameters and fields the interface type, and name the concrete class only where the object is created.

You have done it already if you've written `List<String> items = new ArrayList<>()`. `List` is an interface in the JDK, and `ArrayList` and `LinkedList` are two classes that implement it. Watch one variable move from one to the other:

```java title="Cart.java"
import java.util.ArrayList;
import java.util.LinkedList;
import java.util.List;

public class Cart {
    public static void main(String[] args) {
        List<String> items = new ArrayList<>();
        items.add("Pen");
        items.add("Notebook");
        describe(items);

        items = new LinkedList<>(items);
        items.add("Stapler");
        describe(items);
    }

    static void describe(List<String> items) {
        String kind = items.getClass().getSimpleName();
        System.out.println(kind + " holding " + items);
    }
}
```

```text title="Output"
ArrayList holding [Pen, Notebook]
LinkedList holding [Pen, Notebook, Stapler]
```

`describe` asks for a `List`, so it takes both, and `items` can point at a `LinkedList` later because its declared type is `List`. Had both been written as `ArrayList<String>`, `describe` couldn't accept the `LinkedList` at all, and switching would mean editing every place the type appears.

## A class can sign many contracts

A class extends only one class, but it can implement as many interfaces as it needs, listed after `implements` with commas. Each interface names one capability.

Say wallet payments can be refunded but UPI payments can't. Then refunding is a separate contract, and `WalletPayment` signs both. Watch one wallet object travel as a `Payment` and as a `Refundable`:

```java title="Payment.java"
public interface Payment {
    long fee(long amount);

    String label();
}
```

```java title="Refundable.java"
public interface Refundable {
    void refund(long amount);
}
```

```java title="WalletPayment.java"
public class WalletPayment implements Payment, Refundable {
    private long balance = 50_000;

    @Override
    public long fee(long amount) {
        return amount / 100;
    }

    @Override
    public String label() {
        return "Wallet";
    }

    @Override
    public void refund(long amount) {
        balance += amount;
        System.out.println("Wallet balance is now " + balance);
    }
}
```

```java title="Refunds.java"
public class Refunds {
    static void refundOrder(Refundable method, long amount) {
        method.refund(amount);
    }

    public static void main(String[] args) {
        WalletPayment wallet = new WalletPayment();
        Payment payment = wallet;
        System.out.println(payment.label() + " fee: " + payment.fee(10_000));
        refundOrder(wallet, 2_500);
        System.out.println(wallet instanceof Refundable);
    }
}
```

```text title="Output"
Wallet fee: 100
Wallet balance is now 52500
true
```

`refundOrder` asks for a `Refundable`, so through that parameter it can call `refund` and nothing else; fees are none of its business. It would accept any class that signs `Refundable`, payment or not. The JDK is full of these one-capability contracts: `Comparable` for things that can be ordered, `Runnable` for things that can be run, `AutoCloseable` for things that can be closed.

Why many interfaces but only one superclass? Two superclasses could each bring a field or a method body with the same name, and Java would have to pick one ([lesson 13](/learn/oop-java/13-inheritance)). An abstract method brings neither, so if two interfaces both ask for `label()`, the one `label()` you write keeps both promises. Default methods, coming next, do bring bodies, and when two of them clash the compiler makes you choose ([lesson 24](/learn/oop-java/24-abstract-class-vs-interface)).

## What an interface can hold besides promises

Everything in an interface comes with modifiers you don't have to write. To the compiler, these two versions are the same interface:

```code-compare
{
  "title": "What you write, and what the compiler reads",
  "panes": [
    {
      "label": "What you write",
      "tone": "neutral",
      "code": ["interface Payment {", "    long FEE_CAP = 2_000;", "", "    long fee(long amount);", "}"],
      "notes": [{ "line": 2, "text": "No modifiers written, yet assigning FEE_CAP anywhere else is a compile error." }]
    },
    {
      "label": "What the compiler reads",
      "tone": "neutral",
      "code": ["interface Payment {", "    public static final long FEE_CAP = 2_000;", "", "    public abstract long fee(long amount);", "}"],
      "notes": [{ "line": 4, "text": "Public and abstract, so a class that implements fee must declare it public too." }]
    }
  ],
  "verdict": "Both compile to the same interface. Writing the modifiers out is legal but redundant, so most code leaves them off."
}
```

A field in an interface is always a constant because an interface has no objects of its own to keep a value in. There is one copy, shared by everyone, and it never changes.

Since Java 8 and 9, an interface can also hold code. Here is `Payment` with one of each kind of method. Amounts are in paise, and a fee is capped at 2,000. Watch which `receipt` each payment ends up using:

```java title="Payment.java"
public interface Payment {
    long FEE_CAP = 2_000;

    long fee(long amount);

    String label();

    default String receipt(long amount) {
        return label() + " charges " + (amount + cappedFee(amount));
    }

    static long percent(long amount, int percent) {
        return amount * percent / 100;
    }

    private long cappedFee(long amount) {
        return Math.min(fee(amount), FEE_CAP);
    }
}
```

```java title="CardPayment.java"
public class CardPayment implements Payment {
    @Override
    public long fee(long amount) {
        return Payment.percent(amount, 2);
    }

    @Override
    public String label() {
        return "Card";
    }
}
```

```java title="UpiPayment.java"
public class UpiPayment implements Payment {
    @Override
    public long fee(long amount) {
        return 0;
    }

    @Override
    public String label() {
        return "UPI";
    }

    @Override
    public String receipt(long amount) {
        return "UPI charges " + amount + ", no fee";
    }
}
```

```java title="Checkout.java"
public class Checkout {
    public static void main(String[] args) {
        Payment card = new CardPayment();
        Payment upi = new UpiPayment();
        System.out.println(card.receipt(50_000));
        System.out.println(card.receipt(250_000));
        System.out.println(upi.receipt(250_000));
    }
}
```

```text title="Output"
Card charges 51000
Card charges 252000
UPI charges 250000, no fee
```

Each kind of method has its own job:

- A **default method** (Java 8) has a body that every implementing class inherits. `CardPayment` keeps the default `receipt`, which capped its 5,000 fee at 2,000 on the second line, while `UpiPayment` overrides it. Defaults let an interface gain a method without breaking every class that already implements it. Java 8 added `forEach` to `Iterable` this way.
- A **static method** (Java 8) belongs to the interface itself, and you call it through the interface's name. Even inside `CardPayment` it has to be `Payment.percent(...)`, because implementing classes don't inherit it.
- A **private method** (Java 9) is a helper for the interface's own code. `cappedFee` stays out of the contract: no class has to write it, and no caller can call it.

| Member | Since | Has a body | What implementing classes get |
| --- | --- | --- | --- |
| abstract method | Java 1.0 | no | must write it, as `public` |
| constant | Java 1.0 | | inherit it, and can't change it |
| `default` method | Java 8 | yes | inherit it, and may override it |
| `static` method | Java 8 | yes | nothing; call it as `Payment.percent(...)` |
| `private` method | Java 9 | yes | nothing; only the interface's own code sees it |

What an interface still can't have is instance fields or a constructor. It describes what objects can do, never what they store, which is why abstract classes ([lesson 22](/learn/oop-java/22-abstract-classes)) still exist.

## Common mistakes

```predict-output
{
  "title": "An implementation without public",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Payment card = new CardPayment();",
    "        System.out.println(card.fee(1_000));",
    "    }",
    "}",
    "",
    "interface Payment {",
    "    long fee(long amount);",
    "}",
    "",
    "class CardPayment implements Payment {",
    "    long fee(long amount) {",
    "        return amount * 2 / 100;",
    "    }",
    "}"
  ],
  "options": ["20", "Compile error", "IllegalAccessError at run time"],
  "answer": 1,
  "error": "attempting to assign weaker access privileges; was public",
  "why": "fee is implicitly public in the interface. Without public, CardPayment's version is package-private, and an implementation may never narrow access, so the class does not compile."
}
```

```predict-output
{
  "title": "An interface field with no value",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new CardPayment().limit());",
    "    }",
    "}",
    "",
    "interface Payment {",
    "    long dailyLimit;",
    "",
    "    long limit();",
    "}",
    "",
    "class CardPayment implements Payment {",
    "    public long limit() { return 100_000; }",
    "}"
  ],
  "options": ["100000", "0", "Compile error"],
  "answer": 2,
  "error": "error: = expected",
  "why": "Every interface field is public static final, a constant, so it needs its value right where it is declared. Per-object state like a daily limit belongs in the class."
}
```

```predict-output
{
  "title": "A static method through the implementing class",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(CardPayment.percent(1_000, 2));",
    "    }",
    "}",
    "",
    "interface Payment {",
    "    static long percent(long amount, int percent) {",
    "        return amount * percent / 100;",
    "    }",
    "}",
    "",
    "class CardPayment implements Payment {}"
  ],
  "options": ["20", "Compile error", "0"],
  "answer": 1,
  "error": "error: cannot find symbol",
  "why": "A static method in a class is inherited by subclasses, but a static method in an interface is not. It must be called as Payment.percent(1_000, 2)."
}
```

## In the interview

### "What can an interface contain since Java 8 and 9?"

Before Java 8, an interface held abstract methods, which are implicitly public and abstract, and constants, which are implicitly public, static and final. Java 8 added default methods, which have a body that implementing classes inherit and may override, and static methods, which you call through the interface name and which aren't inherited. Java 9 added private methods, so default methods can share helper code without making it part of the contract. An interface still can't have instance fields or constructors, because it holds no per-object state.

**Next they ask:** "Why were default methods added?" So an interface can grow without breaking every class that implements it. Java 8 added `forEach` to `Iterable` and `sort` to `List` as defaults, and existing collection classes kept compiling.

### "Why program to an interface?"

Giving variables, parameters and fields an interface type means the code depends only on what it needs, not on one class. With `List<String> items = new ArrayList<>()`, switching to a `LinkedList` is a one-line edit. A `pay(Payment p)` method accepts card, UPI and wallet payments, including ones written next year, without changing, and a test can pass in a fake `Payment`. The cost is a little indirection, so it pays off where there are, or will be, several implementations.

**Next they ask:** "Can you instantiate an interface?" No, `new Payment()` does not compile. `new Payment() { ... }` with a body works, because it creates an anonymous class that implements the interface ([lesson 32](/learn/oop-java/32-nested-and-inner-classes)).

> [!INTERVIEW]
> When you sketch a design, name the capability before the classes: "anything that can pay is a `Payment`". Interviewers listen for whether your callers depend on that contract or on a concrete class.

## Key takeaways

- An interface is a type that lists what a class must be able to do; `implements` signs it, and the compiler checks every promise is kept.
- Code that depends on an interface works with every class that implements it, including classes written later, so adding one doesn't edit the caller.
- A class extends one class but can implement many interfaces, and each caller sees only the contract it asked for.
- Interface methods are public, so implementations must be public too; interface fields are always `public static final` constants.
- Java 8 added default and static methods and Java 9 added private ones, but an interface still has no instance fields and no constructor.

## Test your knowledge

```lesson-check
{
  "id": "oop-23-public-implementation",
  "label": "Quick check",
  "question": "Payment declares long fee(long amount). CardPayment implements it as long fee(long amount), with no access modifier. What happens?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "It works; package-private is fine for a class in the same package", "feedback": "No. The interface method is public, and an implementation may not narrow its access." },
    { "id": "b", "text": "It compiles, but calling fee through a Payment reference fails at run time", "feedback": "No. The problem is caught earlier: the class itself does not compile." },
    { "id": "c", "text": "CardPayment does not compile, because it assigns weaker access than public", "feedback": "Correct. Interface methods are implicitly public, so the implementation must say public." }
  ]
}
```

```lesson-check
{
  "id": "oop-23-program-to-interface",
  "label": "Quick check",
  "question": "Checkout has one method, pay(Payment p). A new GiftCardPayment class implements Payment. What must change in Checkout?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Nothing", "feedback": "Correct. Checkout depends only on the Payment contract, and GiftCardPayment signs it." },
    { "id": "b", "text": "A new overload, pay(GiftCardPayment p)", "feedback": "No. That is the one-method-per-class design the interface replaced." },
    { "id": "c", "text": "A cast to GiftCardPayment inside pay", "feedback": "No. pay only calls methods the contract promises, and the object picks the code at run time." }
  ]
}
```

```lesson-check
{
  "id": "oop-23-static-not-inherited",
  "label": "Quick check",
  "question": "Payment has static long percent(long amount, int percent). Inside CardPayment, which call compiles?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "percent(amount, 2)", "feedback": "No. Static interface methods are not inherited, so the name alone is not found." },
    { "id": "b", "text": "Payment.percent(amount, 2)", "feedback": "Correct. A static interface method is called through the interface's name." },
    { "id": "c", "text": "this.percent(amount, 2)", "feedback": "No. CardPayment doesn't inherit percent, so this.percent is not found either." }
  ]
}
```
