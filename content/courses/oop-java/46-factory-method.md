---
title: "Factory Method and static factories"
description: "Move the choice of which class to create out of the code that uses the object. Simple factories, the Factory Method pattern, and why static factories like List.of beat constructors."
section: "Design Patterns"
order: 46
---

A shop sends a message when an order ships. At first every message is an email, so the order code says `new EmailNotifier()`, and so do the refund code and the delivery code. Then customers ask for SMS, and next quarter marketing wants WhatsApp. Each change means hunting down every `new EmailNotifier()` in the codebase and wrapping it in the same `if`.

The code that sends a message shouldn't care how the message travels. But wherever it writes `new`, it has also decided which class to build. Factories take that decision away from it. The word covers three related ideas that interviewers like to mix up: the simple factory, the Factory Method pattern, and static factory methods such as `List.of`.

> [!IDEA]
> Move the decision about which class to create out of the code that uses the object. Callers ask for "a notifier", and one place decides which class that is.

## Every `new` picks a class

A variable can have an interface type, like `Notifier notifier`, and point at any class that implements it. The expression `new SmsNotifier()` can't be flexible like that: it names exactly one class, and the object's dynamic type ([lesson 19](/learn/oop-java/19-static-and-dynamic-type)) is fixed right there. So any code that writes `new` has chosen a class. Here is that choice, made in two places:

```java title="Bad: Every caller decides which class to create"
class OrderService {
    void shipped(String user, String channel) {
        Notifier notifier =
            channel.equals("sms") ? new SmsNotifier() : new EmailNotifier();
        notifier.send(user, "Your order has shipped");
    }
}

class RefundService {
    void refunded(String user, String channel) {
        Notifier notifier =
            channel.equals("sms") ? new SmsNotifier() : new EmailNotifier();
        notifier.send(user, "Your refund is on its way");
    }
}
```

Both services make the same decision with the same line. Adding WhatsApp means editing both, plus every other class that sends messages, and a service somebody forgets keeps emailing WhatsApp customers without any error. The services only wanted something that can send; picking its class was never their job.

In [lesson 44](/learn/oop-java/44-thinking-in-patterns)'s table, this is the creational problem "the code using an object shouldn't decide which class to create".

## A simple factory makes the choice in one place

The first fix moves the decision into one class whose only job is creating notifiers. A caller passes the channel and gets back a `Notifier`:

```java title="Good: One factory decides, and callers only ask"
class NotificationFactory {
    static Notifier create(String type) {
        return switch (type) {
            case "email" -> new EmailNotifier();
            case "sms" -> new SmsNotifier();
            default -> throw new IllegalArgumentException("no channel " + type);
        };
    }
}

class OrderService {
    void shipped(String user, String channel) {
        Notifier notifier = NotificationFactory.create(channel);
        notifier.send(user, "Your order has shipped");
    }
}
```

`OrderService` no longer names a concrete class. It knows the `Notifier` interface and the factory's method, so when WhatsApp arrives, `NotificationFactory` gets one new `case` and no service changes. `RefundService` changes the same way. A class like this is called a simple factory, and you met one in [lesson 40](/learn/oop-java/40-open-closed): `Payments.of("crypto")`.

> [!NOTE]
> The simple factory is a common idiom, not one of the Gang of Four's 23 patterns, even though many people call it "the factory pattern".

## A growing switch keeps the factory open

The simple factory has one weakness left, and it is the trap interviewers probe. Its `switch` lists every channel, so every new channel edits `create`. The Open/Closed Principle says new behaviour should arrive as new code, not as edits to code that works, and by that rule the factory is never closed.

Lesson 40 accepted that one edit, and for code you own, one `switch` in one place is often the right call. It breaks down when the code that creates objects can't be edited. Say the notifications team ships a library with a `Campaign` class that sends one message to a list of customers, and every team in the company uses it. The library can't hold a `switch` over channels, because other teams invent channels it has never heard of, and they can't edit the library to add theirs. A new channel has to plug in from outside.

## Factory Method lets a subclass choose

The Factory Method pattern turns the decision into a method that a subclass overrides. `Campaign` does the shared work and calls `createNotifier()` when it needs a notifier, but leaves that method abstract. Each subclass overrides it to return one concrete class. Start with `Campaign.java`, then click through the tabs:

```java title="Campaign.java"
import java.util.List;

public abstract class Campaign {
    public void run(String text, List<String> users) {
        Notifier notifier = createNotifier();
        for (String user : users) {
            notifier.send(user, "Hi " + user + ", " + text);
        }
        System.out.println("Campaign sent to " + users.size());
    }

    protected abstract Notifier createNotifier();
}
```

```java title="EmailCampaign.java"
public class EmailCampaign extends Campaign {
    @Override
    protected Notifier createNotifier() {
        return new EmailNotifier();
    }
}
```

```java title="SmsCampaign.java"
public class SmsCampaign extends Campaign {
    @Override
    protected Notifier createNotifier() {
        return new SmsNotifier();
    }
}
```

```java title="Launch.java"
import java.util.List;

public class Launch {
    public static void main(String[] args) {
        Campaign sale = new EmailCampaign();
        sale.run("the sale starts Friday", List.of("asha", "ravi"));

        Campaign reminder = new SmsCampaign();
        reminder.run("your cart is waiting", List.of("meera"));
    }
}
```

```java title="Notifier.java"
public interface Notifier {
    void send(String to, String text);
}
```

```java title="EmailNotifier.java"
public class EmailNotifier implements Notifier {
    public void send(String to, String text) {
        System.out.println("Email to " + to + ": " + text);
    }
}
```

```java title="SmsNotifier.java"
public class SmsNotifier implements Notifier {
    public void send(String to, String text) {
        System.out.println("SMS to " + to + ": " + text);
    }
}
```

```text title="Output"
Email to asha: Hi asha, the sale starts Friday
Email to ravi: Hi ravi, the sale starts Friday
Campaign sent to 2
SMS to meera: Hi meera, your cart is waiting
Campaign sent to 1
```

`sale` is an `EmailCampaign`, so when `run` calls `createNotifier()`, Java runs `EmailCampaign`'s override and `run` gets an `EmailNotifier`. `run` itself never names a concrete class: the loop, the greeting and the count are written once, and only the creation varies. It is the move from [lesson 22](/learn/oop-java/22-abstract-classes), where `Shape.describe()` called the `area()` each subclass fills in. Here the method a subclass fills in creates an object.

The Gang of Four sum the pattern up as a class that defers creation to its subclasses: it says when an object is needed, and they say which class. Its parts have names. `Campaign` is the creator, `createNotifier()` is the factory method, `Notifier` is the product, and `EmailNotifier` and `SmsNotifier` are concrete products. The factory method doesn't have to be abstract: it can return a default, which only some subclasses override.

## A new channel is new classes, not an edit

Here is the design as a class diagram. Step through it and watch what changes when push notifications arrive:

```class-diagram
{
  "title": "Two hierarchies that grow side by side",
  "types": [
    { "name": "Campaign", "kind": "abstract", "at": [0, 0], "members": ["+ run(text, users) : void", "# abstract createNotifier() : Notifier"] },
    { "name": "Notifier", "kind": "interface", "at": [3, 0], "members": ["+ send(to, text) : void"] },
    { "name": "EmailCampaign", "at": [1, 1], "members": ["# createNotifier() : Notifier"] },
    { "name": "EmailNotifier", "at": [2, 1], "members": ["+ send(to, text) : void"] },
    { "name": "SmsCampaign", "at": [1, 2], "members": ["# createNotifier() : Notifier"] },
    { "name": "SmsNotifier", "at": [2, 2], "members": ["+ send(to, text) : void"] },
    { "name": "PushCampaign", "at": [1, 3], "members": ["# createNotifier() : Notifier"] },
    { "name": "PushNotifier", "at": [2, 3], "members": ["+ send(to, text) : void"] }
  ],
  "relations": [
    { "from": "Campaign", "to": "Notifier", "type": "dependency", "label": "uses" },
    { "from": "EmailCampaign", "to": "Campaign", "type": "extends" },
    { "from": "SmsCampaign", "to": "Campaign", "type": "extends" },
    { "from": "PushCampaign", "to": "Campaign", "type": "extends" },
    { "from": "EmailNotifier", "to": "Notifier", "type": "implements" },
    { "from": "SmsNotifier", "to": "Notifier", "type": "implements" },
    { "from": "PushNotifier", "to": "Notifier", "type": "implements" },
    { "from": "EmailCampaign", "to": "EmailNotifier", "type": "dependency", "label": "creates" },
    { "from": "SmsCampaign", "to": "SmsNotifier", "type": "dependency", "label": "creates" },
    { "from": "PushCampaign", "to": "PushNotifier", "type": "dependency", "label": "creates" }
  ],
  "steps": [
    {
      "show": ["Campaign", "Notifier"],
      "caption": "The library's whole view: Campaign uses a Notifier and leaves the choice of class to an abstract method."
    },
    {
      "show": ["Campaign", "Notifier", "EmailCampaign", "EmailNotifier", "SmsCampaign", "SmsNotifier"],
      "focus": ["EmailCampaign->EmailNotifier", "SmsCampaign->SmsNotifier"],
      "caption": "Each creator subclass creates one product class. Creators grow on the left, products on the right, in step."
    },
    {
      "show": ["Campaign", "Notifier", "EmailCampaign", "EmailNotifier", "SmsCampaign", "SmsNotifier", "PushCampaign", "PushNotifier"],
      "focus": ["PushCampaign", "PushNotifier", "PushCampaign->PushNotifier"],
      "caption": "Push arrives as two new classes in the team's own code. No existing box changes, and there is no switch to edit."
    }
  ]
}
```

That is the trade the pattern makes: the simple factory's `switch` becomes a set of subclasses. The cost is a creator class for every product, so each new channel costs two classes instead of one. And something still has to choose `new EmailCampaign()`. In the program that is `main`, at the edge, which is where lesson 40 kept its one remaining edit.

> [!TIP]
> If a subclass would exist only to override `createNotifier()`, pass the notifier into `Campaign`'s constructor instead ([lesson 43](/learn/oop-java/43-dependency-inversion)). Factory Method earns its classes when the subclasses exist anyway, because they customize other steps of the creator too.

## Static factories: a named method instead of a constructor

A static factory method is a static method that creates and returns an object, like `Account.open` in [lesson 08](/learn/oop-java/08-static). Despite the name, it is not the Factory Method pattern: there is no subclass and no overriding, just a method you call instead of a constructor. The JDK uses them everywhere, because they can do three things a constructor can't.

**They have names.** A constructor is always named after its class, so two constructors can differ only in their parameter types. Compare two ways to make `Money` from either rupees or paise:

```code-compare
{
  "title": "Two constructors, or two named factories",
  "panes": [
    {
      "label": "Two constructors",
      "tone": "bad",
      "code": [
        "class Money {",
        "    private final long paise;",
        "",
        "    Money(long rupees) {",
        "        this.paise = rupees * 100;",
        "    }",
        "",
        "    Money(long paise) {",
        "        this.paise = paise;",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 4, "text": "Called as new Money(5). Nothing at the call site says whether 5 is rupees or paise." },
        { "line": 8, "text": "The same parameter list as the first constructor, so this does not compile." }
      ]
    },
    {
      "label": "Two named static factories",
      "tone": "good",
      "code": [
        "class Money {",
        "    private final long paise;",
        "",
        "    private Money(long paise) {",
        "        this.paise = paise;",
        "    }",
        "",
        "    static Money ofRupees(long rupees) {",
        "        return new Money(rupees * 100);",
        "    }",
        "",
        "    static Money ofPaise(long paise) {",
        "        return new Money(paise);",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 4, "text": "Private, so every Money is made through a method with a name." },
        { "line": 8, "text": "Called as Money.ofRupees(5). The name says what 5 means." },
        { "line": 12, "text": "Same parameter type as ofRupees, and it compiles, because the names differ." }
      ]
    }
  ],
  "verdict": "A constructor's name is the class name, so overloads differ only by parameter types. A factory's name can say what the arguments mean."
}
```

The JDK does the same with time: `Duration.ofSeconds(5)` and `Duration.ofMinutes(5)` both take a `long`, and only their names tell them apart.

