---
title: "Immutability: objects that never change"
description: "Why objects that can't change are safe to share, cache, use as map keys and pass between threads, why final is not enough, and the five rules that make a class truly immutable."
section: "Encapsulation"
order: 12
---

Here is a class written to be unchangeable. `Order` is a `final` class, its only field is `private final`, and it has no setters. Then the code that created an order does this:

```java
List<String> items = new ArrayList<>();
items.add("pen");
Order order = new Order(items);
items.add("laptop");
System.out.println(order.items());   // prints [pen, laptop]
```

Nobody called a method on `order`, yet it now holds a laptop the customer never ordered. `final` didn't stop it, and neither did `private`. An object that truly can't change can be handed to anyone without worry. Getting there takes five rules, and `final` is only part of one.

> [!IDEA]
> An immutable object can't change after its constructor finishes, so it is safe to share, cache, use as a map key and pass between threads.

## An immutable object never changes after it is built

An object's state is the values in its fields. An object is immutable when its state can't change once its constructor has finished, and mutable when it can. `String` is the immutable class you use most. Methods that sound like they change a string, such as `toUpperCase` or `concat`, never touch it: they build a new `String` and return that. `StringBuilder` is its mutable cousin, and its `append` changes the builder itself.

Watch what each one does to the object it started from:

```java title="Strings.java"
public class Strings {
    public static void main(String[] args) {
        String name = "rex";
        String loud = name.toUpperCase();
        System.out.println(name + " " + loud);

        String alias = name;
        name = name + "y";
        System.out.println(alias + " " + name);

        StringBuilder builder = new StringBuilder("rex");
        StringBuilder same = builder.append("y");
        System.out.println(builder + " " + (builder == same));
    }
}
```

```text title="Output"
rex REX
rex rexy
rexy true
```

`toUpperCase` returned a second String and left `"rex"` alone. `name = name + "y"` builds a new string and points `name` at it, while `alias` still points at the old `"rex"`, unchanged. Re-pointing a variable is not changing an object ([lesson 03](/learn/oop-java/03-references)). `append` did change the builder, and returned that same object, so `==` printed `true`.

`Integer`, `BigDecimal` and `LocalDate` are immutable too. Arrays, `ArrayList` and `java.util.Date` are mutable.

## Objects that can't change are easy to trust

Many bugs with objects come from a change nobody expected, like the aliasing surprises in lesson 03. An immutable object can't have them, and that pays off in five ways:

1. **It's safe to share.** Two variables pointing at one immutable object can't change it behind each other's back, so aliases are harmless. You can return it from a getter or pass it to code you didn't write.
2. **One check lasts forever.** [Lesson 11](/learn/oop-java/11-encapsulation-and-invariants) guarded three doors: the constructor, the methods that change the object, and the getters. An immutable object only has the first, so if the constructor checks the rules, they hold for life.
3. **It can be cached.** A program can keep one object and hand it to everyone, as the String pool and the Integer cache do ([lesson 04](/learn/oop-java/04-identity-and-equality)). If strings could change, one class editing its `"hi"` would edit everyone's.
4. **Threads need no locks.** Two threads changing one object at once can corrupt it, so shared mutable objects need locking. An immutable object can only be read, and any number of threads can read at once.
5. **It's a safe map key.** A `HashSet` or `HashMap` files each key under a number computed from its contents, its hash code, and looks under that number when you search ([lesson 25](/learn/oop-java/25-equals-and-hashcode)). Here is a key that changes after it was filed:

```java title="LostKey.java"
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class LostKey {
    public static void main(String[] args) {
        List<String> key = new ArrayList<>();
        key.add("pen");
        Set<List<String>> seen = new HashSet<>();
        seen.add(key);
        System.out.println(seen.contains(key));

        key.add("laptop");
        System.out.println(seen.contains(key));
        System.out.println(seen.contains(List.of("pen")));
        System.out.println(seen.size());
    }
}
```

