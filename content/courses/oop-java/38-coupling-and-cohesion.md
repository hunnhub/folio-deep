---
title: "Coupling and cohesion"
description: "Why one new rule edits five classes in one design and one class in another, and how the Law of Demeter, tell don't ask, DRY, KISS and YAGNI keep each change in one place."
section: "Design Principles"
order: 38
---

A shop gets a new rule: orders of 1,000 or more get 10% off. Two teams have built the same shop with the same features. The first team edits one method and ships before lunch. The second team edits five classes, misses one, and the next day a customer's receipt shows a different total from the amount their card was charged.

Neither team wrote broken Java. The difference is where the pricing rule lives, and how many classes lean on the details around it. Those two things have names, cohesion and coupling, and every design principle in the rest of this part of the guide is a way to improve one of them.

> [!IDEA]
> Keep the code that changes together in one place (high cohesion), and keep the connections between places few and narrow (low coupling).

## One rule, copied into five classes

Here is the second team's shop. An `Order` holds a list of `Line`s, and each line has a price and a quantity. Five classes need the order's total. Here are three of them: `Checkout` charges it, `Receipt` prints it and `Points` turns it into loyalty points. Watch how each one gets the total:

```java title="Bad: Every class works out the total for itself"
import java.util.ArrayList;
import java.util.List;

class Line {
    public long price;
    public int qty;
}

class Order {
    public List<Line> lines = new ArrayList<>();
}

class Checkout {
    long charge(Order order) {
        long total = 0;
        for (Line line : order.lines) total += line.price * line.qty;
        return total;
    }
}

class Receipt {
    String print(Order order) {
        long total = 0;
        for (Line line : order.lines) total += line.price * line.qty;
        return "Receipt total: " + total;
    }
}

class Points {
    long earned(Order order) {
        long total = 0;
        for (Line line : order.lines) total += line.price * line.qty;
        return total / 100;
    }
}
```

Each class reaches into `Order` for its list, reaches into every `Line` for its fields, and runs the same loop. It compiles and it works. Now step through what the discount does to this design:

```class-diagram
{
  "title": "Design 1: every class computes the total",
  "types": [
    { "name": "InvoiceEmail", "at": [0, 0], "members": ["+ send(Order o) : void"] },
    { "name": "Receipt", "at": [1, 0], "members": ["+ print(Order o) : String"] },
    { "name": "SalesReport", "at": [2, 0], "members": ["+ add(Order o) : void"] },
    { "name": "Checkout", "at": [0, 1], "members": ["+ charge(Order o) : long"] },
    { "name": "Order", "at": [1, 1], "members": ["+ lines : List<Line>"] },
    { "name": "Points", "at": [2, 1], "members": ["+ earned(Order o) : long"] },
    { "name": "Line", "at": [1, 2], "members": ["+ price : long", "+ qty : int"] }
  ],
  "relations": [
    { "from": "InvoiceEmail", "to": "Order", "type": "dependency" },
    { "from": "Receipt", "to": "Order", "type": "dependency" },
    { "from": "SalesReport", "to": "Order", "type": "dependency" },
    { "from": "Checkout", "to": "Order", "type": "dependency" },
    { "from": "Points", "to": "Order", "type": "dependency" },
    { "from": "Order", "to": "Line", "type": "composition", "ends": ["1", "*"] }
  ],
  "steps": [
    {
      "caption": "All five callers. InvoiceEmail and SalesReport, not shown above, carry the same loop over Order's public lines."
    },
    {
      "focus": ["InvoiceEmail", "Receipt", "SalesReport", "Checkout", "Points"],
      "caption": "New rule: 10% off from 1,000. Every class holding a copy of the loop must change, and one missed copy means two totals."
    }
  ]
}
```

The rule "what does an order cost" has no home of its own, so it lives in five places, and those five copies must agree forever. `Order`, the class that actually holds the data, doesn't change at all.

## Coupling and cohesion, named

**Coupling** is how much one class depends on the details of another. `Receipt` depends on the fact that `Order` keeps a `List` called `lines`, and that `Line` has fields called `price` and `qty`. If `Order` stores its lines in a map tomorrow, `Receipt` breaks, though nothing about receipts changed. A class with many dependencies like that is tightly coupled (high coupling). One that only calls a method or two is loosely coupled (low coupling).

