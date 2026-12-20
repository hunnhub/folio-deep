---
title: "Observer"
description: "When one object changes, it tells a list of subscribers without knowing what they are. The fan-out loop, the forgotten-listener leak, push vs pull, and why java.util.Observer was deprecated."
section: "Design Patterns"
order: 55
---

A trading app shows the price of ACME stock. Each time a new price arrives, the price screen redraws, an alert fires if the price passes a limit, and a log records it. Next sprint adds charts, which users open and close while the app runs. How does the object that receives prices tell all of them, when the set keeps changing?

The first design most people write has the ticker call each one by name. The Observer pattern turns that around: whoever is interested signs up with the ticker, and the ticker tells everyone on its list. Every click handler you have handed to a button was an observer.

> [!IDEA]
> With Observer, an object keeps a list of subscribers behind one interface and calls each of them when it changes, so it never needs to know who they are or how many there are.

## A ticker that calls everyone by name

Here is that first design. `StockTicker` creates the three things that react to a price, and `setPrice` calls each one:

```java title="Bad: The ticker knows every reaction by name"
class StockTicker {
    private final PriceScreen screen = new PriceScreen();
    private final PriceAlert alert = new PriceAlert();
    private final TradeLog log = new TradeLog();

    void setPrice(long cents) {
        screen.show(cents);
        alert.check(cents);
        log.record(cents);
    }
}

class PriceScreen {
    void show(long cents) { System.out.println("Screen: " + cents); }
}

class PriceAlert {
    void check(long cents) {
        if (cents > 50_000) System.out.println("Alert: above 50000");
    }
}

class TradeLog {
    void record(long cents) { System.out.println("Log: " + cents); }
}
```

It works for today's three. Now look at what the next requests do to it:

- **Every new reaction edits the ticker.** The chart means one more field and one more line in `setPrice`, a tested method, the kind of change [lesson 40](/learn/oop-java/40-open-closed) teaches you to avoid.
- **Market code depends on screen code.** `StockTicker` can't compile without `PriceScreen`, and testing `setPrice` draws on a screen: tight coupling ([lesson 38](/learn/oop-java/38-coupling-and-cohesion)).
- **The set is fixed when the code is written.** Nobody can open a second screen, or switch the alert off, while the app runs.

What varies is who wants to hear about a price. In [lesson 44](/learn/oop-java/44-thinking-in-patterns)'s table that is "others must hear when an object changes, without it knowing who they are", a behavioral problem: it is about which object tells which.

## Subscribers sign up through one interface

The fix gives everything that wants prices one interface to implement, `PriceListener`, and gives the ticker a list of them. Anyone joins the list with `subscribe` and leaves it with `unsubscribe`, and `setPrice` calls every listener on it. Click through the files, and look at the loop in `StockTicker.setPrice`:

```java title="PriceListener.java"
public interface PriceListener {
    void onPrice(String symbol, long cents);
}
```

```java title="StockTicker.java"
import java.util.ArrayList;
import java.util.List;

public class StockTicker {
    private final String symbol;
    private final List<PriceListener> listeners = new ArrayList<>();
    private long cents;

    public StockTicker(String symbol) {
        this.symbol = symbol;
    }

    public void subscribe(PriceListener listener) {
        listeners.add(listener);
    }

    public void unsubscribe(PriceListener listener) {
        listeners.remove(listener);
    }

    public void setPrice(long cents) {
        this.cents = cents;
        for (PriceListener listener : listeners) {
            listener.onPrice(symbol, cents);
        }
    }
}
```

```java title="PriceScreen.java"
public class PriceScreen implements PriceListener {
    public void onPrice(String symbol, long cents) {
        System.out.println("Screen: " + symbol + " " + cents);
    }
}
```

```java title="PriceAlert.java"
public class PriceAlert implements PriceListener {
    private final long limit;

    public PriceAlert(long limit) {
        this.limit = limit;
    }

    public void onPrice(String symbol, long cents) {
        if (cents > limit) {
            System.out.println("Alert: " + symbol + " is above " + limit);
        }
    }
}
```

```java title="TradeLog.java"
public class TradeLog implements PriceListener {
    private int entries;

    public void onPrice(String symbol, long cents) {
        entries++;
        System.out.println("Log #" + entries + ": " + symbol + " " + cents);
    }
}
```

