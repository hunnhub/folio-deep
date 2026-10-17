---
title: "Dependency Inversion and Dependency Injection"
description: "Why business rules should depend on an interface rather than a database class, how passing objects in from outside flips the arrow, and how DIP, DI and IoC differ."
section: "Design Principles"
order: 43
---

You've joined a team that runs an online shop. Its `OrderService` holds a rule that matters: an order with no items is rejected, and every other order is saved. Your first task is a unit test for it: a small automated check of one class on its own, which should run in milliseconds without touching anything real. Yours can't. Every order it places lands in the shop's live database, and nothing in the test can stop that.

The rule is fine, and so is the database code. The trouble is which way the dependency between them points. The Dependency Inversion Principle, the D in SOLID, says which way it should point, and dependency injection is the technique that gets it there. Interviewers ask about both, plus a third name that sounds just like them: inversion of control.

> [!IDEA]
> High-level policy shouldn't depend on low-level details. Both should depend on an abstraction, and the details get handed in from outside.

## A business rule chained to a database

Here is the code. `MySqlOrderRepository` prints its SQL instead of sending it, so the example runs anywhere. Look at the first statement in `OrderService`, then at what the test prints.

```java title="OrderService.java"
public class OrderService {
    private final MySqlOrderRepository repository =
            new MySqlOrderRepository("db.shop.internal");

    public void place(Order order) {
        if (order.items() == 0) {
            throw new IllegalArgumentException("empty order " + order.id());
        }
        repository.save(order);
    }
}
```

```java title="MySqlOrderRepository.java"
public class MySqlOrderRepository {
    private final String host;

    public MySqlOrderRepository(String host) {
        this.host = host;
    }

    public void save(Order order) {
        // Prints the SQL instead of sending it, so the example runs anywhere.
        System.out.printf("INSERT INTO orders VALUES ('%s', %d) on %s%n",
                order.id(), order.totalCents(), host);
    }
}
```

```java title="Order.java"
public record Order(String id, int items, long totalCents) {}
```

```java title="OrderServiceTest.java"
public class OrderServiceTest {
    public static void main(String[] args) {
        OrderService service = new OrderService();

        try {
            service.place(new Order("T1", 0, 0));
            System.out.println("FAIL: an empty order was accepted");
        } catch (IllegalArgumentException e) {
            System.out.println("PASS: " + e.getMessage());
        }

        service.place(new Order("T2", 3, 4_500));
    }
}
```

```text title="Output"
PASS: empty order T1
INSERT INTO orders VALUES ('T2', 4500) on db.shop.internal
```

The first check passed without touching anything. The second placed test order T2, and it went straight into the shop's real database. To check that the save worked, the test would have to query that database as well.

You can't hand `OrderService` something harmless instead, and two things in its first statement are the reason:

1. The field's type is `MySqlOrderRepository`, a concrete class, so nothing else fits in that field.
2. The `new` runs inside `OrderService`, so whoever creates an `OrderService` never gets a say in which repository it uses.

Keep those two apart. Dependency inversion fixes the first, and dependency injection fixes the second.

## Policy, details, and the arrow between them

Some code is policy: the business rules, the reason the program exists. `place` deciding what counts as a valid order is policy. Other code is detail: how an order becomes a row in MySQL, how an email goes out. Policy is called high-level and details low-level, because policy calls down into details to get its work done. The two change for different reasons: policy when the business does, details when the technology does, say a move to Postgres.

One class depends on another when it can't compile without it: it names the other class, calls its methods or creates it with `new`. A change over there can then force a change in your class. Here is the design as a class diagram, with each class in the package it would have in a real project. The dashed arrow means "depends on".

```class-diagram
{
  "title": "Before: the rules depend on a database class",
  "types": [
    { "name": "OrderService", "at": [0, 0], "members": ["- repository : MySqlOrderRepository", "+ place(Order order) : void"] },
    { "name": "MySqlOrderRepository", "at": [0, 1], "members": ["- host : String", "+ save(Order order) : void"] }
  ],
  "relations": [
    { "from": "OrderService", "to": "MySqlOrderRepository", "type": "dependency", "label": "creates and calls" }
  ],
  "packages": [
    { "name": "com.shop.orders", "types": ["OrderService"] },
    { "name": "com.shop.mysql", "types": ["MySqlOrderRepository"] }
  ]
}
```

