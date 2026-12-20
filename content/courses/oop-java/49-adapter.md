---
title: "Adapter"
description: "Make a class you can't change fit the interface your code expects, by wrapping it and translating every call. Object adapters, class adapters, and two adapters hiding in the JDK."
section: "Design Patterns"
order: 49
---

Your shop's `Checkout` takes payments through an interface called `PaymentProcessor`, which has one method, `pay(cents)`. Then the business signs up with Stripe, and Stripe's Java library hands you a class called `StripeClient` with a method `charge(cents, currency)`. It does exactly the job you need, and `Checkout` still can't use it: the method has another name, takes another argument, returns another type and fails in another way.

You can't edit `StripeClient`, because it arrives already compiled inside Stripe's library. And you don't want to rewrite `Checkout`, and every other class that takes payments, to speak Stripe. You need a small piece in between, the way a travel plug adapter lets your charger fit a foreign socket without changing either of them. That is the problem the Adapter pattern solves.

> [!IDEA]
> An adapter makes an existing class fit an interface it wasn't written for: it implements the interface your code expects, wraps the existing object, and translates every call into one that object understands.

## Checkout and the Stripe library don't fit

Here are both sides. `PaymentProcessor` and `Checkout` are yours, and `Checkout` is handed its processor through its constructor, as in [lesson 43](/learn/oop-java/43-dependency-inversion). `StripeClient` is the library's. Open `Shop.java`, which tries to plug one into the other:

```java title="PaymentProcessor.java"
public interface PaymentProcessor {
    boolean pay(long cents);
}
```

```java title="Checkout.java"
public class Checkout {
    private final PaymentProcessor processor;

    public Checkout(PaymentProcessor processor) {
        this.processor = processor;
    }

    public void place(String orderId, long cents) {
        if (processor.pay(cents)) {
            System.out.println(orderId + ": paid " + cents);
        } else {
            System.out.println(orderId + ": payment failed");
        }
    }
}
```

```java title="StripeClient.java"
// From the vendor's library: you can call it, but you can't edit it.
public class StripeClient {
    public Charge charge(long cents, String currency)
            throws DeclinedException {
        if (cents > 50_000) {
            throw new DeclinedException("card_declined");
        }
        System.out.println("stripe: charged " + cents + " " + currency);
        return new Charge("ch_" + cents, "succeeded");
    }
}

record Charge(String id, String status) {}

class DeclinedException extends Exception {
    DeclinedException(String code) {
        super(code);
    }
}
```

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        StripeClient stripe = new StripeClient();
        Checkout checkout = new Checkout(stripe);
        checkout.place("A-1", 1_250);
        checkout.place("A-2", 90_000);
    }
}
```

```text title="Output"
Shop.java:4: error: incompatible types: StripeClient cannot be converted to PaymentProcessor
        Checkout checkout = new Checkout(stripe);
                                         ^
Note: Some messages have been simplified; recompile with -Xdiags:verbose to get full output
1 error
```

The compiler refuses: `StripeClient` doesn't implement `PaymentProcessor`, and it couldn't without a `pay` method. Lined up, the two shapes differ in four ways:

| | `Checkout` expects | `StripeClient` offers |
| --- | --- | --- |
| Method | `pay` | `charge` |
| Arguments | the amount in cents | the amount in cents and a currency code |
| Result | `true` or `false` | a `Charge` object with a status |
| Failure | `false` | a checked `DeclinedException` |

> [!NOTE]
> This `StripeClient` is a stand-in written for the examples. Stripe's real library looks different, but any third-party library will differ from your interface in ways like these.

Neither side is wrong. Your interface is written in `Checkout`'s words, which is what lesson 43 asked for, and the library was written for all of Stripe's customers at once. The tempting fix is to give up on the interface and teach `Checkout` to speak Stripe:

```java title="Bad: Checkout rewritten to speak Stripe"
public class Checkout {
    private final StripeClient stripe = new StripeClient();