```java title="Market.java"
public class Market {
    public static void main(String[] args) {
        StockTicker acme = new StockTicker("ACME");
        PriceListener screen = new PriceScreen();
        PriceListener alert = new PriceAlert(50_000);
        PriceListener log = new TradeLog();

        acme.subscribe(screen);
        acme.subscribe(alert);
        acme.subscribe(log);
        acme.setPrice(51_000);

        System.out.println("(the alert unsubscribes)");
        acme.unsubscribe(alert);
        acme.setPrice(52_000);
    }
}
```

```text title="Output"
Screen: ACME 51000
Alert: ACME is above 50000
Log #1: ACME 51000
(the alert unsubscribes)
Screen: ACME 52000
Log #2: ACME 52000
```

`setPrice` stores the new price, then calls `onPrice` on each listener in its list without asking which class it is; Java runs the right `onPrice` for each object ([lesson 19](/learn/oop-java/19-static-and-dynamic-type)). The second price is above the limit too, yet no alert prints, because the alert has left the list.

The pattern names these parts. The watched object is the **subject** (also called the observable or publisher), here `StockTicker`. The objects that react are **observers** (also called listeners or subscribers), and `PriceListener` is the observer interface. `StockTicker` mentions only that interface, so it compiles and can be tested without a screen, and next sprint's chart is one new class plus one `subscribe` call.

## One price change fans out to every listener

Here is the same `main` drawn as calls between objects. Step through it and count the arrows that leave the ticker for each price:

```sequence-view
{
  "title": "acme.setPrice() fans out, then one listener leaves",
  "participants": [
    { "id": "main", "label": ":Market" },
    { "id": "acme", "label": "acme:StockTicker" },
    { "id": "screen", "label": ":PriceScreen" },
    { "id": "alert", "label": ":PriceAlert" },
    { "id": "log", "label": ":TradeLog" }
  ],
  "steps": [
    { "messages": [{ "from": "main", "to": "acme", "label": "setPrice(51000)" }], "caption": "main sets a new price. The ticker stores it, then walks its list of listeners." },
    {
      "messages": [
        { "from": "acme", "to": "screen", "label": "onPrice(\"ACME\", 51000)" },
        { "from": "acme", "to": "alert", "label": "onPrice(\"ACME\", 51000)" },
        { "from": "acme", "to": "log", "label": "onPrice(\"ACME\", 51000)" }
      ],
      "caption": "One change, three calls, in the order the listeners subscribed. To the ticker, each one is just a PriceListener."
    },
    { "messages": [{ "from": "acme", "to": "main", "label": "returns", "return": true }], "caption": "setPrice returns only after the last listener has returned. All three calls ran one after another, on main's thread." },
    { "messages": [{ "from": "main", "to": "acme", "label": "unsubscribe(alert)" }], "caption": "The alert leaves the list. Nothing else in the ticker changes, and the other listeners never notice." },
    { "messages": [{ "from": "main", "to": "acme", "label": "setPrice(52000)" }], "caption": "A second price, also above the alert's limit." },
    {
      "messages": [
        { "from": "acme", "to": "screen", "label": "onPrice(\"ACME\", 52000)" },
        { "from": "acme", "to": "log", "label": "onPrice(\"ACME\", 52000)" }
      ],
      "caption": "The loop now meets two listeners. The alert gets no call at all, so it cannot fire."
    }
  ]
}
```

The fan-out is a for-each loop making ordinary method calls, one after another, on the caller's thread. That is a synchronous notification, and it has two consequences. A slow listener, such as one that writes to a database, makes `setPrice` slow for its caller and delays every listener after it. And a listener that throws ends the loop, so the ones after it never hear the price (the first card under Common mistakes shows it).

## A listener that never leaves keeps its screen alive

Listeners come and go. A chart subscribes when the user opens it, so it has to unsubscribe when the user closes it. Here is a chart that forgets. `StockTicker` keeps the same list and loop, plus a `subscriberCount()` method; look at `close()` in `ChartScreen.java`:

```java title="PriceListener.java"
public interface PriceListener {
    void onPrice(String symbol, long cents);
}
```

```java title="StockTicker.java"
import java.util.ArrayList;
import java.util.List;

public class StockTicker {
    private final String symbol;
    private final List<PriceListener> listeners = new ArrayList<>();

    public StockTicker(String symbol) {
        this.symbol = symbol;
    }

    public void subscribe(PriceListener listener) {
        listeners.add(listener);
    }

    public void unsubscribe(PriceListener listener) {
        listeners.remove(listener);
    }

    public int subscriberCount() {
        return listeners.size();
    }

    public void setPrice(long cents) {
        for (PriceListener listener : listeners) {
            listener.onPrice(symbol, cents);
        }
    }
}
```