**They don't have to build a new object, and they can return a subtype.** `new` always builds a fresh object of exactly the class it names. A static factory runs whatever code it likes, so it can hand back an object it made earlier, or an object of any class that fits its return type. Watch both happen in the JDK:

```java title="Factories.java"
import java.nio.file.Path;
import java.util.List;

public class Factories {
    public static void main(String[] args) {
        Integer a = Integer.valueOf(127);
        Integer b = Integer.valueOf(127);
        System.out.println("same Integer: " + (a == b));

        List<String> two = List.of("pen", "ink");
        List<String> three = List.of("pen", "ink", "pad");
        System.out.println(two.getClass().getSimpleName());
        System.out.println(three.getClass().getSimpleName());

        Path file = Path.of("orders", "1001.txt");
        System.out.println(file.getFileName());
    }
}
```

```text title="Output"
same Integer: true
List12
ListN
1001.txt
```

`Integer.valueOf` keeps one `Integer` for each value from -128 to 127 and returns it every time, so `a == b` is `true` ([lesson 04](/learn/oop-java/04-identity-and-equality)). Integer's constructors can't do that, which is why they have been deprecated (marked as not to be used) since Java 9 in favour of `valueOf`.

`List.of` returned two different classes: `List12`, which holds one or two elements, and `ListN`, which holds any other number. Both are internal to `java.util`, and your code can't name them, so it only ever sees `List`, and a future Java can replace them without breaking it. `Path` is an interface too, so `Path.of` has to choose a class: a `WindowsPath` on Windows, a `UnixPath` on Linux and macOS. That is why the program prints the file name and not the class.

Static factories have two costs. A class whose constructors are all private can't be extended, as the last card below shows. And they don't stand out in the documentation the way constructors do, so the JDK reuses a few names that signal one: `of`, `from`, `valueOf`, `getInstance` and `newInstance`.

## Common mistakes

Try each one before you reveal the answer. The second is [lesson 14](/learn/oop-java/14-constructors-in-a-hierarchy)'s trap, in factory form.

```predict-output
{
  "title": "A factory with a friendly default",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Notifier notifier = NotificationFactory.create(\"whatsapp\");",
    "        notifier.send(\"asha\", \"Order 1001 has shipped\");",
    "    }",
    "}",
    "",
    "class NotificationFactory {",
    "    static Notifier create(String type) {",
    "        return switch (type) {",
    "            case \"sms\" -> new SmsNotifier();",
    "            default -> new EmailNotifier();",
    "        };",
    "    }",
    "}"
  ],
  "options": [
    "Compile error: no case for \"whatsapp\"",
    "Email to asha: Order 1001 has shipped",
    "IllegalArgumentException at run time"
  ],
  "answer": 1,
  "output": ["Email to asha: Order 1001 has shipped"],
  "why": "The default catches every type the switch doesn't list, so a WhatsApp customer silently gets email. Throw in the default instead, so a missing channel fails the first time anyone asks for it."
}
```

```predict-output
{
  "title": "Calling the factory method from the constructor",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Campaign campaign = new SmsCampaign(\"ShopBot\");",
    "    }",
    "}",
    "",
    "abstract class Campaign {",
    "    final Notifier notifier;",
    "    Campaign() { notifier = createNotifier(); }",
    "    abstract Notifier createNotifier();",
    "}",
    "",
    "class SmsCampaign extends Campaign {",
    "    private final String sender;",
    "    SmsCampaign(String sender) { this.sender = sender; }",
    "    Notifier createNotifier() {",
    "        System.out.println(\"SMS notifier for sender \" + sender);",
    "        return new SmsNotifier();",
    "    }",
    "}"
  ],
  "options": [
    "SMS notifier for sender ShopBot",
    "NullPointerException",
    "SMS notifier for sender null"
  ],
  "answer": 2,
  "output": ["SMS notifier for sender null"],
  "why": "Campaign's constructor runs before SmsCampaign's constructor sets sender, but its call already runs SmsCampaign's override, which sees null. Call the factory method later, from an ordinary method such as run()."
}
```