The arrow runs from the rules down to a detail. So moving to Postgres means opening `OrderService` and its tests, and you can't run the rules without the database, which is exactly the test's problem. The most valuable code in the program is held hostage by the most replaceable code.

## Flip the arrow with an interface

Robert C. Martin stated the Dependency Inversion Principle in 1996, in two parts:

1. High-level modules shouldn't depend on low-level modules. Both should depend on abstractions.
2. Abstractions shouldn't depend on details. Details should depend on abstractions.

A module is a class or a group of classes. An abstraction is an interface (or an abstract class) that says what is needed, not how it gets done. `OrderService` needs only somewhere to save an order, so that becomes an interface, and both sides point at it. Click through the files and find the one place MySQL is still named:

```java title="OrderRepository.java"
public interface OrderRepository {
    void save(Order order);
}
```

```java title="MySqlOrderRepository.java"
public class MySqlOrderRepository implements OrderRepository {
    private final String host;

    public MySqlOrderRepository(String host) {
        this.host = host;
    }

    @Override
    public void save(Order order) {
        // Prints the SQL instead of sending it, so the example runs anywhere.
        System.out.printf("INSERT INTO orders VALUES ('%s', %d) on %s%n",
                order.id(), order.totalCents(), host);
    }
}
```

```java title="OrderService.java"
public class OrderService {
    private final OrderRepository repository;

    public OrderService(OrderRepository repository) {
        this.repository = repository;
    }

    public void place(Order order) {
        if (order.items() == 0) {
            throw new IllegalArgumentException("empty order " + order.id());
        }
        repository.save(order);
    }
}
```

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        OrderRepository repository = new MySqlOrderRepository("db.shop.internal");
        OrderService orders = new OrderService(repository);
        orders.place(new Order("A1", 2, 2_500));
    }
}
```

```java title="Order.java"
public record Order(String id, int items, long totalCents) {}
```

```text title="Output"
INSERT INTO orders VALUES ('A1', 2500) on db.shop.internal
```

`OrderService` now names only `OrderRepository`, and Java runs `MySqlOrderRepository`'s `save` because that is the object it was given ([lesson 18](/learn/oop-java/18-polymorphism)). Only `Shop`, which builds the objects, names MySQL; the section after next is about it. Step through the diagram and watch the MySQL class's arrow.

```class-diagram
{
  "title": "After: the detail's arrow points up at the abstraction",
  "types": [
    { "name": "OrderService", "at": [0, 0], "members": ["- repository : OrderRepository", "+ OrderService(OrderRepository r)", "+ place(Order order) : void"] },
    { "name": "OrderRepository", "kind": "interface", "at": [1, 0], "members": ["+ save(Order order) : void"] },
    { "name": "Shop", "at": [0, 1], "members": ["+ static main(String[] args) : void"] },
    { "name": "MySqlOrderRepository", "at": [1, 1], "members": ["- host : String", "+ save(Order order) : void"] }
  ],
  "relations": [
    { "from": "OrderService", "to": "OrderRepository", "type": "dependency", "label": "calls" },
    { "from": "MySqlOrderRepository", "to": "OrderRepository", "type": "implements" },
    { "from": "Shop", "to": "OrderService", "type": "dependency", "label": "creates" },
    { "from": "Shop", "to": "MySqlOrderRepository", "type": "dependency", "label": "creates" }
  ],
  "packages": [
    { "name": "com.shop.orders", "types": ["OrderService", "OrderRepository"] },
    { "name": "com.shop.mysql", "types": ["MySqlOrderRepository"] }
  ],
  "steps": [
    {
      "show": ["OrderService", "OrderRepository"],
      "caption": "OrderService depends only on OrderRepository, an interface in the same package that says what OrderService needs."
    },
    {
      "show": ["OrderService", "OrderRepository", "MySqlOrderRepository"],
      "focus": ["MySqlOrderRepository->OrderRepository"],
      "caption": "The detail's arrow now points up. The MySQL package depends on the orders package, and nothing points back down."
    },
    {
      "show": ["OrderService", "OrderRepository", "Shop", "MySqlOrderRepository"],
      "focus": ["Shop"],
      "caption": "Only main, in Shop, names the MySQL class. It creates both objects and hands the repository in."
    }
  ]
}
```

Why "inversion"? At run time nothing changed: `place` still calls down into MySQL's `save`. What flipped is the source code. Before, the rules named the database class. Now the database class names the rules' interface, in `implements OrderRepository`, so the compile-time arrow points against the calls.

## The interface belongs to the policy

The second half of the principle is the one people skip. The interface is written for `OrderService`, in its words, and lives in its package; the MySQL class comes to it. Here is one that got this backwards, written by looking at the database instead of at the code that needs it:

```java title="Bad: An abstraction shaped like the detail"
import java.sql.ResultSet;
import java.sql.SQLException;