```java title="ChartScreen.java"
public class ChartScreen implements PriceListener {
    static int closedRedraws;

    private final StockTicker ticker;
    private final long[] history = new long[10_000];   // about 80 KB
    private boolean open;

    public ChartScreen(StockTicker ticker) {
        this.ticker = ticker;
    }

    public void open() {
        open = true;
        ticker.subscribe(this);
    }

    public void close() {
        open = false;               // forgets to unsubscribe
    }

    public void onPrice(String symbol, long cents) {
        if (!open) closedRedraws++;
    }
}
```

```java title="Screens.java"
public class Screens {
    public static void main(String[] args) {
        StockTicker acme = new StockTicker("ACME");
        for (int i = 0; i < 1_000; i++) {
            ChartScreen chart = new ChartScreen(acme);
            chart.open();
            chart.close();
        }
        System.out.println("Subscribers: " + acme.subscriberCount());

        acme.setPrice(51_000);
        System.out.println("Closed charts redrawn: " + ChartScreen.closedRedraws);
    }
}
```

```text title="Output"
Subscribers: 1000
Closed charts redrawn: 1000
```

Every chart was closed, yet the ticker's list still holds all 1,000, and one price change made each one do its update work. [Lesson 09](/learn/oop-java/09-object-lifetime-and-gc) explained why the garbage collector can't help: a Java leak is an object the program will never use again that is still reachable. The ticker lives as long as the app, its list reaches every chart, and each chart keeps its 80 KB `history`, so these thousand charts hold about 80 MB. This is the lapsed listener problem; [lesson 32](/learn/oop-java/32-nested-and-inner-classes) showed it through an inner class.

The fix is one rule: whatever subscribes also unsubscribes.

```java title="Good: Closing the chart takes it off the list"
public void close() {
    open = false;
    ticker.unsubscribe(this);
}
```

Now each `close()` removes its own entry. Once the loop moves on, nothing reaches that chart any more, so it is garbage, history and all.

## One generic listener for every kind of event

`PriceListener` and the list code in `StockTicker` work only for prices. An order service needs the same list and loop for orders, and a news feed for headlines. Generics ([lesson 36](/learn/oop-java/36-generics-and-invariance)) let you write both once, for any event type `E`. Click through the tabs; `StockTicker` now hands its listeners to a `Subscribers<PriceChanged>`:

```java title="Listener.java"
@FunctionalInterface
public interface Listener<E> {
    void on(E event);
}
```

```java title="Subscribers.java"
import java.util.ArrayList;
import java.util.List;

public class Subscribers<E> {
    private final List<Listener<E>> listeners = new ArrayList<>();

    public void add(Listener<E> listener) {
        listeners.add(listener);
    }

    public void remove(Listener<E> listener) {
        listeners.remove(listener);
    }

    public void publish(E event) {
        for (Listener<E> listener : listeners) {
            listener.on(event);
        }
    }
}
```

```java title="PriceChanged.java"
public record PriceChanged(String symbol, long oldCents, long newCents) {}
```

```java title="StockTicker.java"
public class StockTicker {
    private final String symbol;
    private final Subscribers<PriceChanged> subscribers = new Subscribers<>();
    private long cents;

    public StockTicker(String symbol, long cents) {
        this.symbol = symbol;
        this.cents = cents;
    }

    public long price() {
        return cents;
    }

    public void subscribe(Listener<PriceChanged> listener) {
        subscribers.add(listener);
    }

    public void unsubscribe(Listener<PriceChanged> listener) {
        subscribers.remove(listener);
    }

    public void setPrice(long newCents) {
        PriceChanged change = new PriceChanged(symbol, cents, newCents);
        cents = newCents;
        subscribers.publish(change);
    }
}
```

```java title="Feed.java"
public class Feed {
    public static void main(String[] args) {
        StockTicker acme = new StockTicker("ACME", 50_000);
        acme.subscribe(e -> System.out.println("Screen: " + e.newCents()));
        acme.subscribe(e -> {
            long move = e.newCents() - e.oldCents();
            System.out.println("Chart: moved " + move);
        });
        acme.setPrice(51_000);
        acme.setPrice(50_500);

        Subscribers<String> news = new Subscribers<>();
        news.add(System.out::println);
        news.publish("ACME opens a new factory");
    }
}
```