```predict-output
{
  "title": "Extending a class that has only static factories",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new Discount().paise());",
    "    }",
    "}",
    "",
    "class Money {",
    "    private final long paise;",
    "    private Money(long paise) { this.paise = paise; }",
    "    static Money ofPaise(long paise) { return new Money(paise); }",
    "    long paise() { return paise; }",
    "}",
    "",
    "class Discount extends Money {",
    "    Discount() { super(500); }",
    "}"
  ],
  "options": ["Compile error", "500", "0"],
  "answer": 0,
  "error": "error: Money(long) has private access in Money",
  "why": "Every subclass constructor must call a superclass constructor, and Money's only one is private. Hiding constructors behind static factories also rules out subclasses."
}
```

## In the interview

### "What's the difference between a simple factory, Factory Method and Abstract Factory?"

A simple factory is one class with a creation method, often static, that takes a type and returns the right object from a `switch`. It puts creation in one place, but every new type edits it. Factory Method is a Gang of Four pattern: a superclass uses an object it gets from an overridable method, and each subclass overrides that method to pick the class, so a new type is a new subclass. Abstract Factory is an object with several creation methods that build a family of matching objects, like a dark button and a dark checkbox ([lesson 47](/learn/oop-java/47-abstract-factory)).

**Next they ask:** "Why use a static factory instead of a constructor?" It has a name, it can return a cached object instead of a new one, and it can return any subtype, as `Integer.valueOf` and `List.of` do. The cost is that a class with only private constructors can't be subclassed.

**And then:** "Where does the JDK use Factory Method?" In `iterator()`: every collection overrides it to return its own iterator class, such as `ArrayList`'s private `Itr`, and a for-each loop uses whatever comes back.

> [!INTERVIEW]
> When an interviewer says "factory pattern", ask or state which one you mean. Naming all three, and the problem each one solves, is the answer they are hoping for.

## Key takeaways

- Writing `new` picks a concrete class, so code that creates its own objects is tied to their classes.
- A simple factory moves that choice into one method, usually a `switch`, but every new type still edits the switch.
- Factory Method lets a superclass use an object from an overridable method while each subclass picks the class, so a new type is a new subclass, not an edit.
- A static factory method is a static method that returns an object; despite the name, it is not the Factory Method pattern.
- Static factories beat constructors because they have names, can return cached objects and can return hidden subtypes, as `Integer.valueOf` and `List.of` do.

## Test your knowledge

```lesson-check
{
  "id": "oop-46-new-decides",
  "label": "Quick check",
  "question": "Five services each write new EmailNotifier(). Why does adding SMS hurt?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "new is slow, so creating notifiers in five places wastes time", "feedback": "No. Creating a small object is cheap. The cost is in the edits, not at run time." },
    { "id": "b", "text": "EmailNotifier can't implement a second interface", "feedback": "No. A class can implement many interfaces. The trouble is that each service named the class itself." },
    { "id": "c", "text": "Each new names one concrete class, so all five services must be found and edited", "feedback": "Correct. The decision about the class is copied into every caller, so every caller changes with it." }
  ]
}
```

```lesson-check
{
  "id": "oop-46-who-chooses",
  "label": "Quick check",
  "question": "In the Factory Method pattern, what decides which Notifier class a Campaign uses?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "A subclass, by overriding createNotifier()", "feedback": "Correct. The superclass calls the method, and each subclass's override picks the class." },
    { "id": "b", "text": "A switch on a type string inside Campaign", "feedback": "No. That is a simple factory, and it is the switch that Factory Method removes." },
    { "id": "c", "text": "A static method that every caller passes the class name to", "feedback": "No. That is a static factory. Factory Method relies on overriding, which static methods can't do." }
  ]
}
```

```lesson-check
{
  "id": "oop-46-static-factory",
  "label": "Quick check",
  "question": "What can Integer.valueOf(127) do that a constructor never can?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Check its argument and throw if it is invalid", "feedback": "No. A constructor can check its arguments and throw just as well." },
    { "id": "b", "text": "Return an object it made earlier instead of a new one", "feedback": "Correct. new always builds a fresh object, while valueOf returns a cached Integer for -128 to 127." },
    { "id": "c", "text": "Set the object's final fields", "feedback": "No. Only a constructor or an initializer can assign final fields, so every Integer that valueOf hands out was set up by a constructor." }
  ]
}
```