    public void place(String orderId, long cents) {
        try {
            Charge charge = stripe.charge(cents, "usd");
            if (charge.status().equals("succeeded")) {
                System.out.println(orderId + ": paid " + cents);
                return;
            }
        } catch (DeclinedException e) {
            // fall through to the failure message
        }
        System.out.println(orderId + ": payment failed");
    }
}
```

It works, and it throws away what lesson 43 bought. `Checkout`'s business rule now knows Stripe's exceptions and status strings, a test of `Checkout` charges through Stripe, and moving to another provider means editing every class that takes payments. Patching `StripeClient` isn't an option either: even if you had its source, the next library upgrade would replace your change.

In [lesson 44](/learn/oop-java/44-thinking-in-patterns)'s terms, the problem is "a class does the job, but its methods don't match the interface you need". It's a structural problem, because it's about how objects fit together.

## An adapter translates each call

Leave both sides alone and put one class between them. `StripeAdapter` implements `PaymentProcessor`, so `Checkout` accepts it, and it keeps a `StripeClient` in a field to do the real work. The tabs open on the new file; the only other change is line 4 of `Shop.java`:

```java title="StripeAdapter.java"
public class StripeAdapter implements PaymentProcessor {
    private final StripeClient stripe;

    public StripeAdapter(StripeClient stripe) {
        this.stripe = stripe;
    }

    @Override
    public boolean pay(long cents) {
        try {
            Charge charge = stripe.charge(cents, "usd");
            return charge.status().equals("succeeded");
        } catch (DeclinedException e) {
            return false;
        }
    }
}
```

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        StripeClient stripe = new StripeClient();
        Checkout checkout = new Checkout(new StripeAdapter(stripe));
        checkout.place("A-1", 1_250);
        checkout.place("A-2", 90_000);
    }
}
```

```java title="PaymentProcessor.java"
public interface PaymentProcessor {
    boolean pay(long cents);
}
```

```java title="Checkout.java"
public class Checkout {
    private final PaymentProcessor processor;

    public Checkout(PaymentProcessor processor) {
        this.processor = processor;
    }

    public void place(String orderId, long cents) {
        if (processor.pay(cents)) {
            System.out.println(orderId + ": paid " + cents);
        } else {
            System.out.println(orderId + ": payment failed");
        }
    }
}
```

```java title="StripeClient.java"
// From the vendor's library: you can call it, but you can't edit it.
public class StripeClient {
    public Charge charge(long cents, String currency)
            throws DeclinedException {
        if (cents > 50_000) {
            throw new DeclinedException("card_declined");
        }
        System.out.println("stripe: charged " + cents + " " + currency);
        return new Charge("ch_" + cents, "succeeded");
    }
}

record Charge(String id, String status) {}

class DeclinedException extends Exception {
    DeclinedException(String code) {
        super(code);
    }
}
```

```text title="Output"
stripe: charged 1250 usd
A-1: paid 1250
A-2: payment failed
```

The body of `pay` deals with each row of the table:

1. **The method:** `Checkout` calls `pay`, and the adapter calls `charge`.
2. **The arguments:** `pay` has no currency, so the adapter supplies `"usd"`, the only currency this shop sells in.
3. **The result:** it turns Stripe's `Charge` into the `boolean` that `PaymentProcessor` promises.
4. **The failure:** it catches `DeclinedException` and returns `false`, so no Stripe type ever reaches `Checkout`.

`Checkout` and `StripeClient` are exactly as they were, like the plug and the socket. Apart from `main`, which builds the objects, `StripeAdapter` is the only class that knows Stripe exists. A second provider later is a second adapter, and `Checkout` still doesn't change.

## One call, translated in both directions

Here is the program's run as a conversation between the three objects. Step through both orders and watch what crosses each boundary, going in and coming back:

```sequence-view
{
  "title": "pay() goes in, charge() comes out",
  "participants": [
    { "id": "checkout", "label": ":Checkout" },
    { "id": "adapter", "label": ":StripeAdapter" },
    { "id": "stripe", "label": ":StripeClient" }
  ],
  "steps": [
    { "messages": [{ "from": "checkout", "to": "adapter", "label": "pay(1250)" }], "caption": "Checkout calls the only method it knows. As far as Checkout can tell, this object is just a PaymentProcessor." },
    { "messages": [{ "from": "adapter", "to": "stripe", "label": "charge(1250, \"usd\")" }], "caption": "Inside pay, the call is rewritten in Stripe's terms. StripeClient can't tell that an adapter is calling it." },
    { "messages": [{ "from": "stripe", "to": "adapter", "label": "Charge(succeeded)", "return": true }], "caption": "The answer comes back in Stripe's terms too, as a Charge object." },
    { "messages": [{ "from": "adapter", "to": "checkout", "label": "true", "return": true }], "caption": "Only a boolean leaves the adapter. Checkout never touches a Charge." },
    { "messages": [{ "from": "checkout", "to": "adapter", "label": "pay(90000)" }, { "from": "adapter", "to": "stripe", "label": "charge(90000, \"usd\")" }], "caption": "A second order, too big for the card, crosses the same boundary in the same way." },
    { "messages": [{ "from": "stripe", "to": "adapter", "label": "throws DeclinedException", "return": true }], "caption": "The decline comes back as Stripe's own checked exception." },
    { "messages": [{ "from": "adapter", "to": "checkout", "label": "false", "return": true }], "caption": "The exception stops at the adapter. Checkout sees a failed payment and no Stripe type at all." }
  ]
}
```

Each side speaks its own language the whole time, and neither ever learns the other exists. The adapter is the only object that speaks both.

## The four roles in the pattern

The Gang of Four's book names this the Adapter pattern, also known as Wrapper, and gives its parts four role names you'll hear in interviews:

- **Target:** the interface your code expects, here `PaymentProcessor`.
- **Client:** the code that calls the target, here `Checkout`.
- **Adaptee:** the existing class that does the work but has the wrong shape, here `StripeClient`.
- **Adapter:** the class that implements the target and translates each call for the adaptee, here `StripeAdapter`.

Step through the class diagram to see how the roles connect:

```class-diagram
{
  "title": "Client, target, adapter, adaptee",
  "types": [
    { "name": "Checkout", "at": [0, 0], "members": ["- processor : PaymentProcessor", "+ place(String id, long cents) : void"] },
    { "name": "PaymentProcessor", "kind": "interface", "at": [1, 0], "members": ["+ pay(long cents) : boolean"] },
    { "name": "StripeAdapter", "at": [1, 1], "members": ["- stripe : StripeClient", "+ pay(long cents) : boolean"] },
    { "name": "StripeClient", "at": [2, 1], "members": ["+ charge(long, String) : Charge"] }
  ],
  "relations": [
    { "from": "Checkout", "to": "PaymentProcessor", "type": "association", "label": "processor" },
    { "from": "StripeAdapter", "to": "PaymentProcessor", "type": "implements" },
    { "from": "StripeAdapter", "to": "StripeClient", "type": "association", "label": "stripe" }
  ],
  "steps": [
    {
      "show": ["Checkout", "PaymentProcessor", "StripeClient"],
      "caption": "The client holds the target interface. The adaptee does the real work, but nothing connects it to either of them."
    },
    {
      "show": ["Checkout", "PaymentProcessor", "StripeAdapter", "StripeClient"],
      "focus": ["StripeAdapter", "StripeAdapter->PaymentProcessor"],
      "caption": "The adapter implements the target, so Checkout accepts it like any other PaymentProcessor."
    },
    {
      "focus": ["StripeAdapter->StripeClient"],
      "caption": "It also holds the adaptee in a field and forwards each call, translated. Holding the adaptee instead of extending it makes this an object adapter."
    }
  ]
}
```

No arrow joins `Checkout` to `StripeClient`. The adapter is the only box touching both sides, which is why it's the only class you edit when Stripe's library changes.

## Object adapter or class adapter

There are two ways to build an adapter. Ours holds its adaptee in a field, which makes it an object adapter. A class adapter extends the adaptee instead, inheriting `charge` and calling it on itself. The third tab is a shortcut for one-method targets. Read the notes on each:

```code-compare
{
  "title": "Extend the adaptee, or hold one",
  "panes": [
    {
      "label": "Class adapter",
      "tone": "neutral",
      "code": [
        "class StripeAdapter extends StripeClient implements PaymentProcessor {",
        "    @Override",
        "    public boolean pay(long cents) {",
        "        try {",
        "            return charge(cents, \"usd\").status().equals(\"succeeded\");",
        "        } catch (DeclinedException e) {",
        "            return false;",
        "        }",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 1, "text": "It is a StripeClient. Java allows one superclass, so it adapts this class only, and can't exist at all if StripeClient is final." },
        { "line": 3, "text": "pay is not its only public method: charge and the rest of StripeClient come along, so a caller can skip the translation." },
        { "line": 5, "text": "Calls the inherited charge on itself. There is only one object." }
      ]
    },
    {
      "label": "Object adapter",
      "tone": "good",
      "code": [
        "class StripeAdapter implements PaymentProcessor {",
        "    private final StripeClient stripe;",
        "",
        "    StripeAdapter(StripeClient stripe) {",
        "        this.stripe = stripe;",
        "    }",
        "",
        "    @Override",
        "    public boolean pay(long cents) {",
        "        try {",
        "            return stripe.charge(cents, \"usd\").status().equals(\"succeeded\");",
        "        } catch (DeclinedException e) {",
        "            return false;",
        "        }",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 1, "text": "Offers only what PaymentProcessor declares. Stripe's methods stay hidden inside." },
        { "line": 4, "text": "Takes any StripeClient: one already configured, a subclass, or a fake in a test." }
      ]
    },
    {
      "label": "A lambda as the adapter",
      "tone": "good",
      "code": [
        "class Adapters {",
        "    static PaymentProcessor stripe(StripeClient client) {",
        "        return cents -> {",
        "            try {",
        "                return client.charge(cents, \"usd\").status().equals(\"succeeded\");",
        "            } catch (DeclinedException e) {",
        "                return false;",
        "            }",
        "        };",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 3, "text": "PaymentProcessor has one abstract method, so a lambda can implement it. The lambda captures client, which makes it an object adapter with no class name." }
      ]
    }
  ],
  "verdict": "All three translate the same way. An object adapter, as a class or a lambda, wraps any StripeClient and exposes only pay."
}
```

In Java the object adapter is the usual choice, for the reasons composition beat inheritance in [lesson 35](/learn/oop-java/35-composition-over-inheritance): it depends only on the adaptee's public methods, not on how the adaptee is built. The class adapter's gains are small: one object instead of two, and the chance to override the adaptee's protected methods. The class adapter comes from the Gang of Four's C++ examples, where a class can inherit from several classes at once.

## Two adapters in the JDK

The JDK has adapters of its own, and two come up in interviews.

`Arrays.asList` adapts an array to the `List` interface. It copies nothing: it returns a small list class, private to `Arrays`, that keeps a reference to your array and answers every `List` call by reading or writing that array. Watch what sorting the list does to the array:

```java title="AsList.java"
import java.util.*;

public class AsList {
    public static void main(String[] args) {
        String[] dogs = {"Rex", "Bo", "Max"};
        List<String> list = Arrays.asList(dogs);
        System.out.println(list.get(0) + ", size " + list.size());

        Collections.sort(list);
        System.out.println(Arrays.toString(dogs));

        list.add("Ace");
    }
}
```

```text title="Output"
Rex, size 3
[Bo, Max, Rex]
Exception in thread "main" java.lang.UnsupportedOperationException
```

Sorting the list sorted `dogs`, because the list has no elements of its own: `get`, `set` and `size` all go straight to the array. And `add` throws, because an array can't grow, a surprise [lesson 41](/learn/oop-java/41-liskov-substitution) met from the Liskov side. An adapter can only offer what its adaptee can do.

`InputStreamReader` adapts an `InputStream`, which reads raw bytes, to `Reader`, the type for reading characters. Its translation is real work: it decodes bytes into characters using a charset, an encoding such as UTF-8. In the string below, `\u00e9` is Java's escape for é, which UTF-8 stores as two bytes:

```java title="Decode.java"
import java.io.*;
import java.nio.charset.StandardCharsets;

public class Decode {
    public static void main(String[] args) throws IOException {
        byte[] bytes = "caf\u00e9".getBytes(StandardCharsets.UTF_8);
        System.out.println("bytes: " + bytes.length);

        InputStream in = new ByteArrayInputStream(bytes);
        Reader reader = new InputStreamReader(in, StandardCharsets.UTF_8);
        int chars = 0;
        while (reader.read() != -1) {
            chars++;
        }
        System.out.println("chars: " + chars);
    }
}
```

```text title="Output"
bytes: 5
chars: 4
```

Five bytes went in and four characters came out. Code that wants text reads characters from the `Reader` and never needs to know how many bytes each one took.

## Adapter changes the interface; the other wrappers keep it

Adapter is one of four patterns that wrap objects, and interviewers like to ask how they differ. The quickest test is the interface the wrapper offers: only an adapter offers a different one from the object it wraps.

| Pattern | The interface it offers | Why it wraps |
| --- | --- | --- |
| Adapter | a different one from the object inside | so the object fits code that expects that interface |
| Decorator | the same one | to add behaviour |
| Proxy | the same one | to control access: create late, check rights, log |
| Facade | a new, simpler one over many objects | to hide a whole subsystem behind one front door |

[Lesson 52](/learn/oop-java/52-facade-and-the-wrappers) compares all four side by side.

## Common mistakes

Each of these catches people who know the definition but haven't used an adapter.

```predict-output
{
  "title": "Arrays.asList does not copy",
  "code": [
    "String[] dogs = {\"Rex\", \"Bo\", \"Max\"};",
    "List<String> list = Arrays.asList(dogs);",
    "dogs[0] = \"Ace\";",
    "System.out.println(list);"
  ],
  "options": ["[Rex, Bo, Max]", "[Ace, Bo, Max]", "UnsupportedOperationException"],
  "answer": 1,
  "output": ["[Ace, Bo, Max]"],
  "why": "The list adapts the array; it isn't a copy of it. Its get reads the array, so a write to the array shows through the list, and a set on the list changes the array."
}
```

```predict-output
{
  "title": "An int array through Arrays.asList",
  "code": [
    "int[] numbers = {3, 1, 2};",
    "Integer[] boxed = {3, 1, 2};",
    "System.out.println(Arrays.asList(numbers).size());",
    "System.out.println(Arrays.asList(boxed).size());"
  ],
  "options": ["3, then 3", "1, then 3", "Compile error: asList needs objects"],
  "answer": 1,
  "output": ["1", "3"],
  "why": "asList adapts an array of objects. An int[] holds no objects, but it is one, so the list gets a single element: the whole array. Integer[] holds objects, so it adapts as expected."
}
```

```predict-output
{
  "title": "A class adapter with a log method of its own",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) { new StripeAdapter().pay(500); }",
    "}",
    "",
    "class StripeClient {",
    "    public void charge(long cents, String currency) {",
    "        log(\"charged \" + cents + \" \" + currency);",
    "    }",
    "    protected void log(String text) { System.out.println(\"stripe: \" + text); }",
    "}",
    "",
    "class StripeAdapter extends StripeClient implements PaymentProcessor {",
    "    public boolean pay(long cents) {",
    "        log(\"paying \" + cents);",
    "        charge(cents, \"usd\");",
    "        return true;",
    "    }",
    "    protected void log(String text) { System.out.println(\"shop: \" + text); }",
    "}"
  ],
  "options": [
    "shop: paying 500, then stripe: charged 500 usd",
    "shop: paying 500, then shop: charged 500 usd",
    "Compile error: log is declared twice"
  ],
  "answer": 1,
  "output": ["shop: paying 500", "shop: charged 500 usd"],
  "why": "The adapter is a StripeClient, so its log overrides the library's, and the library's own call to log runs the shop's version. An object adapter doesn't extend StripeClient, so it can't override the library's methods."
}
```