```text title="Output"
true
false
false
1
```

The list is still in the set, since the size is 1, but nothing can find it: not the list itself, and not a list with its old contents. It is filed under the hash code of `[pen]`, and its contents are now `[pen, laptop]`. Keys that can't change, such as `String` and `Integer`, never get lost this way.

> [!TIP]
> Make value classes, such as money, dates, IDs and coordinates, immutable by default. Make a class mutable only when it models something that really changes, like an account's balance.

## A final field can still point at a list that changes

Back to the order from the top. Here are both files:

```java title="Order.java"
import java.util.List;

public final class Order {
    private final List<String> items;

    public Order(List<String> items) {
        this.items = items;
    }

    public List<String> items() {
        return items;
    }
}
```

```java title="Shop.java"
import java.util.ArrayList;
import java.util.List;

public class Shop {
    public static void main(String[] args) {
        List<String> items = new ArrayList<>();
        items.add("pen");
        Order order = new Order(items);
        items.add("laptop");
        System.out.println(order.items());
    }
}
```

```text title="Output"
[pen, laptop]
```

Step through the same lines and watch the order's field:

```heap-view
{
  "title": "The order keeps the caller's list",
  "code": [
    "List<String> items = new ArrayList<>();",
    "items.add(\"pen\");",
    "Order order = new Order(items);",
    "items.add(\"laptop\");",
    "System.out.println(order.items());"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "The caller makes an empty ArrayList. items holds an arrow to it.",
      "stack": [{ "frame": "main", "vars": { "items": "@list" } }],
      "heap": [{ "id": "list", "class": "ArrayList", "items": [] }]
    },
    {
      "line": 2,
      "caption": "The caller adds a pen to its list.",
      "stack": [{ "frame": "main", "vars": { "items": "@list" } }],
      "heap": [{ "id": "list", "class": "ArrayList", "items": ["\"pen\""] }]
    },
    {
      "line": 3,
      "caption": "The constructor stored the arrow it was given, not a copy. The caller and the order now share one list.",
      "stack": [{ "frame": "main", "vars": { "items": "@list", "order": "@ord" } }],
      "heap": [
        { "id": "list", "class": "ArrayList", "items": ["\"pen\""] },
        { "id": "ord", "class": "Order", "fields": { "items": "@list" } }
      ]
    },
    {
      "line": 4,
      "caption": "The caller adds a laptop to its own list, which is also the order's list. The final field never moved.",
      "stack": [{ "frame": "main", "vars": { "items": "@list", "order": "@ord" } }],
      "heap": [
        { "id": "list", "class": "ArrayList", "items": ["\"pen\"", "\"laptop\""] },
        { "id": "ord", "class": "Order", "fields": { "items": "@list" } }
      ]
    },
    {
      "line": 5,
      "caption": "The order shows a laptop it was never given, and not one line of Order's code ran.",
      "stack": [{ "frame": "main", "vars": { "items": "@list", "order": "@ord" } }],
      "heap": [
        { "id": "list", "class": "ArrayList", "items": ["\"pen\"", "\"laptop\""] },
        { "id": "ord", "class": "Order", "fields": { "items": "@list" } }
      ],
      "out": ["[pen, laptop]"]
    }
  ]
}
```

The order's `items` field is `final`, and it really never moved. `final` means a variable is assigned once and can never point anywhere else, so a second `this.items = ...` would not compile ([lesson 17](/learn/oop-java/17-final)). But `final` locks the arrow, not the object at the end of it. That object is an ordinary `ArrayList`, and the caller still holds its own arrow to it.

## A read-only view is not a copy

The fix many people try first is the one lesson 11 used for a getter: store `Collections.unmodifiableList(items)` instead of the list. The other candidate is `List.copyOf(items)`. Step through both and compare what each holds after the caller adds a laptop:

```heap-view
{
  "title": "A view watches the caller's list, a copy doesn't",
  "code": [
    "List<String> items = new ArrayList<>();",
    "items.add(\"pen\");",
    "List<String> view =",
    "        Collections.unmodifiableList(items);",
    "List<String> copy = List.copyOf(items);",
    "items.add(\"laptop\");",
    "System.out.println(view);",
    "System.out.println(copy);"
  ],
  "steps": [
    {
      "line": 2,
      "caption": "The caller's list holds a pen.",
      "stack": [{ "frame": "main", "vars": { "items": "@list" } }],
      "heap": [{ "id": "list", "class": "ArrayList", "items": ["\"pen\""] }]
    },
    {
      "line": 4,
      "caption": "unmodifiableList builds a small wrapper holding an arrow to the caller's list. It copies nothing.",
      "stack": [{ "frame": "main", "vars": { "items": "@list", "view": "@view" } }],
      "heap": [
        { "id": "list", "class": "ArrayList", "items": ["\"pen\""] },
        { "id": "view", "class": "UnmodifiableList", "fields": { "list": "@list" } }
      ]
    },
    {
      "line": 5,
      "caption": "List.copyOf builds a new list holding what the caller's list holds right now. Nothing links the two.",
      "stack": [{ "frame": "main", "vars": { "items": "@list", "view": "@view", "copy": "@copy" } }],
      "heap": [
        { "id": "list", "class": "ArrayList", "items": ["\"pen\""] },
        { "id": "view", "class": "UnmodifiableList", "fields": { "list": "@list" } },
        { "id": "copy", "class": "List12", "items": ["\"pen\""] }
      ]
    },
    {
      "line": 6,
      "caption": "The caller adds a laptop through its own arrow. The view never sees this write, so it can't refuse it.",
      "stack": [{ "frame": "main", "vars": { "items": "@list", "view": "@view", "copy": "@copy" } }],
      "heap": [
        { "id": "list", "class": "ArrayList", "items": ["\"pen\"", "\"laptop\""] },
        { "id": "view", "class": "UnmodifiableList", "fields": { "list": "@list" } },
        { "id": "copy", "class": "List12", "items": ["\"pen\""] }
      ]
    },
    {
      "line": 7,
      "caption": "Reading through the view reads the caller's list, laptop included.",
      "stack": [{ "frame": "main", "vars": { "items": "@list", "view": "@view", "copy": "@copy" } }],
      "heap": [
        { "id": "list", "class": "ArrayList", "items": ["\"pen\"", "\"laptop\""] },
        { "id": "view", "class": "UnmodifiableList", "fields": { "list": "@list" } },
        { "id": "copy", "class": "List12", "items": ["\"pen\""] }
      ],
      "out": ["[pen, laptop]"]
    },
    {
      "line": 8,
      "caption": "The copy still holds just the pen. Only the copy is safe from the caller's later changes.",
      "stack": [{ "frame": "main", "vars": { "items": "@list", "view": "@view", "copy": "@copy" } }],
      "heap": [
        { "id": "list", "class": "ArrayList", "items": ["\"pen\"", "\"laptop\""] },
        { "id": "view", "class": "UnmodifiableList", "fields": { "list": "@list" } },
        { "id": "copy", "class": "List12", "items": ["\"pen\""] }
      ],
      "out": ["[pen]"]
    }
  ]
}
```

A view is a wrapper holding an arrow to the original list. It passes reads through and throws `UnsupportedOperationException` on writes, but only on writes that go through the view. The caller kept its own arrow to the original, so the laptop showed through. `List.copyOf` built a new list that the caller's changes can't reach, and it refuses writes as well. (`UnmodifiableList` and `List12` are hidden JDK classes that your code only ever sees as a `List`.)

A view was right in lesson 11, where a mutable account handed out its history: callers saw it grow but couldn't edit it. An immutable class needs a snapshot that nobody can change from any side.