public interface OrderRepository {
    void save(Order order) throws SQLException;
    ResultSet findById(String id) throws SQLException;
}
```

It is an interface, but it speaks JDBC, Java's database API. `OrderService` must now catch `SQLException`, and every implementation, even one that keeps orders in a list, must return a `ResultSet`. The abstraction depends on the detail, so swapping MySQL out is as hard as before. In the policy's words, the same needs are `void save(Order order)` and `Optional<Order> findById(String id)`.

## Construction moves to main

`OrderService` no longer calls `new` on any repository. It asks for one in its constructor, and whoever builds it decides which. Handing an object the things it needs from outside, instead of letting it create them, is called dependency injection, or DI. Doing it through the constructor is constructor injection.

Someone still has to write `new MySqlOrderRepository(...)`. In `Shop` it happens in `main`, at the edge of the program. The one place where objects are created and plugged together is called the composition root, and it is the only code that knows MySQL exists. Moving to Postgres is now one new class and one changed line in `main`, like the "one edit that is left" in [lesson 40](/learn/oop-java/40-open-closed).

> [!NOTE]
> Writing the `new` calls yourself, as `Shop` does, is called manual DI, and a small program needs nothing more. A DI container such as Spring does `main`'s job: it creates both objects, sees that `OrderService`'s constructor needs an `OrderRepository`, finds the class that implements it and passes it in. The constructor and the design stay the same; Spring only automates the wiring.

## A fake repository makes the test honest

Now the test from the start can be written properly. It hands `OrderService` a fake: a small, working implementation of the interface, meant only for tests, that keeps orders in a list. Watch how the test builds the service and what it checks afterwards. The last three files are unchanged.

```java title="OrderServiceTest.java"
import java.util.List;

public class OrderServiceTest {
    public static void main(String[] args) {
        FakeOrderRepository fake = new FakeOrderRepository();
        OrderService service = new OrderService(fake);

        Order t2 = new Order("T2", 3, 4_500);
        service.place(t2);
        check(fake.saved.equals(List.of(t2)), "a valid order is saved");

        try {
            service.place(new Order("T1", 0, 0));
        } catch (IllegalArgumentException e) {
            // expected: the rule rejects it
        }
        check(fake.saved.equals(List.of(t2)), "an empty order is not saved");
    }

    static void check(boolean ok, String name) {
        System.out.println((ok ? "PASS: " : "FAIL: ") + name);
    }
}
```

```java title="FakeOrderRepository.java"
import java.util.ArrayList;
import java.util.List;

public class FakeOrderRepository implements OrderRepository {
    final List<Order> saved = new ArrayList<>();

    @Override
    public void save(Order order) {
        saved.add(order);
    }
}
```

```java title="OrderService.java"
public class OrderService {
    private final OrderRepository repository;

    public OrderService(OrderRepository repository) {
        this.repository = repository;
    }

