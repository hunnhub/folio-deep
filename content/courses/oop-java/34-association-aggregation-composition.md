---
title: "Association, aggregation, composition, dependency"
description: "Has-a comes in four strengths: uses, knows, shares and owns. What each looks like in UML and in Java, and why aggregation and composition differ only in who creates the part and who else holds it."
section: "Relationships and Types"
order: 34
---

Here are two fields from the same class:

```java
class Order {
    private final Customer customer;
    private final List<OrderLine> lines;
}
```

Both say that an order has something. Yet a class diagram draws them with different arrows, and they behave differently over time: when an order is thrown away, its lines go with it, while the customer carries on and places the next order. Nothing in these two lines tells you which is which.

The answer is in code you can't see here: who created the object at the end of each field, and who else holds an arrow to it. Interviewers love "aggregation versus composition", because people who memorized the definitions often can't point to the difference in code.

> [!IDEA]
> "Has-a" comes in four strengths, set by ownership and lifetime: a class uses another (dependency), knows it (association), shares it as a part (aggregation) or owns it (composition).

## Has-a comes in four strengths

Inheritance is the is-a relationship. Almost every other way one class can involve another is some kind of has-a, and what matters is how tight the hold is. Three questions, asked in order, settle it:

1. **Does A keep a B, or only use one during a method?** If B shows up only as a parameter, a local variable or a return type, A uses it and lets go. That's a dependency.
2. **If A keeps a B in a field, is the B a part of A?** If it's a separate thing that A only refers to, that's an association.
3. **If B is a part, does A own it?** Owning means A creates the part and nothing else holds it. If the part is shared and lives on its own, that's aggregation. If A owns it, that's composition.

Each step down the list ties B's life more tightly to A's:

| Strength | Name | In Java | How long B lives |
| --- | --- | --- | --- |
| uses | dependency | a parameter, local variable or return type | unrelated: A keeps nothing |
| knows | association | a field set from outside | its own life: it can exist before and after A |
| shares | aggregation | a field set from outside, holding a part | its own life, and other wholes may hold it too |
| owns | composition | a field A fills itself and never hands out | no longer than A |

Here is one `Order` with all four. Step through the arrows from the loosest hold to the tightest:

```class-diagram
{
  "title": "One Order, four strengths of has-a",
  "types": [
    { "name": "Coupon", "at": [1, 0], "members": ["- code : String", "- percentOff : int", "+ discount(long amount) : long"] },
    { "name": "Customer", "at": [0, 1], "members": ["- name : String", "+ name() : String"] },
    { "name": "Order", "at": [1, 1], "members": ["- customer : Customer", "- coupon : Coupon", "- lines : List<OrderLine>", "+ addLine(String, int, long) : void", "+ total() : long", "+ pay(PaymentGateway g) : void"] },
    { "name": "PaymentGateway", "at": [2, 1], "members": ["+ charge(String, long) : void"] },
    { "name": "OrderLine", "at": [1, 2], "members": ["- item : String", "- quantity : int", "- price : long", "+ total() : long"] }
  ],
  "relations": [
    { "from": "Order", "to": "PaymentGateway", "type": "dependency", "label": "uses" },
    { "from": "Order", "to": "Customer", "type": "association", "label": "customer", "ends": ["*", "1"] },
    { "from": "Order", "to": "Coupon", "type": "aggregation", "ends": ["*", "1"] },
    { "from": "Order", "to": "OrderLine", "type": "composition", "ends": ["1", "*"] }
  ],
  "steps": [
    {
      "show": ["Order", "PaymentGateway"],
      "focus": ["Order->PaymentGateway"],
      "caption": "Uses: PaymentGateway appears only as a parameter of pay(). A dashed arrow, because Order keeps no field."
    },
    {
      "show": ["Order", "PaymentGateway", "Customer"],
      "focus": ["Order->Customer"],
      "caption": "Knows: Order keeps its Customer in a field for life, but didn't create it. A solid line with an open arrowhead."
    },
    {
      "show": ["Order", "PaymentGateway", "Customer", "Coupon"],
      "focus": ["Order->Coupon"],
      "caption": "Shares: the Coupon is part of the order's price, yet many orders hold the same one. A hollow diamond on the whole."
    },
    {
      "show": ["Order", "PaymentGateway", "Customer", "Coupon", "OrderLine"],
      "focus": ["Order->OrderLine"],
      "caption": "Owns: Order creates its lines and never hands them out. A filled diamond on the whole."
    }
  ]
}
```