## In the interview

### "What is the Adapter pattern?"

Adapter makes an existing class usable through an interface it wasn't written for. Say my `Checkout` depends on a `PaymentProcessor` interface with `pay(cents)`, but Stripe's library offers `charge(cents, currency)`, returns a `Charge` and throws its own exception. I can't edit the library and don't want `Checkout` to know Stripe, so I write a `StripeAdapter` that implements `PaymentProcessor`, holds a `StripeClient` and translates each call: the name, the arguments, the result and the errors. `Checkout` never changes, and a new provider is a new adapter.

**Next they ask:** "Where is it in the JDK?" `Arrays.asList` adapts an array to `List`, and `InputStreamReader` adapts a byte `InputStream` to a character `Reader`.

### "Class adapter vs object adapter?"

An object adapter implements the target interface and holds the adaptee in a field. A class adapter extends the adaptee and implements the target, so it is itself an adaptee. In Java I use the object adapter. A class adapter is tied to the one class it extends, can't adapt a final class, and exposes all the adaptee's public methods to callers. An object adapter wraps any instance, including a subclass or a test fake. The class adapter only saves one object and can override protected methods.

**Next they ask:** "How is that different from a Decorator?" Both wrap an object, but a decorator offers the same interface as the object inside and adds behaviour, while an adapter offers a different interface so the object can be used at all.

## Key takeaways

- An adapter implements the interface your code expects, wraps an existing object, and translates each call into one that object understands.
- The translation covers the method name, the arguments, the result and the errors, so neither the client nor the adaptee has to change.
- An object adapter holds the adaptee in a field and a class adapter extends it; in Java the object adapter is the usual choice, because it wraps any instance and hides the adaptee's methods.
- `Arrays.asList` adapts an array to `List` and `InputStreamReader` adapts bytes to characters, and each can only do what its adaptee can, which is why `asList` can't grow.
- Adapter changes the interface, while Decorator and Proxy keep it, and Facade puts one simple interface over many objects.

## Test your knowledge

```lesson-check
{
  "id": "oop-49-which-pattern",
  "label": "Quick check",
  "question": "A library class does exactly the job you need, but its method names and parameters don't match the interface your code calls. Which pattern fits?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Decorator", "feedback": "No. A decorator keeps the interface of the object it wraps and adds behaviour. Here the interface itself is the problem." },
    { "id": "b", "text": "Facade", "feedback": "No. A facade simplifies a subsystem of many classes. Here one class has the wrong shape." },
    { "id": "c", "text": "Adapter", "feedback": "Correct. An adapter implements your interface and translates each call into the library's." }
  ]
}
```

```lesson-check
{
  "id": "oop-49-object-adapter",
  "label": "Quick check",
  "question": "Why is an object adapter usually preferred to a class adapter in Java?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "It can wrap any instance of the adaptee, including a subclass or a test fake, and exposes only the target's methods", "feedback": "Correct. Holding the adaptee in a field avoids every limit that extending it brings." },
    { "id": "b", "text": "A class adapter can't implement an interface while extending a class", "feedback": "No. A Java class can extend one class and implement interfaces, which is exactly how a class adapter is written." },
    { "id": "c", "text": "An object adapter runs faster because it skips a method call", "feedback": "No. It adds a call through the field. It's preferred for flexibility, not speed." }
  ]
}
```

```lesson-check
{
  "id": "oop-49-aslist-add",
  "label": "Quick check",
  "question": "Why does Arrays.asList(dogs).add(\"Ace\") throw UnsupportedOperationException?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "asList returns an unmodifiable copy of the array", "feedback": "No. It isn't a copy, and it isn't unmodifiable: set works and writes into the array." },
    { "id": "b", "text": "The list adapts the array it wraps, and an array can't grow", "feedback": "Correct. Every List call goes to the array, so the list can only do what an array can." },
    { "id": "c", "text": "add needs the list's capacity to be set first", "feedback": "No. No capacity setting would help, because the list has no storage of its own." }
  ]
}
```