**Cohesion** is how well the code inside one class belongs together. A class is highly cohesive when its fields and methods all serve one job, so a change to that job lands in that class. In the shop above, the job "price an order" has no class. A slice of it sits in five classes whose real jobs are payments, printing, email, reports and loyalty, while `Order` holds the data and none of the rules. That is low cohesion.

The two problems feed each other. Because the rule isn't in `Order`, everyone needs `Order`'s insides, and because everyone uses those insides, `Order` can't change them without breaking five classes. That gives you one practical test for both: pick a change that's likely to come, and count the classes it touches.

> [!NOTE]
> Low coupling doesn't mean no coupling. Classes that never call each other can't work together. The goal is connections that are few and narrow: one method call, not a walk through another class's fields.

## Give the rule one home

The fix is to move the rule next to the data it reads. `Order` keeps its list private and answers one question, `total()`, and each `Line` works out its own cost. Click through the files; the discount is already in, inside `Order.total()`:

```java title="Line.java"
public record Line(long price, int qty) {
    public long cost() {
        return price * qty;
    }
}
```

```java title="Order.java"
import java.util.ArrayList;
import java.util.List;

public class Order {
    private final List<Line> lines = new ArrayList<>();

    public void add(Line line) {
        lines.add(line);
    }

    public long total() {
        long sum = 0;
        for (Line line : lines) {
            sum += line.cost();
        }
        if (sum >= 1_000) {
            sum -= sum / 10; // the new rule: 10% off from 1,000
        }
        return sum;
    }
}
```

```java title="Receipt.java"
public class Receipt {
    public String print(Order order) {
        return "Receipt total: " + order.total();
    }
}
```

```java title="Points.java"
public class Points {
    public long earned(Order order) {
        return order.total() / 100;
    }
}
```

```java title="Checkout.java"
public class Checkout {
    public long charge(Order order) {
        return order.total();
    }

    public static void main(String[] args) {
        Order order = new Order();
        order.add(new Line(700, 1));
        order.add(new Line(150, 2));
        System.out.println("Charged: " + new Checkout().charge(order));
        System.out.println(new Receipt().print(order));
        System.out.println("Points: " + new Points().earned(order));
    }
}
```

```text title="Output"
Charged: 900
Receipt total: 900
Points: 9
```

Each caller makes one call and knows nothing about the list or the discount, so the card and the receipt can't disagree. Step through the same callers in this design:

```class-diagram
{
  "title": "Design 2: Order computes its own total",
  "types": [
    { "name": "InvoiceEmail", "at": [0, 0], "members": ["+ send(Order o) : void"] },
    { "name": "Receipt", "at": [1, 0], "members": ["+ print(Order o) : String"] },
    { "name": "SalesReport", "at": [2, 0], "members": ["+ add(Order o) : void"] },
    { "name": "Checkout", "at": [0, 1], "members": ["+ charge(Order o) : long"] },
    { "name": "Order", "at": [1, 1], "members": ["- lines : List<Line>", "+ add(Line line) : void", "+ total() : long"] },
    { "name": "Points", "at": [2, 1], "members": ["+ earned(Order o) : long"] },
    { "name": "Line", "kind": "record", "at": [1, 2], "members": ["- price : long", "- qty : int", "+ cost() : long"] }
  ],
  "relations": [
    { "from": "InvoiceEmail", "to": "Order", "type": "dependency" },
    { "from": "Receipt", "to": "Order", "type": "dependency" },
    { "from": "SalesReport", "to": "Order", "type": "dependency" },
    { "from": "Checkout", "to": "Order", "type": "dependency" },
    { "from": "Points", "to": "Order", "type": "dependency" },
    { "from": "Order", "to": "Line", "type": "composition", "ends": ["1", "*"] }
  ],
  "steps": [
    {
      "caption": "Order's list is now private, so the only thing a caller can do with an order is ask for total()."
    },
    {
      "focus": ["Order"],
      "caption": "The discount goes inside total(). One class changes, and all five callers get the new price without being opened."
    },
    {
      "focus": ["Line"],
      "caption": "A bulk price for 10 or more of an item goes in Line.cost(). Again one class, where the first design changes five."
    }
  ]
}
```