The numbers at the ends of a line are called multiplicities. `*` beside Order and `1` beside Customer read as "many orders, one customer each". The `1` at Order's end of the filled diamond says each line belongs to exactly one order, which is part of what composition means.

## Dependency: used for one call, then let go

The loosest hold is a type that appears only inside a method. `Order` needs a payment gateway to take the money, but only while `pay` runs:

```java
public void pay(PaymentGateway gateway) {
    gateway.charge(customer.name(), total());
}
```

`Order` has no `PaymentGateway` field. The gateway arrives as a parameter, gets used, and when `pay` returns, the order holds no arrow to it at all. It doesn't know where the gateway came from or what happens to it next.

It still counts as a relationship, because `Order`'s code names `PaymentGateway` and calls its method. If `charge` changes its parameters, `Order` stops compiling. That is what "depends on" means: a change over there can force a change here.

## Association and aggregation: a field set from outside

A field is a tighter hold, because the object keeps it for its whole life. `Order` keeps two objects it is handed in its constructor:

```java
private final Customer customer;
private final Coupon coupon;

public Order(Customer customer, Coupon coupon) {
    this.customer = customer;
    this.coupon = coupon;
}
```

`Order` created neither of them. The customer had an account before this order and will place more orders after it, and the coupon `FESTIVE10` is printed on a thousand flyers. The order holds an arrow to each, but holding an arrow doesn't make it the owner.

Java can't tell these two fields apart. The difference is in what they mean. A customer isn't part of an order, it's someone the order refers to, so that field is an association. The arrowhead shows the direction of the reference: an order can reach its customer, but `Customer` has no field leading back to its orders. UML calls this navigability.

A coupon is different: it is part of what makes up the order's price. But one coupon is shared by many orders and lives on without any of them. A part that is shared like this is an aggregation, which UML calls shared aggregation. A playlist and its songs are the textbook example: delete the playlist, and the songs are still in your library.

> [!NOTE]
> Since the Java is identical, many designers skip the hollow diamond and draw a plain association, as Martin Fowler's *UML Distilled* recommends. Know the textbook difference for the interview, and call it a modelling choice.

## Composition: a part made inside and never shared

The tightest hold is ownership. `Order` builds its own lines:

```java
private final List<OrderLine> lines = new ArrayList<>();

public void addLine(String item, int quantity, long price) {
    lines.add(new OrderLine(item, quantity, price));
}
```

The caller never makes an `OrderLine`. It passes the item, quantity and price, the order creates the line itself, and no method hands the list or a line back out. So every arrow to these lines starts inside this one order. That gives composition its two properties: each part belongs to exactly one whole, and the parts don't outlive it.

Why go to that trouble? Because then the whole is fully in charge of its parts. Nothing outside `Order` can slip in a line or change one behind its back, so `total()` is always right. Ownership also tells you what to copy: a deep copy of an order duplicates its lines but shares its customer ([lesson 27](/learn/oop-java/27-shallow-and-deep-copy)).

Here is the whole design as one program, with money in paise. Click through the files: `Order.java` holds all four relationships, and `Shop` places two orders for the same customer with the same coupon.

```java title="Customer.java"
public class Customer {
    private final String name;

    public Customer(String name) {
        this.name = name;
    }

    public String name() {
        return name;
    }
}
```

```java title="Coupon.java"
public class Coupon {
    private final String code;
    private final int percentOff;

    public Coupon(String code, int percentOff) {
        this.code = code;
        this.percentOff = percentOff;
    }

    public long discount(long amount) {
        return amount * percentOff / 100;
    }
}
```

```java title="OrderLine.java"
public class OrderLine {
    private final String item;
    private final int quantity;
    private final long price;

    public OrderLine(String item, int quantity, long price) {
        this.item = item;
        this.quantity = quantity;
        this.price = price;
    }

    public long total() {
        return quantity * price;
    }
}
```