```text title="Output"
Screen: 51000
Chart: moved 1000
Screen: 50500
Chart: moved -500
ACME opens a new factory
```

`Subscribers<E>` holds the list and the loop once, and the compiler checks the types: a `Subscribers<String>` accepts only listeners of strings. `Listener<E>` has one abstract method, so a listener can be a lambda, here `e -> ...`, or a method reference ([lesson 33](/learn/oop-java/33-lambdas-and-functional-interfaces)). It has the shape of the JDK's `Consumer<E>`, which would work too; a named interface says what it is for.

The event is now one `PriceChanged` record ([lesson 29](/learn/oop-java/29-records)). It carries the old price too, so the chart can say how far the price moved, and a field added to the record later reaches every listener without changing any method signature.

## Push the data, or let listeners pull it

So far the ticker has sent the data with every call. That is the **push** model. In the **pull** model the subject sends only "I changed", with a reference to itself, and each observer asks it for what it needs. Compare the one method a screen implements in each model:

```code-compare
{
  "title": "The same screen, pushed to and pulling",
  "panes": [
    {
      "label": "Push: data in the call",
      "tone": "neutral",
      "code": [
        "// from PriceListener: the data arrives",
        "public void onPrice(String symbol, long cents) {",
        "    System.out.println(\"Screen: \" + cents);",
        "}"
      ],
      "notes": [
        { "line": 2, "text": "Everything the screen needs arrives as arguments, so a test can call onPrice with two plain values." }
      ]
    },
    {
      "label": "Pull: the listener asks",
      "tone": "neutral",
      "code": [
        "// from TickerListener: only the source",
        "public void changed(StockTicker ticker) {",
        "    long cents = ticker.price();",
        "    System.out.println(\"Screen: \" + cents);",
        "}"
      ],
      "notes": [
        { "line": 2, "text": "The call says that something changed, not what." },
        { "line": 3, "text": "The listener fetches only what it needs, but now depends on StockTicker itself." }
      ]
    }
  ],
  "verdict": "Push keeps listeners independent of the subject; pull lets each take only what it needs. An event object, like PriceChanged, is the usual middle way."
}
```

The catch with pull is timing: a listener reads the price as it is when it asks, which may already be newer than the change it was told about. The catch with push is that the subject decides what everyone gets. Pushing one event object helps with both: it holds the values of that one change, and it can carry everything a listener might need, which is why the JDK's `java.beans.PropertyChangeEvent` carries the source, the property's name, and its old and new values.

## Why java.util.Observer was deprecated

Java 1.0 shipped its own Observer: a class, `java.util.Observable`, with the list built in, and an interface, `java.util.Observer`, with one method, `update(Observable source, Object arg)`. Java 9 deprecated both. Here is the ticker written with them; compare the output's order with the order of `addObserver`:

```java title="OldTicker.java"
public class OldTicker {
    public static void main(String[] args) {
        ObservableTicker acme = new ObservableTicker();
        acme.addObserver(new PriceObserver("Screen"));
        acme.addObserver(new PriceObserver("Alert"));
        acme.addObserver(new PriceObserver("Log"));
        acme.setPrice(51_000);
    }
}
```

```java title="ObservableTicker.java"
import java.util.Observable;

public class ObservableTicker extends Observable {
    public void setPrice(long cents) {
        setChanged();
        notifyObservers(cents);
    }
}
```

```java title="PriceObserver.java"
import java.util.Observable;
import java.util.Observer;

public class PriceObserver implements Observer {
    private final String name;

    public PriceObserver(String name) {
        this.name = name;
    }

    public void update(Observable source, Object arg) {
        long cents = (Long) arg;
        System.out.println(name + ": " + cents);
    }
}
```

```text title="Output"
Log: 51000
Alert: 51000
Screen: 51000
```

The observers were added as Screen, Alert, Log and called in reverse: the documentation leaves the order unspecified, and the JDK's own loop runs from the newest observer to the oldest. The other problems:

- **`Observable` is a class, not an interface.** To get the list, `ObservableTicker` must extend it, using up its only superclass. And `setChanged()` is protected, so only a subclass can call it: you can't keep an `Observable` in a field and use it by composition ([lesson 35](/learn/oop-java/35-composition-over-inheritance)).
- **The data is an `Object`.** Every observer casts `arg`, as `(Long) arg` does here, and a wrong cast fails only at run time. Java 1.0 had no generics.
- **Every change takes two calls.** `notifyObservers` does nothing unless `setChanged()` came first, and nothing warns you when it didn't.