## Copy what comes in

So the fix is one line in the constructor. `Shop.java` is the same as before, plus an attempt to add through the getter:

```java title="Order.java"
import java.util.List;

public final class Order {
    private final List<String> items;

    public Order(List<String> items) {
        this.items = List.copyOf(items);
    }

    public List<String> items() {
        return items;
    }
}
```

```java title="Shop.java"
import java.util.ArrayList;
import java.util.List;

public class Shop {
    public static void main(String[] args) {
        List<String> items = new ArrayList<>();
        items.add("pen");
        Order order = new Order(items);
        items.add("laptop");
        System.out.println(order.items());
        try {
            order.items().add("ink");
        } catch (UnsupportedOperationException e) {
            System.out.println("add refused");
        }
    }
}
```

```text title="Output"
[pen]
add refused
```

The laptop went into the caller's list only. Copying an argument before you store it, so the caller keeps no way in, is called a defensive copy. The getter can return the stored list as it is, because that list refuses every write. A field with no read-only form, such as an array, needs a copy on the way out too: its getter returns `scores.clone()`, never `scores`.

`List.copyOf` copies the arrows in the list, not the objects they point at. Strings can't change, so that is enough here. A list of mutable objects would need its elements copied too, a deep copy ([lesson 27](/learn/oop-java/27-shallow-and-deep-copy)).

## The five rules, applied to Money

Here is the whole recipe on a class every shop needs: an amount of money. It counts paise (a rupee is 100 paise) in a `long`, because a `double` can't hold amounts like 0.10 exactly. Switch to `Shop.java` to see it used:

```java title="Money.java"
import java.util.Objects;

public final class Money {
    private final long paise;
    private final String currency;

    public Money(long paise, String currency) {
        if (paise < 0)
            throw new IllegalArgumentException("amount is negative");
        this.paise = paise;
        this.currency = Objects.requireNonNull(currency);
    }

    public long paise() { return paise; }

    public String currency() { return currency; }

    public Money plus(Money other) {
        if (!currency.equals(other.currency))
            throw new IllegalArgumentException("different currencies");
        return new Money(paise + other.paise, currency);
    }

    @Override
    public String toString() {
        return String.format("%s %d.%02d", currency, paise / 100, paise % 100);
    }
}
```

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        Money price = new Money(49_900, "INR");
        Money shipping = new Money(4_000, "INR");
        Money total = price.plus(shipping);
        System.out.println(price + " + " + shipping + " = " + total);
    }
}
```

```text title="Output"
INR 499.00 + INR 40.00 = INR 539.00
```

Each rule closes one way the object could change:

1. **The class is `final`.** Otherwise anyone could write `class LiveMoney extends Money` whose `paise()` returns a field with a setter, and pass one to code that trusts every `Money` to stay put.
2. **Every field is `private final`.** `private` keeps other classes out of the fields. `final` keeps Money's own methods out of them after the constructor, and the compiler checks that the constructor sets each one exactly once.
3. **No setters, and operations return a new object.** `plus` builds a fresh `Money` and leaves both inputs alone, so `price` still prints 499.00 after making the total.
4. **Defensive copies in and out.** A `long` and a `String` can't change, so Money has nothing to copy. A field holding a list, an array or a `Date` needs what `Order` did.
5. **No `this` escaping the constructor.** The next section shows what goes wrong.

> [!NOTE]
> A record ([lesson 29](/learn/oop-java/29-records)) writes rules 1 to 3 for you, plus `equals` and `hashCode`: `record Money(long paise, String currency) {}`. Rule 4 is still yours: a record holding a `List` is only as immutable as that list.

## Don't let `this` escape the constructor

Until its constructor finishes, an object is half-built, and fields not yet assigned still hold their defaults, 0 and `null`. If the constructor hands `this` to other code before then, that code can see the half-built object. Here a `Money` constructor reports itself to an audit log before it sets its fields:

```java title="Escape.java"
import java.util.ArrayList;
import java.util.List;