```java title="PaymentGateway.java"
public class PaymentGateway {
    public void charge(String customer, long amount) {
        System.out.println("Charged " + customer + " " + amount + " paise");
    }
}
```

```java title="Order.java"
import java.util.ArrayList;
import java.util.List;

public class Order {
    private final Customer customer;
    private final Coupon coupon;
    private final List<OrderLine> lines = new ArrayList<>();

    public Order(Customer customer, Coupon coupon) {
        this.customer = customer;
        this.coupon = coupon;
    }

    public void addLine(String item, int quantity, long price) {
        lines.add(new OrderLine(item, quantity, price));
    }

    public long total() {
        long sum = 0;
        for (OrderLine line : lines) {
            sum += line.total();
        }
        return sum - coupon.discount(sum);
    }

    public void pay(PaymentGateway gateway) {
        gateway.charge(customer.name(), total());
    }
}
```

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        Customer asha = new Customer("Asha");
        Coupon festive = new Coupon("FESTIVE10", 10);
        PaymentGateway gateway = new PaymentGateway();

        Order first = new Order(asha, festive);
        first.addLine("Pen", 2, 1_000);
        first.addLine("Ink", 1, 4_500);
        first.pay(gateway);

        Order second = new Order(asha, festive);
        second.addLine("Notebook", 1, 3_000);
        second.pay(gateway);
    }
}
```

```text title="Output"
Charged Asha 5850 paise
Charged Asha 2700 paise
```

Both orders share `asha` and `festive`, each built its own lines and took its 10% off (6,500 became 5,850), and neither kept the gateway it was handed.

## Drop the order, and its lines go with it

Ownership shows up as lifetime. Step through the first order again, then let go of it, and watch which objects turn grey once the last arrow to the `Order` is gone:

```heap-view
{
  "title": "The whole goes, and takes only what it owned",
  "code": [
    "Customer asha = new Customer(\"Asha\");",
    "Coupon festive = new Coupon(\"FESTIVE10\", 10);",
    "Order order = new Order(asha, festive);",
    "order.addLine(\"Pen\", 2, 1_000);",
    "order.addLine(\"Ink\", 1, 4_500);",
    "order = null;",
    "System.out.println(asha.name());"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "The Customer exists before any order. The local variable asha holds the only arrow to it.",
      "stack": [{ "frame": "main", "vars": { "asha": "@asha" } }],
      "heap": [{ "id": "asha", "class": "Customer", "fields": { "name": "\"Asha\"" } }]
    },
    {
      "line": 2,
      "caption": "The coupon exists on its own too. Any number of orders could be handed this same object.",
      "stack": [{ "frame": "main", "vars": { "asha": "@asha", "festive": "@coupon" } }],
      "heap": [
        { "id": "asha", "class": "Customer", "fields": { "name": "\"Asha\"" } },
        { "id": "coupon", "class": "Coupon", "fields": { "code": "\"FESTIVE10\"", "percentOff": 10 } }
      ]
    },
    {
      "line": 3,
      "caption": "The Order points at the two objects it was handed, and at a list it created itself.",
      "stack": [{ "frame": "main", "vars": { "asha": "@asha", "festive": "@coupon", "order": "@order" } }],
      "heap": [
        { "id": "asha", "class": "Customer", "fields": { "name": "\"Asha\"" } },
        { "id": "coupon", "class": "Coupon", "fields": { "code": "\"FESTIVE10\"", "percentOff": 10 } },
        { "id": "order", "class": "Order", "fields": { "customer": "@asha", "coupon": "@coupon", "lines": "@list" } },
        { "id": "list", "class": "ArrayList", "items": [] }
      ]
    },
    {
      "line": 4,
      "caption": "addLine builds the line inside Order. The only arrow to it comes from the order's own list.",
      "stack": [{ "frame": "main", "vars": { "asha": "@asha", "festive": "@coupon", "order": "@order" } }],
      "heap": [
        { "id": "asha", "class": "Customer", "fields": { "name": "\"Asha\"" } },
        { "id": "coupon", "class": "Coupon", "fields": { "code": "\"FESTIVE10\"", "percentOff": 10 } },
        { "id": "order", "class": "Order", "fields": { "customer": "@asha", "coupon": "@coupon", "lines": "@list" } },
        { "id": "list", "class": "ArrayList", "items": ["@pen"] },
        { "id": "pen", "class": "OrderLine", "fields": { "item": "\"Pen\"", "quantity": 2, "price": 1000 } }
      ]
    },
    {
      "line": 5,
      "caption": "A second line, built the same way. Every path to either line runs through the Order.",
      "stack": [{ "frame": "main", "vars": { "asha": "@asha", "festive": "@coupon", "order": "@order" } }],
      "heap": [
        { "id": "asha", "class": "Customer", "fields": { "name": "\"Asha\"" } },
        { "id": "coupon", "class": "Coupon", "fields": { "code": "\"FESTIVE10\"", "percentOff": 10 } },
        { "id": "order", "class": "Order", "fields": { "customer": "@asha", "coupon": "@coupon", "lines": "@list" } },
        { "id": "list", "class": "ArrayList", "items": ["@pen", "@ink"] },
        { "id": "pen", "class": "OrderLine", "fields": { "item": "\"Pen\"", "quantity": 2, "price": 1000 } },
        { "id": "ink", "class": "OrderLine", "fields": { "item": "\"Ink\"", "quantity": 1, "price": 4500 } }
      ]
    },
    {
      "line": 6,
      "caption": "Clearing order cuts the last arrow to the Order. Its list and both lines become unreachable with it.",
      "stack": [{ "frame": "main", "vars": { "asha": "@asha", "festive": "@coupon", "order": null } }],
      "heap": [
        { "id": "asha", "class": "Customer", "fields": { "name": "\"Asha\"" } },
        { "id": "coupon", "class": "Coupon", "fields": { "code": "\"FESTIVE10\"", "percentOff": 10 } },
        { "id": "order", "class": "Order", "fields": { "customer": "@asha", "coupon": "@coupon", "lines": "@list" } },
        { "id": "list", "class": "ArrayList", "items": ["@pen", "@ink"] },
        { "id": "pen", "class": "OrderLine", "fields": { "item": "\"Pen\"", "quantity": 2, "price": 1000 } },
        { "id": "ink", "class": "OrderLine", "fields": { "item": "\"Ink\"", "quantity": 1, "price": 4500 } }
      ]
    },
    {
      "line": 7,
      "caption": "The Customer and the Coupon are still reachable from main, ready for the next order.",
      "stack": [{ "frame": "main", "vars": { "asha": "@asha", "festive": "@coupon", "order": null } }],
      "heap": [
        { "id": "asha", "class": "Customer", "fields": { "name": "\"Asha\"" } },
        { "id": "coupon", "class": "Coupon", "fields": { "code": "\"FESTIVE10\"", "percentOff": 10 } },
        { "id": "order", "class": "Order", "fields": { "customer": "@asha", "coupon": "@coupon", "lines": "@list" } },
        { "id": "list", "class": "ArrayList", "items": ["@pen", "@ink"] },
        { "id": "pen", "class": "OrderLine", "fields": { "item": "\"Pen\"", "quantity": 2, "price": 1000 } },
        { "id": "ink", "class": "OrderLine", "fields": { "item": "\"Ink\"", "quantity": 1, "price": 4500 } }
      ],
      "out": ["Asha"]
    }
  ]
}
```

Nothing deleted the lines. Java has no `delete`: the garbage collector may reclaim any object that no chain of references reaches ([lesson 09](/learn/oop-java/09-object-lifetime-and-gc)). So "the parts die with the whole" is not a rule Java enforces. It is what happens when every path to the parts runs through the whole, as it did here.

## Same field, different relationship

That is the trap: a field declaration can't tell you whether every path to the part runs through the whole. Here are two Orders with the same field:

```code-compare
{
  "title": "One field, two relationships",
  "panes": [
    {
      "label": "Takes the caller's list",
      "tone": "bad",
      "code": [
        "import java.util.*;",
        "",
        "class Order {",
        "    private final List<OrderLine> lines;",
        "",
        "    Order(List<OrderLine> lines) {",
        "        this.lines = lines;",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 4, "text": "The same type and modifiers as on the right." },
        { "line": 7, "text": "Stores the caller's list. The caller still holds an arrow to it, and to every line in it." }
      ]
    },
    {
      "label": "Builds its own lines",
      "tone": "good",
      "code": [
        "import java.util.*;",
        "",
        "class Order {",
        "    private final List<OrderLine> lines =",
        "        new ArrayList<>();",
        "",
        "    void addLine(String item, int n, long price) {",
        "        lines.add(new OrderLine(item, n, price));",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 4, "text": "Order makes the list itself, so nobody else has it." },
        { "line": 8, "text": "Callers pass data. Only the Order ever holds an arrow to a line." }
      ]
    }
  ],
  "verdict": "Same field. On the left the lines are shared with whoever built the list; on the right only the Order holds them."
}
```

So when you have to choose between the two diamonds, look past the field and ask two questions:

1. **Who creates the part?** If the whole builds it, the whole can own it. If it arrives from outside, the sender may still hold it, so the whole has to copy it to own it.
2. **Who else holds an arrow to it?** A getter that returns the list or one of its lines gives the part a second holder, and then the part can outlive the whole.

The left `Order` fails the first question: its caller can add a line, and the order's total changes without `Order` running any code of its own. That's the encapsulation leak from [lesson 11](/learn/oop-java/11-encapsulation-and-invariants), and the first card below shows it.

> [!TIP]
> When parts must arrive from outside, copy them on the way in, and give callers copies or read-only views on the way out. Parts that can't change, like the `OrderLine` above with its final fields, are harmless to share.

> [!NOTE]
> "Composition over inheritance" ([lesson 35](/learn/oop-java/35-composition-over-inheritance)) uses the word more loosely: there it means any object you hold in a field and pass work to, shared or owned.

## Common mistakes

```predict-output
{
  "title": "The caller kept the list",
  "code": [
    "import java.util.*;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        List<OrderLine> mine = new ArrayList<>();",
    "        mine.add(new OrderLine(\"Pen\", 2, 1_000));",
    "        Order order = new Order(mine);",
    "        mine.add(new OrderLine(\"Ink\", 1, 4_500));",
    "        System.out.println(order.total());",
    "    }",
    "}",
    "",
    "class Order {",
    "    private final List<OrderLine> lines;",
    "    Order(List<OrderLine> lines) { this.lines = lines; }",
    "    long total() { return lines.stream().mapToLong(OrderLine::total).sum(); }",
    "}"
  ],
  "options": ["2000", "6500", "Compile error: lines is final"],
  "answer": 1,
  "output": ["6500"],
  "why": "The order kept the caller's list, not a copy. final only freezes the order's arrow, so the caller's add lands in the order too. The lines were shared, never owned."
}
```

```predict-output
{
  "title": "The part outlived its whole",
  "code": [
    "import java.util.*;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Order order = new Order();",
    "        order.addLine(\"Pen\", 2, 1_000);",
    "        OrderLine kept = order.lines().get(0);",
    "        order = null;",
    "        System.out.println(kept.total());",
    "    }",
    "}",
    "",
    "class Order {",
    "    private final List<OrderLine> lines = new ArrayList<>();",
    "    void addLine(String item, int quantity, long price) {",
    "        lines.add(new OrderLine(item, quantity, price));",
    "    }",
    "    List<OrderLine> lines() { return lines; }",
    "}"
  ],
  "options": ["2000", "NullPointerException", "0"],
  "answer": 0,
  "output": ["2000"],
  "why": "Java never frees an object because its owner is gone. kept still reaches the line, so it lives on. A getter that hands out a part breaks the promise that parts die with the whole."
}
```

```predict-output
{
  "title": "Copying the list, not the lines",
  "code": [
    "import java.util.*;",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Line pen = new Line(2, 1_000);",
    "        Order order = new Order(List.of(pen));",
    "        pen.quantity = 10;",
    "        System.out.println(order.total());",
    "    }",
    "}",
    "",
    "class Line {",
    "    int quantity; long price;",
    "    Line(int quantity, long price) { this.quantity = quantity; this.price = price; }",
    "    long total() { return quantity * price; }",
    "}",
    "class Order {",
    "    private final List<Line> lines;",
    "    Order(List<Line> lines) { this.lines = new ArrayList<>(lines); }",
    "    long total() { return lines.stream().mapToLong(Line::total).sum(); }",
    "}"
  ],
  "options": ["UnsupportedOperationException", "2000", "10000"],
  "answer": 2,
  "output": ["10000"],
  "why": "new ArrayList<>(lines) copies the arrows, not the lines. The caller still holds pen, so its change reaches the order. To own parts that can change, create them inside or copy each one."
}
```

## In the interview

### "What's the difference between aggregation and composition? Give an example."

Both are has-a relationships where one object holds others as its parts. In composition the whole owns its parts: it creates them, never shares them, and they don't outlive it, like an `Order` and its `OrderLine`s. In aggregation the parts are shared and live on their own, like a `Team` and its `Player`s: disband the team and the players still exist. In Java both are just fields, so the difference is in the code around the field: who creates the part, and whether anything else holds a reference to it.

**Next they ask:** "Java has no delete, so what does 'dies with the whole' mean?" Nothing outside the whole references the part, so when the whole becomes unreachable, its parts do too and the garbage collector can reclaim them together. Hand out a reference, and the part outlives the whole.

### "How do you show these relationships in UML?"

With four arrows. A dependency is a dashed line with an open arrowhead, for a type used only as a parameter, local variable or return type. An association is a solid line with an open arrowhead, for a field, usually with multiplicities such as `*` and `1` at the ends. Aggregation puts a hollow diamond on the whole's end, and composition a filled one. For an order: a dashed arrow to `PaymentGateway`, an arrow to `Customer`, a hollow diamond to `Coupon` and a filled diamond to `OrderLine`.

**Next they ask:** "How is a dependency different from an association?" An association is a field, so the object keeps the other one for its whole life. A dependency appears only inside a method, and the object lets go of it when the method returns.

> [!INTERVIEW]
> When you draw a class diagram in a design round, say why you picked each diamond: "Order creates its lines and never exposes them, so that's composition." The reason earns more credit than the symbol.

## Key takeaways

- Has-a comes in four strengths: a dependency uses B during one call, an association keeps a B it refers to, an aggregation keeps a shared part, and a composition owns its parts.
- A dependency is a parameter, local variable or return type; the other three are fields.
- Association and aggregation are identical in Java; aggregation only adds the meaning "this is a part".
- Composition means the whole creates its parts and never hands them out, so they become unreachable along with it.
- Java enforces none of this: a part outlives its whole as soon as anything else holds an arrow to it.
- In UML, a dependency is a dashed arrow, an association a solid one, and the diamonds sit on the whole: hollow for shared, filled for owned.

## Test your knowledge

```lesson-check
{
  "id": "oop-34-parameter-only",
  "label": "Quick check",
  "question": "Order has a method void pay(PaymentGateway g) and no PaymentGateway field. Which relationship is that?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Association", "feedback": "No. An association is a field, and Order keeps no PaymentGateway once pay returns." },
    { "id": "b", "text": "Aggregation", "feedback": "No. Aggregation is a part held in a field. A parameter is gone when the method ends." },
    { "id": "c", "text": "Dependency", "feedback": "Correct. Order uses a gateway during one call and keeps nothing, which UML draws as a dashed arrow." }
  ]
}
```

```lesson-check
{
  "id": "oop-34-team-players",
  "label": "Quick check",
  "question": "Which of these is aggregation rather than composition?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "A House and its Rooms", "feedback": "No. A room has no life outside its house, so the house owns it: composition." },
    { "id": "b", "text": "A Team and its Players", "feedback": "Correct. Players exist before and after the team and can move to another one, so the parts are shared." },
    { "id": "c", "text": "An Order and its OrderLines", "feedback": "No. The order creates its lines and they go when it goes: composition." }
  ]
}
```

```lesson-check
{
  "id": "oop-34-same-field",
  "label": "Quick check",
  "question": "Two classes both declare private final List<OrderLine> lines. What tells you which one is composition?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Who creates the lines, and whether anything else holds them", "feedback": "Correct. A whole owns its parts only if it makes them, or copies them, and never hands them out." },
    { "id": "b", "text": "The final keyword", "feedback": "No. final freezes the field's arrow. It says nothing about who else points at the same list." },
    { "id": "c", "text": "The private keyword", "feedback": "No. A private field can still hold a list the caller built and keeps changing." }
  ]
}
```