The two designs have the same classes and the same arrows. What changed is what each arrow carries: a loop over another class's fields before, one method call now. That's the difference between tight and loose coupling.

## The Law of Demeter: talk only to your neighbours

Coupling also hides in chains of calls. To print a shipping label, code often does this:

```java title="Bad: The caller walks through three objects to find a city"
String city = order.getCustomer().getAddress().getCity();
```

That one line depends on three facts: an `Order` has a `Customer`, a `Customer` has an `Address`, and an `Address` has a city. Suppose the business lets an order ship somewhere other than the customer's home. The address moves onto `Order`, and every chain like this one, across the whole codebase, breaks.

The Law of Demeter, named after the research project at Northeastern University where it was proposed in 1987, says a method should call methods only on its close friends: its own object, its parameters, objects it creates and its own fields. An object that one of those calls hands back is a stranger, so you don't call methods on it. Instead, ask your neighbour for what you need, and let each class pass the question one step along:

```java title="Shipping.java"
public class Shipping {
    public static void main(String[] args) {
        Order order = new Order(new Customer(new Address("Pune")));
        System.out.println("Ship to " + order.shippingCity());
    }
}

class Order {
    private final Customer customer;

    Order(Customer customer) { this.customer = customer; }

    String shippingCity() { return customer.city(); }
}

class Customer {
    private final Address address;

    Customer(Address address) { this.address = address; }

    String city() { return address.city(); }
}

class Address {
    private final String city;

    Address(String city) { this.city = city; }

    String city() { return city; }
}
```

```text title="Output"
Ship to Pune
```

`Shipping` talks only to `Order`, `Order` only to its own `customer` field, and `Customer` only to its own `address`. If the shipping address moves onto the order, `Order.shippingCity()` changes and every caller stays as it is.

People often shorten the law to "use only one dot". That's a rough guide, not the rule: `names.stream().filter(...).map(...)` has many dots, but each call hands back an object made for the next call, not a piece of someone else's insides.

## Tell, don't ask

Moving the total into `Order` followed a habit with a name of its own. Instead of pulling data out of an object and deciding for it, you tell the object what you want, and it applies its own rules. That habit is called tell, don't ask. Here is the opposite, with the `Account` from [lesson 01](/learn/oop-java/01-why-objects); watch where the overdraft check sits:

```java title="Bad: Ask for the balance, decide outside, push the result back"
class Account {
    private long balance;

    long getBalance() { return balance; }

    void setBalance(long balance) { this.balance = balance; }
}

class Atm {
    void withdraw(Account account, long amount) {
        if (account.getBalance() >= amount) {
            account.setBalance(account.getBalance() - amount);
        }
    }
}
```

The overdraft rule lives in `Atm`, not in `Account`. A mobile-banking class written next year has to repeat the check, and if it forgets, it can set any balance it likes. `Atm` also depends on two methods and on what a balance means. The fix moves the check into `Account`:

```java title="Good: Tell the account what you want, and let it check"
class Account {
    private long balance;

    void withdraw(long amount) {
        if (amount > balance) {
            throw new IllegalStateException("insufficient funds");
        }
        balance -= amount;
    }
}

class Atm {
    void withdraw(Account account, long amount) {
        account.withdraw(amount);
    }
}
```

Now the rule sits beside the data it guards, which is cohesion, and `Atm` depends on a single method, which is loose coupling. Getters aren't banned: a receipt needs to show a total. The smell is a caller that reads values only to make a decision the object could make itself.

## DRY, KISS and YAGNI

You'll hear three rules of thumb in code reviews, and each one is coupling and cohesion seen from a different side:

| Rule | What it says | One Java example |
| --- | --- | --- |
| DRY: Don't Repeat Yourself | every piece of knowledge has exactly one home | the total loop in five classes becomes one `Order.total()` |
| KISS: Keep It Simple | choose the simplest design that does the job | `if (sum >= 1_000)` inside `total()`, not a `DiscountStrategyFactory` for one fixed rule |
| YAGNI: You Aren't Gonna Need It | don't build for a need you only imagine | no `Currency` parameter on `total()` until a second currency is real |