public class Escape {
    public static void main(String[] args) {
        Money price = new Money(49_900, "INR");
        System.out.println("Audit kept: " + Audit.seen.get(0));
    }
}

class Audit {
    static final List<Money> seen = new ArrayList<>();
    static void record(Money money) {
        seen.add(money);
        System.out.println("Audit saw: " + money);
    }
}

final class Money {
    private final long paise;
    private final String currency;

    Money(long paise, String currency) {
        Audit.record(this);
        this.paise = paise;
        this.currency = currency;
    }

    public String toString() { return currency + " " + paise; }
}
```

```text title="Output"
Audit saw: null 0
Audit kept: INR 49900
```

`Audit` saw one object, with only `final` fields, in two different states. Passing `this` out of a constructor is called letting `this` escape. It also happens when a constructor registers the object as a listener, starts a thread, or stores it in a static list. With threads it is worse: Java guarantees that a thread which gets an object after its constructor finished sees its final fields correctly without locking, and an escaped `this` can reach a thread before that.

The fix is to finish building first and share afterwards. A static factory method (a static method that builds the object and returns it) inside `Money`, with the constructor made `private`, makes that the only way to get one:

```java title="Good: Build the object fully, then share it"
public static Money of(long paise, String currency) {
    Money money = new Money(paise, currency);
    Audit.record(money);
    return money;
}
```

## Common mistakes

Each of these looks safe at a glance. Try them before you reveal the answers.

```predict-output
{
  "title": "Calling String methods",
  "code": [
    "String s = \"pen\";",
    "s.toUpperCase();",
    "s.concat(\"s\");",
    "System.out.println(s);"
  ],
  "options": ["PENS", "pens", "pen", "PEN"],
  "answer": 2,
  "output": ["pen"],
  "why": "A String never changes. Each method returned a new String, and the code threw both away. Write s = s.toUpperCase() to keep the result."
}
```

```predict-output
{
  "title": "A final list",
  "code": [
    "final List<String> items = new ArrayList<>();",
    "items.add(\"pen\");",
    "items = new ArrayList<>();",
    "System.out.println(items);"
  ],
  "options": ["[pen]", "[]", "Compile error"],
  "answer": 2,
  "error": "error: cannot assign a value to final variable items",
  "why": "final locks the arrow, so line 3 is refused. Line 2 is fine: it changes the list, not the arrow."
}
```

```predict-output
{
  "title": "Final fields, no setters, one getter",
  "code": [
    "import java.util.ArrayList;",
    "import java.util.List;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Order order = new Order(\"pen\");",
    "        order.items().add(\"laptop\");",
    "        System.out.println(order.items());",
    "    }",
    "}",
    "",
    "final class Order {",
    "    private final List<String> items = new ArrayList<>();",
    "",
    "    Order(String first) { items.add(first); }",
    "",
    "    List<String> items() { return items; }",
    "}"
  ],
  "options": ["[pen]", "[pen, laptop]", "UnsupportedOperationException", "Compile error: items is final"],
  "answer": 1,
  "output": ["[pen, laptop]"],
  "why": "The constructor built its own list, so nothing leaked in. But items() hands out the field's arrow, so the caller changes the order's list. Return a read-only list, or store List.copyOf."
}
```

```predict-output
{
  "title": "Copying a list of builders",
  "code": [
    "StringBuilder note = new StringBuilder(\"pen\");",
    "List<StringBuilder> notes = new ArrayList<>();",
    "notes.add(note);",
    "List<StringBuilder> copy = List.copyOf(notes);",
    "note.append(\"cil\");",
    "System.out.println(copy);"
  ],
  "options": ["[pen]", "[pencil]", "UnsupportedOperationException"],
  "answer": 1,
  "output": ["[pencil]"],
  "why": "List.copyOf copies the arrows, not the StringBuilder. The copy and note point at one builder, and append changes it. An immutable class needs elements that can't change, or deep copies."
}
```

## In the interview

### "How do you make a class immutable?"

I follow five rules. Make the class `final`, so no subclass can add state that changes. Make every field `private final`. Write no setters: a method that would change the object returns a new one instead, the way `plus` on `Money` does. Copy mutable input in the constructor, with `List.copyOf` for a list, and never hand out a mutable field. And don't let `this` escape the constructor. Then validate in the constructor, and every object stays valid for its whole life.

**Next they ask:** "Isn't `final` enough?" No. `final` stops a field from being re-pointed, but the object it points at can still change: a `final List` field still grows if anyone else holds an arrow to the list.

### "Why is String immutable?"

Four reasons. The String pool: every class shares one object per literal, which is only safe if nobody can change it. Security: strings carry file paths, URLs, class names and passwords, and code that checks a string must know it can't change between the check and its use. A cached hash: a String computes its `hashCode` the first time it's asked and keeps it, so strings make fast, reliable map keys. And thread safety: any number of threads can share a String without locking.

**Next they ask:** "So how do you build a long string without making a new String every time?" With a `StringBuilder`, which is mutable: each `append` changes one buffer, and `toString()` makes the String once at the end.

## Key takeaways

- An immutable object can't change after its constructor finishes. Methods that seem to change it, like `toUpperCase`, return a new object.
- Because it never changes, it is safe to share, cache, use as a map key and read from many threads, and its constructor's check holds for life.
- `final` locks the arrow, not the object: a `final` field can point at a list that keeps growing.
- `Collections.unmodifiableList` is a read-only view of a list that can still change. `List.copyOf` is a real copy that nobody can change.
- The five rules: a final class, private final fields, no setters, defensive copies in and out, and no `this` escaping the constructor.

## Test your knowledge

```lesson-check
{
  "id": "oop-12-final-fields",
  "label": "Quick check",
  "question": "Order is a final class with one private final List field, set straight from the constructor's argument, and no setters. Is it immutable?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Yes. Every field is final, so nothing can change.", "feedback": "No. final locks the field's arrow, not the list at the end of it." },
    { "id": "b", "text": "No. The caller still holds an arrow to the same list and can change it.", "feedback": "Correct. The constructor stored the caller's list, so the caller kept a way in. Store List.copyOf(items) instead." },
    { "id": "c", "text": "Yes, as long as the getter returns an unmodifiable view.", "feedback": "No. A view stops writes through the getter, but the caller's own arrow still reaches the list." }
  ]
}
```

```lesson-check
{
  "id": "oop-12-view-or-copy",
  "label": "Quick check",
  "question": "Which constructor line keeps an Order safe from changes the caller makes to its list later?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "this.items = items;", "feedback": "No. That stores the caller's arrow, so the caller and the order share one list." },
    { "id": "b", "text": "this.items = Collections.unmodifiableList(items);", "feedback": "No. The view refuses writes through itself, but the caller's changes to the original still show through it." },
    { "id": "c", "text": "this.items = List.copyOf(items);", "feedback": "Correct. It builds a new unmodifiable list, so nothing the caller does later can reach it." }
  ]
}
```

```lesson-check
{
  "id": "oop-12-map-key",
  "label": "Quick check",
  "question": "Why is an immutable object a safe key for a HashMap?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Its hash code can never change, so the key stays findable where the map filed it.", "feedback": "Correct. A key that changed after it was added stays filed under its old hash code, and lookups miss it." },
    { "id": "b", "text": "Immutable objects don't need equals and hashCode.", "feedback": "No. A key still needs both. Immutability only guarantees their answers never change." },
    { "id": "c", "text": "HashMap copies every key when you add it.", "feedback": "No. The map stores the arrow you give it, so if the key object changes, the map's key has changed too." }
  ]
}
```