    public void place(Order order) {
        if (order.items() == 0) {
            throw new IllegalArgumentException("empty order " + order.id());
        }
        repository.save(order);
    }
}
```

```java title="OrderRepository.java"
public interface OrderRepository {
    void save(Order order);
}
```

```java title="Order.java"
public record Order(String id, int items, long totalCents) {}
```

```text title="Output"
PASS: a valid order is saved
PASS: an empty order is not saved
```

No database, no network, and it runs in milliseconds. The test looks inside the fake and checks exactly what was saved. `OrderService` didn't change a line to allow this, because it never knew which repository it had. A real project would use JUnit; a plain `main` keeps the example runnable with one command.

## Why constructor injection wins

The constructor isn't the only way in. A setter can hand the dependency over after construction, and Spring can also write straight into a private field, called field injection:

```java
@Autowired
private OrderRepository repository;   // Spring sets this after construction
```

It is shorter, which is why so much code uses it. Compare what each style guarantees:

| | Constructor | Setter | Field |
| --- | --- | --- | --- |
| Can the object exist without its repository? | only if a caller passes `null` on purpose | yes, until someone calls the setter | yes, whenever Spring didn't create it |
| Can the field be `final`? | yes | no | no |
| What a test needs | `new OrderService(fake)` | to remember the setter | Spring, or reflection |
| Where the dependencies are listed | the constructor's parameters | across several setters | hidden in private fields |

The first row is the one that bites: an object built without its dependency holds `null` and fails on first use, far from the line that forgot to set it (the first card below). The last row matters for design. Eight constructor parameters look as overloaded as the class is, which pushes you to split it ([lesson 39](/learn/oop-java/39-single-responsibility)), while eight annotated fields hide the same problem. Setters still suit optional dependencies with a sensible default.

## DIP, DI and IoC answer different questions

The three names share words, and interviewers ask for the difference precisely because people blur them. Each answers its own question:

| | What it is | The question it answers | Here |
| --- | --- | --- | --- |
| Dependency Inversion (DIP) | a design principle | which way should source dependencies point? | both classes depend on `OrderRepository` |
| Dependency Injection (DI) | a technique | who creates an object's dependencies? | `main` creates the repository and passes it in |
| Inversion of Control (IoC) | a general idea | who is in charge of the flow? | Spring, not your `main`, creating and wiring objects |

Inversion of control is the oldest and widest of the three: instead of your code calling a library, a framework calls your code. JUnit calling your test methods is IoC, and so is a button calling your click listener. Martin Fowler coined "dependency injection" in 2004 as a precise name for the kind of IoC that hands objects their dependencies.

DIP and DI usually travel together, but they are separate. A constructor that takes a `MySqlOrderRepository` is injection without inversion: the object comes from outside, yet only the MySQL class fits. The third card below shows what that costs.

## Common mistakes

```predict-output
{
  "title": "Setter injection, and nobody called the setter",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        SetterOrderService service = new SetterOrderService();",
    "        service.place(new Order(\"A1\", 2, 2_500));",
    "    }",
    "}",
    "",
    "class SetterOrderService {",
    "    private OrderRepository repository;",
    "",
    "    void setRepository(OrderRepository repository) {",
    "        this.repository = repository;",
    "    }",
    "",
    "    void place(Order order) {",
    "        repository.save(order);",
    "    }",
    "}"
  ],
  "options": ["Nothing: no repository, so nothing is saved", "NullPointerException", "Compile error: repository might not be set"],
  "answer": 1,
  "error": "NullPointerException: Cannot invoke \"OrderRepository.save(Order)\" because \"this.repository\" is null",
  "why": "A field nobody assigned is null, and the compiler doesn't check fields. The object was half-built from the start, and it fails only when place runs."
}
```

```predict-output
{
  "title": "An interface, but new is still inside",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        OrderService service = new OrderService();",
    "        service.place(new Order(\"T2\", 3, 4_500));",
    "    }",
    "}",
    "",
    "class OrderService {",
    "    private final OrderRepository repository =",
    "            new MySqlOrderRepository(\"db.shop.internal\");",
    "",
    "    void place(Order order) {",
    "        repository.save(order);",
    "    }",
    "}"
  ],
  "options": ["Nothing: the interface keeps the test out of MySQL", "INSERT INTO orders VALUES ('T2', 4500) on db.shop.internal", "Compile error"],
  "answer": 1,
  "output": ["INSERT INTO orders VALUES ('T2', 4500) on db.shop.internal"],
  "why": "The field's type is abstract, but OrderService still creates the MySQL class itself, so it still depends on it. The interface only helps once the object comes from outside."
}
```

```predict-output
{
  "title": "Injection without inversion",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        OrderService service = new OrderService(new FakeOrderRepository());",
    "        service.place(new Order(\"T2\", 3, 4_500));",
    "    }",
    "}",
    "",
    "class OrderService {",
    "    private final MySqlOrderRepository repository;",
    "",
    "    OrderService(MySqlOrderRepository repository) {",
    "        this.repository = repository;",
    "    }",
    "",
    "    void place(Order order) {",
    "        repository.save(order);",
    "    }",
    "}"
  ],
  "options": ["Nothing is printed: the fake saves it", "INSERT INTO orders VALUES ('T2', 4500) on db.shop.internal", "Compile error"],
  "answer": 2,
  "error": "error: incompatible types: FakeOrderRepository cannot be converted to MySqlOrderRepository",
  "why": "The repository is injected, but the constructor asks for the concrete class, so only a MySQL repository fits. Ask for OrderRepository and the fake fits too."
}
```

## In the interview

### "What's the difference between DIP, DI and IoC?"

DIP is a design principle: high-level policy and low-level details should both depend on an abstraction, so `OrderService` depends on an `OrderRepository` interface and `MySqlOrderRepository` implements it. DI is a technique: an object receives its dependencies from outside, usually through its constructor, instead of creating them. IoC is the broader idea that a framework, not your code, controls the flow; a DI container like Spring creating and wiring objects is one form of it. DI is the usual way to apply DIP, but they are separate: injecting a concrete class is DI without DIP.

**Next they ask:** "Why is it called inversion?" Calls still flow from the policy down to the database class, but the source dependency now points up: the database class implements an interface that the policy owns.

### "Why constructor injection over field injection?"

With constructor injection an object can't be created without its dependencies, so it is never half-built, and the fields can be `final`. The dependencies are listed in one signature, so a class that needs eight of them looks as heavy as it is. Tests need no framework: `new OrderService(fakeRepository)`. Field injection hides dependencies in private fields that Spring fills by reflection after construction, so outside Spring the object starts with nulls, and a test has to use reflection or start Spring to set them.

**Next they ask:** "When is setter injection fine?" For an optional dependency that has a sensible default and may be swapped later. Anything the object can't work without belongs in the constructor.

## Key takeaways

- High-level policy and low-level details should both depend on an abstraction, so a change in a detail never forces an edit in the rules.
- The policy owns the interface and writes it in its own words; an interface that exposes `SQLException` or `ResultSet` still depends on the detail.
- Dependency injection means an object receives its dependencies instead of creating them, and constructor injection makes them required, `final` and visible.
- Only the composition root, usually `main`, names the concrete classes. Spring automates that wiring but not the design.
- DIP is a principle, DI a technique and IoC the general idea. Injecting a concrete class is DI without DIP.

## Test your knowledge

```lesson-check
{
  "id": "oop-43-arrow",
  "label": "Quick check",
  "question": "After applying DIP, which way do the source dependencies between OrderService, OrderRepository and MySqlOrderRepository point?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "OrderService depends on MySqlOrderRepository, which implements OrderRepository", "feedback": "No. If OrderService still names the MySQL class, the detail can still force edits in the rules." },
    { "id": "b", "text": "OrderRepository depends on MySqlOrderRepository, so the interface knows its implementation", "feedback": "No. An abstraction must not depend on a detail; that is the second half of the principle." },
    { "id": "c", "text": "OrderService and MySqlOrderRepository both depend on OrderRepository", "feedback": "Correct. Both point at the abstraction, and the detail's arrow now points up at it." }
  ]
}
```

```lesson-check
{
  "id": "oop-43-di-without-dip",
  "label": "Quick check",
  "question": "OrderService has the constructor OrderService(MySqlOrderRepository repository). What is this?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Both DI and DIP", "feedback": "No. The dependency is passed in, but its type is a concrete detail, so the rules still depend on MySQL." },
    { "id": "b", "text": "DI without DIP", "feedback": "Correct. The object comes from outside, but only a MySQL repository fits. Taking OrderRepository would add the inversion." },
    { "id": "c", "text": "DIP without DI", "feedback": "No. It is injection, since the caller passes the repository in. What it lacks is the abstraction." }
  ]
}
```

```lesson-check
{
  "id": "oop-43-composition-root",
  "label": "Quick check",
  "question": "In a design that follows DIP, where should new MySqlOrderRepository(...) be written?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "In main, or wherever the app's objects are created and wired", "feedback": "Correct. The composition root is the one place that names concrete classes." },
    { "id": "b", "text": "In OrderService's constructor", "feedback": "No. Then OrderService creates the detail itself and depends on it again, and a test can't swap it." },
    { "id": "c", "text": "In a static method on the OrderRepository interface", "feedback": "No. Then the abstraction depends on the detail, which breaks the second half of the principle." }
  ]
}
```