DRY is about knowledge, not text. Two lines that look the same but follow different rules should stay apart, or a change to one drags the other along; the third card below shows how. KISS and YAGNI guard the other side: every class or interface you add "just in case" is one more connection to understand and keep working.

> [!TIP]
> YAGNI doesn't mean never planning for change. Put an abstraction where change has already happened, or is clearly on its way, and keep the rest simple until it does.

## Every principle ahead is one of these two

Each of the next five lessons is one specific way to improve coupling or cohesion:

| Principle | Improves | How |
| --- | --- | --- |
| [Single Responsibility](/learn/oop-java/39-single-responsibility) | cohesion | a class has one reason to change |
| [Open/Closed](/learn/oop-java/40-open-closed) | coupling | new types arrive without edits to working code |
| [Liskov Substitution](/learn/oop-java/41-liskov-substitution) | coupling | callers rely on the parent's promise, never on which subclass they got |
| [Interface Segregation](/learn/oop-java/42-interface-segregation) | coupling | each client depends only on the methods it calls |
| [Dependency Inversion](/learn/oop-java/43-dependency-inversion) | coupling | high-level code depends on an interface, not on a detail |

## Common mistakes

Three ways these ideas go wrong in real code. Try each one before you reveal the answer.

```predict-output
{
  "title": "The discount reached one copy",
  "question": "The new discount was added to Checkout only. What does this print?",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        long subtotal = 700 + 150 + 150;",
    "        System.out.println(\"Charged \" + Checkout.amount(subtotal));",
    "        System.out.println(\"Receipt \" + Receipt.amount(subtotal));",
    "    }",
    "}",
    "",
    "class Checkout {",
    "    static long amount(long subtotal) {",
    "        return subtotal >= 1_000 ? subtotal - subtotal / 10 : subtotal;",
    "    }",
    "}",
    "",
    "class Receipt {",
    "    static long amount(long subtotal) {",
    "        return subtotal;",
    "    }",
    "}"
  ],
  "options": ["Charged 900, Receipt 900", "Charged 900, Receipt 1000", "Charged 1000, Receipt 1000"],
  "answer": 1,
  "output": ["Charged 900", "Receipt 1000"],
  "why": "The pricing rule had two homes and the change reached one. Nothing fails to compile; the customer just sees two different totals. One total() inside Order makes this impossible."
}
```

```predict-output
{
  "title": "Private field, public getter",
  "code": [
    "import java.util.*;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Order order = new Order();",
    "        order.add(500);",
    "        order.add(700);",
    "        order.getPrices().clear();",
    "        System.out.println(order.total());",
    "    }",
    "}",
    "",
    "class Order {",
    "    private final List<Long> prices = new ArrayList<>();",
    "    void add(long price) { prices.add(price); }",
    "    List<Long> getPrices() { return prices; }",
    "    long total() { return prices.stream().mapToLong(p -> p).sum(); }",
    "}"
  ],
  "options": ["1200", "0", "Compile error: prices is private"],
  "answer": 1,
  "output": ["0"],
  "why": "private blocks order.prices, but getPrices() hands out the real list, so any caller can empty it. A getter that returns the internal list leaks as much as a public field."
}
```

```predict-output
{
  "title": "Two rules that happened to match",
  "question": "Two rules shared LIMIT because both were 3. Security raised it to 5. What prints?",
  "code": [
    "public class Main {",
    "    static final int LIMIT = 5;",
    "",
    "    static boolean canRetryLogin(int failures) {",
    "        return failures < LIMIT;",
    "    }",
    "",
    "    static boolean canAddItem(int itemsInCart) {",
    "        return itemsInCart < LIMIT;",
    "    }",
    "",
    "    public static void main(String[] args) {",
    "        System.out.println(canRetryLogin(4) + \" \" + canAddItem(4));",
    "    }",
    "}"
  ],
  "options": ["true false", "true true", "false false"],
  "answer": 1,
  "output": ["true true"],
  "why": "The two rules looked alike, so someone merged them. They change for different reasons, so the security change quietly raised the cart limit too. DRY means one home per piece of knowledge, not per repeated number."
}
```

## In the interview

### "What are coupling and cohesion?"