The deprecation note points to `java.beans` for property-change events, `java.util.concurrent` for messages between threads, and the `Flow` API for streams of events delivered asynchronously. In everyday code, a small typed interface like `Listener<E>` took its place.

## Observer is not quite publish-subscribe

The Gang of Four listed publish-subscribe as another name for Observer, but today the term usually means a design with a broker in the middle: a separate server that receives messages under a named topic and passes each one to that topic's subscribers.

| | Observer | Publish-subscribe |
| --- | --- | --- |
| Who knows whom | the subject holds its observers and calls them | each side knows only a broker and a topic |
| How a message travels | a method call, inside one program | through the broker, often to other machines |
| When it arrives | before `setPrice` returns | usually later; the publisher moves on |
| Examples | `PropertyChangeListener`, a button's click listener | Kafka, RabbitMQ, Redis pub/sub |

An in-process event bus, such as Guava's `EventBus`, sits in between: one program, but senders and receivers meet only through the bus.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "One listener throws",
  "code": [
    "StockTicker acme = new StockTicker(\"ACME\", 50_000);",
    "acme.subscribe(e -> System.out.println(\"Screen: \" + e.newCents()));",
    "acme.subscribe(e -> { throw new IllegalStateException(\"chart crashed\"); });",
    "acme.subscribe(e -> System.out.println(\"Log: \" + e.newCents()));",
    "acme.setPrice(51_000);"
  ],
  "options": [
    "Screen and Log print, and the exception is lost",
    "Screen prints, then the exception, and Log never runs",
    "The exception is thrown before anything prints"
  ],
  "answer": 1,
  "output": ["Screen: 51000"],
  "error": "IllegalStateException: chart crashed",
  "why": "Notification is a plain loop on the caller's thread. The exception leaves the loop and setPrice, so later listeners never hear. Catch exceptions around each call if one failure must not silence the rest."
}
```

```predict-output
{
  "title": "An alert that unsubscribes itself",
  "code": [
    "StockTicker acme = new StockTicker(\"ACME\", 50_000);",
    "acme.subscribe(new Listener<PriceChanged>() {",
    "    public void on(PriceChanged e) {",
    "        System.out.println(\"One-time alert: \" + e.newCents());",
    "        acme.unsubscribe(this);",
    "    }",
    "});",
    "acme.subscribe(e -> System.out.println(\"Screen: \" + e.newCents()));",
    "acme.subscribe(e -> System.out.println(\"Log: \" + e.newCents()));",
    "acme.setPrice(51_000);"
  ],
  "options": [
    "One-time alert, Screen, then Log",
    "One-time alert, then a ConcurrentModificationException",
    "Screen, then Log"
  ],
  "answer": 1,
  "output": ["One-time alert: 51000"],
  "error": "ConcurrentModificationException",
  "why": "The for-each loop's iterator sees that the list changed under it and throws on its next step. Loop over a copy, or keep listeners in a CopyOnWriteArrayList, whose loops read a snapshot."
}
```

```predict-output
{
  "title": "Unsubscribing with a lambda that looks the same",
  "code": [
    "StockTicker acme = new StockTicker(\"ACME\", 50_000);",
    "acme.subscribe(e -> System.out.println(\"Screen: \" + e.newCents()));",
    "acme.unsubscribe(e -> System.out.println(\"Screen: \" + e.newCents()));",
    "acme.setPrice(51_000);"
  ],
  "options": ["Nothing", "Screen: 51000", "Compile error"],
  "answer": 1,
  "output": ["Screen: 51000"],
  "why": "Each lambda expression builds its own object, and remove compares with equals, which for a lambda is identity. Keep the listener in a variable and unsubscribe that same object."
}
```

```predict-output
{
  "title": "java.util.Observable without setChanged()",
  "code": [
    "import java.util.Observable;",
    "import java.util.Observer;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        QuietTicker acme = new QuietTicker();",
    "        acme.addObserver(new PriceObserver(\"Screen\"));",
    "        acme.setPrice(51_000);",
    "        System.out.println(\"Observers: \" + acme.countObservers());",
    "    }",
    "}",
    "",
    "class QuietTicker extends Observable {",
    "    void setPrice(long cents) {",
    "        notifyObservers(cents);",
    "    }",
    "}"
  ],
  "options": ["Screen: 51000, then Observers: 1", "Observers: 1", "Compile error: setChanged() is missing"],
  "answer": 1,
  "output": ["Observers: 1"],
  "why": "notifyObservers returns at once unless setChanged() was called since the last notification. The observer is registered but never called, and neither the compiler nor the run warns you."
}
```

## In the interview

### "Explain the Observer pattern."

Observer lets an object, the subject, notify a list of observers when it changes, without knowing what they are. The observers implement one interface, such as `PriceListener.onPrice(symbol, cents)`, and the subject has `subscribe`, `unsubscribe` and a loop that calls every observer after each change. A `StockTicker` can then feed a screen, an alert and a log, and a new chart is one new class, so the ticker is never edited. Notification is synchronous, and every observer must unsubscribe, or the subject's list keeps it alive.

**Next they ask:** "Push or pull?" Push sends the data with the call, so observers needn't know the subject; pull sends only the subject, and each observer asks it for what it needs.

### "Observer vs pub-sub?"

In Observer the subject holds direct references to its observers and calls them itself, inside one program, before its own method returns. In publish-subscribe, publishers and subscribers don't know each other: a publisher sends a message to a topic on a broker such as Kafka, and every subscriber of that topic receives it, usually later and often on another machine. Observer ties the subject to an observer interface; pub-sub decouples both sides through the broker, at the cost of running one more system and handling late or repeated messages.

> [!INTERVIEW]
> In design rounds, Observer is the answer whenever a requirement says "notify": a parking lot's display board, an auction's bidders, a stock watchlist. Name the subject, the observer interface and what the event carries.

## Key takeaways

- Observer lets a subject notify a list of observers through one interface, without knowing what they are or how many.
- A new reaction is a new class and one `subscribe` call; the subject is never reopened.
- Notification is a plain loop of calls: synchronous, in list order, and one throwing observer stops the rest.
- Every `subscribe` needs a matching `unsubscribe`, or the subject's list keeps closed screens alive: the lapsed listener leak.
- Push sends the data with each call, pull lets observers ask the subject, and an event record is the usual middle way.
- `java.util.Observable` was deprecated in Java 9: you must extend it, it passes an untyped `Object`, it needs `setChanged()`, and its order is unspecified.

## Test your knowledge

```lesson-check
{
  "id": "oop-55-lapsed-listener",
  "label": "Quick check",
  "question": "A chart subscribes to a ticker that lives as long as the app. The chart is closed without unsubscribing, and no variable points at it any more. What happens to it?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "The garbage collector frees it, because no variable points at it", "feedback": "No. The collector follows every path from a root, and the ticker's list is still a path to the chart." },
    { "id": "b", "text": "It stays in memory and keeps being called on every price change", "feedback": "Correct. The ticker's list keeps it reachable, so it leaks and still does work, until something unsubscribes it." },
    { "id": "c", "text": "The ticker drops it the next time it notifies", "feedback": "No. The ticker has no idea the chart was closed. It calls everything in its list." }
  ]
}
```

```lesson-check
{
  "id": "oop-55-push-or-pull",
  "label": "Quick check",
  "question": "Which listener method uses the pull model?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "void onPrice(String symbol, long cents)", "feedback": "No. The data arrives in the call, which is push." },
    { "id": "b", "text": "void on(PriceChanged change)", "feedback": "No. An event object is still pushed: the subject decides what it carries and sends it." },
    { "id": "c", "text": "void changed(StockTicker ticker), which then calls ticker.price()", "feedback": "Correct. Only the source is sent, and the listener asks it for the data it needs." }
  ]
}
```

```lesson-check
{
  "id": "oop-55-vs-pubsub",
  "label": "Quick check",
  "question": "What most separates publish-subscribe from Observer?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "A broker sits between the two sides, so publishers and subscribers never reference each other", "feedback": "Correct. In Observer the subject holds its observers and calls them directly." },
    { "id": "b", "text": "Observer allows only one subscriber per subject", "feedback": "No. The ticker in this lesson notified three listeners at once." },
    { "id": "c", "text": "Pub-sub subscribers implement an interface, and observers don't", "feedback": "No. Observers implement the observer interface; that is how the subject can call them without knowing their classes." }
  ]
}
```