Coupling is how much one class depends on another class's details. Cohesion is how well the code inside one class belongs together. You want low coupling and high cohesion, because then each change lands in one place. For example, if five classes each loop over an order's lines to work out its total, adding a discount edits all five, and missing one makes the receipt disagree with the charge. Moving the rule into `Order.total()` gives it one home: the discount is one edit, and the callers depend on one method instead of `Order`'s fields.

**Next they ask:** "How would you measure them?" Pick a change that's likely, such as a new discount or a new payment type, and count the classes it touches. Inside one class, fields that only some of the methods use are a hint of low cohesion: often two classes are sharing one file.

### "What is the Law of Demeter?"

It says a method should call methods only on its own object, its parameters, objects it creates and its own fields, not on objects those calls return. `order.getCustomer().getAddress().getCity()` breaks it: the caller depends on how three classes are built, so moving the address breaks every such chain. The fix is `order.shippingCity()`, where each class asks only its direct neighbour. It's often summed up as "use only one dot", though chained calls on a stream are fine, because each call returns an object meant for the next one.

**Next they ask:** "Doesn't that just add wrapper methods everywhere?" It can. If `Order` grows a wrapper method for every field of `Customer`, the caller usually wants `Order` to do the whole job, which is tell, don't ask: `order.printLabel(printer)` instead of fetching the city and printing it yourself.

> [!INTERVIEW]
> When you review code in an interview, look for the same loop in several classes and for chains of getters, then name the change each one makes expensive. "Adding a discount edits five files" lands better than "this has high coupling".

## Key takeaways

- Coupling is how much a class depends on other classes' details, and cohesion is how well the code inside a class belongs together.
- Aim for low coupling and high cohesion, and test a design by counting the classes a likely change touches.
- Put each rule beside the data it reads, so callers depend on one method such as `order.total()`, not on another class's fields.
- The Law of Demeter: call methods on your own object, your parameters, your fields and objects you create, not on the objects they hand back.
- Tell, don't ask: give an object a command and let it apply its own rules, instead of reading its data to decide for it.
- DRY means one home per piece of knowledge, not per repeated line, and KISS and YAGNI keep you from adding connections you don't need.

## Test your knowledge

```lesson-check
{
  "id": "oop-38-low-cohesion",
  "label": "Quick check",
  "question": "A class called Helpers formats dates, sends email and resizes images. What is its main problem?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "High coupling, because it has many methods", "feedback": "No. Coupling is about how classes depend on each other, not how many methods one has." },
    { "id": "b", "text": "It breaks the Law of Demeter", "feedback": "No. Demeter is about calling methods on objects that other calls hand back, and nothing here does that." },
    { "id": "c", "text": "Low cohesion: three unrelated jobs share one class", "feedback": "Correct. A change to any of the three jobs reopens the same file, and the class has no single purpose." }
  ]
}
```

```lesson-check
{
  "id": "oop-38-demeter",
  "label": "Quick check",
  "question": "Inside a method of Checkout, which call breaks the Law of Demeter?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "order.getCustomer().getAddress().getCity(), where order is a parameter", "feedback": "Correct. getAddress() and getCity() run on objects that other calls handed back, so Checkout now depends on Customer and Address too." },
    { "id": "b", "text": "payment.charge(amount), where payment is a parameter", "feedback": "No. A parameter is a friend, so calling its method is exactly what the law allows." },
    { "id": "c", "text": "this.receipt.print(order), where receipt is a field", "feedback": "No. Your own fields are friends too. It has two dots, but it only takes one step to a neighbour." }
  ]
}
```

```lesson-check
{
  "id": "oop-38-change-test",
  "label": "Quick check",
  "question": "Adding a discount edits five classes in one design and one class in another. What does the second design have?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Fewer classes in total", "feedback": "No. Both diagrams in this lesson show the same seven classes. What differs is where the rule lives." },
    { "id": "b", "text": "The pricing rule in one class, with callers that depend only on its total() method", "feedback": "Correct. The rule has one home and the callers don't know how it works, so only that class changes." },
    { "id": "c", "text": "No dependencies between its classes", "feedback": "No. The callers still depend on Order. The connection is just one narrow method call." }
  ]
}
```
