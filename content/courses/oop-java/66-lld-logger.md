---
title: "Logger"
description: "A logger designed in full: levels, named loggers, a chain of handlers that routes each line, console and file appenders, why it isn't a Singleton, and where async logging and JSON fit."
section: "LLD Interviews"
order: 66
---

Every service you will work on logs, and every logging call looks the same: `log.warn("card declined")`. What happens next is the design question. On a laptop the line should show up in the terminal. In production it should also land in a file someone reads after an outage. In a test it should go nowhere, or into a list the test can check. And when payments start failing, someone wants the payment code's debug lines switched on without drowning in everybody else's.

Interviewers ask "design a logger" because the answer most people write first, a Singleton with a `println` inside, can do none of that. The new pressure here is configuration: which lines are kept and where they go must be decided at startup, not written into the classes that log. The steps are the five from [lesson 61](/learn/oop-java/61-the-lld-interview).

> [!IDEA]
> A log call passes two filters, the logger's threshold and then each handler's minimum level, and where a line ends up is a strategy, so what gets logged and where is configuration, not code.

## Requirements

Ask first. Each answer below decides a piece of the design, and the third one decides the most. One word needs defining before you start: a line's level says how serious it is. DEBUG is detail only someone chasing a bug wants, INFO a normal event such as an order placed, WARN something wrong but handled, and ERROR a failure.

| Ask | Assume | What it decides |
| --- | --- | --- |
| Which levels? | DEBUG, INFO, WARN and ERROR, least severe first | an enum whose order is the severity |
| Where do lines go? | the console and a file; a log service later | an `Appender` interface |
| Does every destination get every line? | no: the console shows all, the file keeps WARN and up | a minimum level per destination |
| Can one part of the app log more than the rest? | yes: payment at DEBUG while a bug is chased, the rest at INFO | named loggers, each with a threshold |
| What is on a line? | the time, level, logger name and message | a record, and a clock to read |
| Do many threads log at once? | yes, a web server logs from every request | lines in one file must not mix |
| Must a log call return quickly? | not for now | writes happen on the caller's thread |

In scope:

- Log at four levels through named loggers, each with its own threshold.
- Send each line to every destination whose minimum level it meets: the console and a file.
- Set all of that up in one place, at startup.

Out of scope: rotating files, sending logs over the network, and reading the setup from a configuration file. Writing in the background and custom formats are the follow-ups at the end.

> [!INTERVIEW]
> Ask "does every destination get every line?" early. A yes means one level for the whole logger; a no is what brings in the handler chain.

## The model

The nouns in those answers are level, logger, line, destination, console and file. The verbs are log, keep or drop, format and write. Each noun gets the kind of type that fits it, as in [lesson 62](/learn/oop-java/62-lld-parking-lot):

- **`Level` is an enum**, declared least severe first, so `compareTo` follows severity and `atLeast` reads like the rule: is WARN at least INFO?
- **`LogRecord` is a record.** It is one fact (when, how severe, which logger, what was said), and several handlers read the same record, so nothing may change it after it's made.
- **`Logger` is a class** holding its name, its threshold (the lowest level it keeps), a clock and the first handler. Its job is to drop what is below its threshold and turn the rest into records.
- **`Handler` is a link in a chain**, the shape from [lesson 59](/learn/oop-java/59-chain-of-responsibility): a minimum level (the lowest it writes), a destination and the next handler. Every record goes past every handler, and each one writes the records at or above its minimum.
- **`Appender` is an interface**, because destinations are what keeps changing: a console, a file, later a log service or a test's list. That's the Strategy pattern ([lesson 54](/learn/oop-java/54-strategy)). An appender receives a finished line, not a record, so all it has to know is how to move text.
- **`LogManager` owns the setup.** It is built once at startup and hands out loggers by name, all sharing one chain and one clock.

Why isn't each destination its own handler class, a `ConsoleHandler` and a `FileHandler`? Because a handler and an appender answer different questions. A handler asks "do I want this record?", and an appender asks "where does the line go?". Kept apart, one `Handler` class serves every destination, and an appender, with its single method, can even be a lambda: a test passes `lines::add` and collects every line in a list.

Step through the class diagram as it grows:

```class-diagram
{
  "title": "Logger: two filters, a chain of handlers, destinations as strategies",
  "types": [
    { "name": "Checkout", "at": [1, 0], "members": ["- log : Logger", "+ place(int, long) : void"] },
    { "name": "LogManager", "at": [0, 1], "members": ["- clock : Clock", "- chain : Handler", "- levels : Map<String, Level>", "- loggers : Map<String, Logger>", "+ get(String name) : Logger"] },
    { "name": "Logger", "at": [1, 1], "members": ["- name : String", "- threshold : Level", "- clock : Clock", "- chain : Handler", "+ isEnabled(Level) : boolean", "+ log(Level, String) : void", "+ info(String) : void"] },
    { "name": "LogRecord", "kind": "record", "at": [2, 1], "members": ["- time : LocalTime", "- level : Level", "- logger : String", "- message : String"] },
    { "name": "Level", "kind": "enum", "at": [3, 1], "members": ["DEBUG, INFO, WARN, ERROR", "+ atLeast(Level) : boolean"] },
    { "name": "Handler", "at": [1, 2], "members": ["- minimum : Level", "- appender : Appender", "- next : Handler", "+ setNext(Handler) : Handler", "+ handle(LogRecord) : void"] },
    { "name": "Appender", "kind": "interface", "at": [2, 2], "members": ["+ append(String line) : void"] },
    { "name": "ConsoleAppender", "at": [2, 3], "members": ["+ append(String line) : void"] },
    { "name": "FileAppender", "at": [3, 3], "members": ["- file : Path", "+ append(String line) : void"] }
  ],
  "relations": [
    { "from": "Checkout", "to": "Logger", "type": "association", "label": "log" },
    { "from": "LogManager", "to": "Logger", "type": "association", "label": "loggers", "ends": ["1", "*"] },
    { "from": "Logger", "to": "LogRecord", "type": "dependency", "label": "creates" },
    { "from": "LogRecord", "to": "Level", "type": "association", "label": "level" },
    { "from": "Logger", "to": "Handler", "type": "association", "label": "chain" },
    { "from": "Handler", "to": "Appender", "type": "association", "label": "appender" },
    { "from": "ConsoleAppender", "to": "Appender", "type": "implements" },
    { "from": "FileAppender", "to": "Appender", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["Logger", "LogRecord", "Level"],
      "caption": "A log call becomes a LogRecord, one fact that never changes. Level is an enum declared least severe first, so its order is the severity."
    },
    {
      "show": ["Logger", "LogRecord", "Level", "Handler"],
      "focus": ["Handler", "Logger->Handler"],
      "caption": "The logger holds only the first Handler. Each handler has a minimum level and a next field, the chain from lesson 59."
    },
    {
      "show": ["Logger", "LogRecord", "Level", "Handler", "Appender", "ConsoleAppender", "FileAppender"],
      "focus": ["Appender", "Handler->Appender", "ConsoleAppender->Appender", "FileAppender->Appender"],
      "caption": "Where a line goes is a strategy. A handler holds an Appender and never names the console or a file."
    },
    {
      "show": ["Checkout", "LogManager", "Logger", "LogRecord", "Level", "Handler", "Appender", "ConsoleAppender", "FileAppender"],
      "focus": ["LogManager", "LogManager->Logger", "Checkout->Logger"],
      "caption": "LogManager, built once at startup, makes one logger per name, all sharing the chain and clock. Checkout is handed its logger."
    }
  ]
}
```

Notice that no arrow runs from `Logger` to a console or a file. A logger knows one handler, the head of the chain, and everything after that is setup.

## The key flow

Follow `Checkout`'s logger, whose threshold is INFO, through the chain the shop builds: a console handler with minimum DEBUG, then a file handler with minimum WARN. Step through two calls, and watch where each one stops:

```sequence-view
{
  "title": "Checkout logs at DEBUG, then at INFO",
  "participants": [
    { "id": "checkout", "label": ":Checkout" },
    { "id": "logger", "label": "checkout:Logger" },
    { "id": "console", "label": "console:Handler" },
    { "id": "out", "label": ":ConsoleAppender" },
    { "id": "file", "label": "file:Handler" }
  ],
  "steps": [
    {
      "messages": [{ "from": "checkout", "to": "logger", "label": "debug(\"order 1001: ...\")" }],
      "caption": "This logger's threshold is INFO, so debug returns at once. No record is built, and no handler hears about it."
    },
    {
      "messages": [
        { "from": "checkout", "to": "logger", "label": "info(\"order 1001 placed\")" },
        { "from": "logger", "to": "logger", "label": "new LogRecord(...)" }
      ],
      "caption": "INFO passes. The logger builds one record: the time from its clock, the level, its own name and the message."
    },
    {
      "messages": [{ "from": "logger", "to": "console", "label": "handle(record)" }],
      "caption": "The logger holds only the first link, so it never learns which destinations exist or which of them will write."
    },
    {
      "messages": [{ "from": "console", "to": "out", "label": "append(line)" }],
      "caption": "INFO is at least the console's minimum, DEBUG, so the handler formats the record and hands the line to its appender, which prints it."
    },
    {
      "messages": [{ "from": "console", "to": "file", "label": "handle(record)" }],
      "caption": "Written or not, the record moves on. INFO is below the file's minimum, WARN, so it writes nothing, and its null next ends the chain."
    }
  ]
}
```

A WARN takes the same path, and at the file handler its check passes too, so the `FileAppender` writes the line. Every line is decided by two filters in turn: the logger's threshold, which is per source, and each handler's minimum, which is per destination.

The order inside `Logger.log` is deliberate. The threshold is checked first, so a disabled debug call costs one comparison: no clock read, no record, no trip down the chain. That matters because debug calls sit in the busiest code and are switched off almost everywhere.

## The code

Here is the whole logger, a file per type. The tabs go from the small types to `Handler`, `Logger` and `LogManager`, then two shop classes that log, then `Shop`, which builds the setup and places two orders. Spend the most time in `Handler.java` and `LogManager.java`:

```java title="Level.java"
public enum Level {
    DEBUG, INFO, WARN, ERROR; // least severe first, so compareTo orders them

    public boolean atLeast(Level other) {
        return compareTo(other) >= 0;
    }
}
```

```java title="LogRecord.java"
import java.time.LocalTime;

public record LogRecord(
        LocalTime time, Level level, String logger, String message) {

    @Override
    public String toString() { // 09:30:00 WARN  [payment] card declined
        return String.format("%tT %-5s [%s] %s", time, level, logger, message);
    }
}
```

```java title="Appender.java"
public interface Appender {
    void append(String line); // where a finished line goes
}
```

```java title="ConsoleAppender.java"
public class ConsoleAppender implements Appender {
    public void append(String line) {
        System.out.println(line);
    }
}
```

```java title="FileAppender.java"
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;

public class FileAppender implements Appender {
    private final Path file;

    public FileAppender(Path file) {
        this.file = file;
    }

    // synchronized: two threads' lines never mix in the file
    public synchronized void append(String line) {
        try {
            Files.writeString(file, line + "\n",
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
```

```java title="Handler.java"
public class Handler {
    private final Level minimum;
    private final Appender appender;
    private Handler next; // the link after this one; null at the end

    public Handler(Level minimum, Appender appender) {
        this.minimum = minimum;
        this.appender = appender;
    }

    // Links next after this one and returns it, as in lesson 59.
    public Handler setNext(Handler next) {
        this.next = next;
        return next;
    }

    public void handle(LogRecord record) {
        if (record.level().atLeast(minimum)) {
            appender.append(record.toString());
        }
        if (next != null) {
            next.handle(record); // every link sees every record
        }
    }
}
```

```java title="Logger.java"
import java.time.Clock;
import java.time.LocalTime;

public class Logger {
    private final String name;
    private final Level threshold;
    private final Clock clock;
    private final Handler chain; // the first link

    // Not public: loggers come from LogManager.get.
    Logger(String name, Level threshold, Clock clock, Handler chain) {
        this.name = name;
        this.threshold = threshold;
        this.clock = clock;
        this.chain = chain;
    }

    public boolean isEnabled(Level level) {
        return level.atLeast(threshold);
    }

    public void log(Level level, String message) {
        if (!isEnabled(level)) {
            return; // below the threshold: no record, no handlers
        }
        chain.handle(new LogRecord(LocalTime.now(clock), level, name, message));
    }

    public void debug(String message) { log(Level.DEBUG, message); }
    public void info(String message) { log(Level.INFO, message); }
    public void warn(String message) { log(Level.WARN, message); }
    public void error(String message) { log(Level.ERROR, message); }
}
```

```java title="LogManager.java"
import java.time.Clock;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class LogManager {
    private final Clock clock;
    private final Handler chain;
    private final Level defaultLevel;
    private final Map<String, Level> levels; // thresholds by logger name
    private final Map<String, Logger> loggers = new ConcurrentHashMap<>();

    public LogManager(Clock clock, Handler chain,
                      Level defaultLevel, Map<String, Level> levels) {
        this.clock = clock;
        this.chain = chain;
        this.defaultLevel = defaultLevel;
        this.levels = Map.copyOf(levels);
    }

    // One logger per name: asking twice returns the same logger.
    public Logger get(String name) {
        return loggers.computeIfAbsent(name, n -> new Logger(
                n, levels.getOrDefault(n, defaultLevel), clock, chain));
    }
}
```

```java title="Payments.java"
public class Payments {
    private final Logger log;
    private final long cardLimit; // cents

    public Payments(Logger log, long cardLimit) {
        this.log = log;
        this.cardLimit = cardLimit;
    }

    public boolean charge(int order, long cents) {
        log.debug("order " + order + ": asking the bank for " + cents + " cents");
        if (cents > cardLimit) {
            log.warn("order " + order + ": declined, over the card limit");
            return false;
        }
        return true;
    }
}
```

```java title="Checkout.java"
public class Checkout {
    private final Logger log;
    private final Payments payments;

    public Checkout(Logger log, Payments payments) { // handed in, never fetched
        this.log = log;
        this.payments = payments;
    }

    public void place(int order, long cents) {
        log.debug("order " + order + ": total " + cents + " cents");
        if (payments.charge(order, cents)) {
            log.info("order " + order + " placed");
        } else {
            log.warn("order " + order + " not placed");
        }
    }
}
```

```java title="Shop.java"
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;

public class Shop {
    public static void main(String[] args) throws Exception {
        // Startup: the one place that decides levels and destinations.
        Path file = Files.createTempFile("shop", ".log"); // in the OS temp dir
        Handler chain = new Handler(Level.DEBUG, new ConsoleAppender());
        chain.setNext(new Handler(Level.WARN, new FileAppender(file)));
        Clock clock = Clock.fixed(
                Instant.parse("2026-12-05T09:30:00Z"), ZoneOffset.UTC);
        LogManager logs = new LogManager(
                clock, chain, Level.INFO, Map.of("payment", Level.DEBUG));

        Payments payments = new Payments(logs.get("payment"), 50_000);
        Checkout checkout = new Checkout(logs.get("checkout"), payments);
        checkout.place(1001, 2_500);
        checkout.place(1002, 90_000);

        System.out.println("The log file holds:");
        Files.readAllLines(file).forEach(System.out::println);
        Files.delete(file);
    }
}
```

```text title="Output"
09:30:00 DEBUG [payment] order 1001: asking the bank for 2500 cents
09:30:00 INFO  [checkout] order 1001 placed
09:30:00 DEBUG [payment] order 1002: asking the bank for 90000 cents
09:30:00 WARN  [payment] order 1002: declined, over the card limit
09:30:00 WARN  [checkout] order 1002 not placed
The log file holds:
09:30:00 WARN  [payment] order 1002: declined, over the card limit
09:30:00 WARN  [checkout] order 1002 not placed
```

`Shop` sets the payment logger to DEBUG, and every other logger gets the default, INFO. Trace the output back to the code:

- **The DEBUG lines.** Payment's are there and checkout's aren't, though both loggers share one chain, so the difference is the loggers' thresholds. Switching on payment's debug output for a day is one entry in a map, not an edit to `Payments`.
- **The WARN lines** appear twice, once on the console and once in the file, because each handler checks only its own minimum and passes every record on. Nothing below WARN reached the file.
- **Every line says 09:30:00**, because `Shop` hands the manager `Clock.fixed`, a clock that always gives the same instant. Production passes `Clock.systemDefaultZone()` and nothing else changes. Reading the time from a clock that is passed in keeps the output the same on every run, which is what lets a test check log lines.
- **The file** is made by `Files.createTempFile` in the system's temp folder, and `Shop` reads it back, prints it and deletes it.

Two smaller choices are worth a sentence each. `%tT` prints the time as hours, minutes and seconds, and `%-5s` pads the level to five characters so the messages line up. And `LogManager.get` calls `computeIfAbsent` on a `ConcurrentHashMap`, which creates a name's logger at most once even when two threads ask at the same moment, while `FileAppender.append` is synchronized so two threads' lines never mix in the file.

## Why the design holds up

Each pattern answers a pressure from the requirements:

| Pressure | Answer | Idea |
| --- | --- | --- |
| Destinations differ per environment, and new ones will come | `Handler` holds an `Appender` and never names a console or a file | Strategy ([lesson 54](/learn/oop-java/54-strategy)) |
| Each destination keeps a different range of levels | a chain of handlers, each with its own minimum, built at startup | Chain of Responsibility ([lesson 59](/learn/oop-java/59-chain-of-responsibility)) |
| One part of the app needs more detail than the rest | named loggers with thresholds from one `LogManager` | setup, not code |
| Tests need control over the time and the output | the clock and the chain are passed in, never looked up | dependency injection ([lesson 43](/learn/oop-java/43-dependency-inversion)) |

The answer many candidates reach for first is missing from that table. A logger is the textbook Singleton, so expect to be asked why you didn't write this:

```java title="Bad: The textbook singleton logger"
public class Log {
    private static final Log INSTANCE = new Log();
    private Level threshold = Level.INFO;

    private Log() {}

    public static Log getInstance() {
        return INSTANCE;
    }

    public void setThreshold(Level threshold) {
        this.threshold = threshold;
    }

    public void info(String message) {
        if (Level.INFO.atLeast(threshold)) {
            System.out.println(message);
        }
    }
}
```

It fails the requirements three ways, which [lesson 45](/learn/oop-java/45-singleton) explains in general:

- **One setting for everybody.** There is one threshold and one destination for the whole program, so payment at DEBUG beside checkout at INFO is impossible, and so is a file that keeps only warnings.
- **Hidden dependencies.** `Checkout` would call `Log.getInstance()` inside its methods. Nothing in its constructor says it logs, so a test can't hand it a logger that collects lines.
- **State that leaks.** A test that calls `setThreshold` changes it for every test after it in the same JVM, as the second card in Common mistakes shows.

There is still one logging setup per program, and that part is fine. What hurts is reaching it through a global. Here `Shop.main` builds the one `LogManager` and hands each class its logger, and a test builds a manager of its own. Real Java code usually takes a middle road: SLF4J, a widely used logging API, has a static `LoggerFactory.getLogger(Checkout.class)`, because passing a logger into every constructor is noise. But it returns a named logger set up from a file outside the code, not one hard-wired object, so per-name levels and swappable destinations survive. In the interview, design the injected version and mention the static lookup as the everyday convention.

The trade-offs you accepted, worth saying before the interviewer asks:

- **A list would work as well as a chain here.** Every link passes every record on, so a `List<Handler>` and a loop would behave the same, and `java.util.logging` keeps exactly such a list on each logger. A chain earns its place when a link must stop or rewrite a record before the rest see it, such as one that masks card numbers ahead of every appender.
- **An appender that throws reaches `Checkout`.** `FileAppender` turns a disk error into an `UncheckedIOException`, since `append` declares no checked exceptions, so a full disk would fail an order. Real libraries catch appender errors instead (`java.util.logging` hands them to an `ErrorManager`, which prints to the error stream), because logging must never break the work it describes. Here that is a try/catch around `appender.append` in `Handler`.
- **Writes are slow and happen on the caller's thread.** `FileAppender` opens the file for every line, which keeps it short; a real one keeps a writer open. Either way checkout waits for the disk, and the first follow-up changes that.

## What the interviewer asks next

### "Writing the file slows down checkout. Make logging async."

`FileAppender.append` writes to disk on the thread that called `log.warn`, so the request waits for the disk on every warning, and a disk that stalls stalls the shop. The fix is an appender that only puts the line on a queue, while one background thread takes lines off it and does the slow write. The queue is a `BlockingQueue`, whose `take` waits until there is a line to take. Look at how little `append` now does:

```java
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;

public class AsyncAppender implements Appender {
    private final BlockingQueue<String> queue = new ArrayBlockingQueue<>(10_000);
    private final Appender inner; // the slow one, such as a FileAppender

    public AsyncAppender(Appender inner) {
        this.inner = inner;
        Thread writer = new Thread(this::drain, "log-writer");
        writer.setDaemon(true); // don't keep the JVM alive
        writer.start();
    }

    public void append(String line) {
        queue.offer(line); // returns at once; false, and the line is lost, if full
    }

    private void drain() {
        try {
            while (true) {
                inner.append(queue.take()); // waits for the next line
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
```

`AsyncAppender` is an `Appender`, so a handler accepts it, and it holds an `Appender`, the one that really writes. That's Decorator ([lesson 50](/learn/oop-java/50-decorator)): at startup `new FileAppender(file)` becomes `new AsyncAppender(new FileAppender(file))`, and no other class changes. Step through the two arrows it adds:

```class-diagram
{
  "title": "AsyncAppender is an Appender and has an Appender",
  "types": [
    { "name": "Appender", "kind": "interface", "at": [1, 0], "members": ["+ append(String line) : void"] },
    { "name": "Handler", "at": [2, 0], "members": ["- appender : Appender", "+ handle(LogRecord) : void"] },
    { "name": "AsyncAppender", "at": [0, 1], "members": ["- queue : BlockingQueue<String>", "- inner : Appender", "+ append(String line) : void", "- drain() : void"] },
    { "name": "FileAppender", "at": [1, 1], "members": ["- file : Path", "+ append(String line) : void"] }
  ],
  "relations": [
    { "from": "Handler", "to": "Appender", "type": "association", "label": "appender" },
    { "from": "AsyncAppender", "to": "Appender", "type": "implements" },
    { "from": "FileAppender", "to": "Appender", "type": "implements" },
    { "from": "AsyncAppender", "to": "Appender", "type": "aggregation", "label": "inner" }
  ],
  "steps": [
    {
      "show": ["Appender", "Handler", "FileAppender"],
      "caption": "Before: the file handler's appender is a FileAppender, so every write runs on the thread that logged."
    },
    {
      "show": ["Appender", "Handler", "AsyncAppender", "FileAppender"],
      "focus": ["AsyncAppender->Appender:implements", "AsyncAppender->Appender:aggregation"],
      "caption": "AsyncAppender implements Appender, so the handler takes it unchanged, and holds one: the FileAppender it feeds from its own thread."
    }
  ]
}
```

Now step through what the two threads do while the shop runs:

```thread-timeline
{
  "title": "main queues its lines; the writer thread does the slow part",
  "threads": ["main", "log-writer"],
  "shared": "queue",
  "steps": [
    { "thread": 1, "action": "queue.take()", "note": "queue empty", "shared": "empty", "mark": "wait", "caption": "The writer thread starts first and waits in take, using no CPU, until a line arrives." },
    { "thread": 0, "action": "queue.offer(line1)", "note": "returns at once", "shared": "line1", "caption": "Checkout logs a warning. The async appender queues the line and returns, so checkout never touches the disk." },
    { "thread": 1, "action": "take() returns line1", "shared": "empty", "caption": "The writer wakes up holding line 1." },
    { "thread": 1, "action": "inner.append(line1)", "note": "slow disk write", "caption": "The slow write happens here, on the writer's thread, while checkout carries on with the order." },
    { "thread": 0, "action": "queue.offer(line2)", "note": "returns at once", "shared": "line2", "mark": "ok", "caption": "Checkout logs again during the write. Offering is quick, so the order never waits for the disk." },
    { "thread": 0, "action": "main returns, the JVM exits", "note": "line2 never written", "shared": "line2", "mark": "bad", "caption": "If the program ends now, the daemon writer dies with line 2 still queued. Lines in the queue are lost." }
  ]
}
```

The queue brings three decisions, and interviewers ask about each:

- **A full queue.** `offer` drops the line, which loses data. `put` would make the caller wait, which brings the slowness back during a burst. The `AsyncAppender` in Logback, a common logging library behind SLF4J, by default drops TRACE, DEBUG and INFO events once the queue is 80 percent full and keeps WARN and ERROR, which needs records on the queue rather than finished lines.
- **Shutdown.** The writer is a daemon thread, so the JVM doesn't wait for it, as the last step showed. A real one has a `close()` that stops taking lines and waits for the queue to empty, run from a shutdown hook, a thread the JVM starts as it exits (`Runtime.getRuntime().addShutdownHook`).
- **Order.** One writer takes lines in the order they were queued, so the file keeps that order. Two writers would not.

### "The log service wants JSON, and people want plain lines."

Today `Handler` writes `record.toString()`, so every destination gets the same layout. How a record looks is a third question, beside which records and where, so it becomes a third strategy, held by the handler next to its appender:

```java
public interface LogFormat {
    String format(LogRecord record);
}
```

`Handler` gains a field and a constructor, and its one write calls the format. The old constructor stays and passes `LogRecord::toString`, so the handlers `Shop` builds compile unchanged:

```java
// In Handler
private final LogFormat format;

public Handler(Level minimum, LogFormat format, Appender appender) {
    this.minimum = minimum;
    this.format = format;
    this.appender = appender;
}

public Handler(Level minimum, Appender appender) {
    this(minimum, LogRecord::toString, appender); // the plain line, as before
}

// and in handle: appender.append(format.format(record));
```

A format has one method, so JSON can be a lambda, and the file handler is built with it:

```java
LogFormat json = r -> String.format(
        "{\"time\":\"%tT\",\"level\":\"%s\",\"logger\":\"%s\",\"message\":\"%s\"}",
        r.time(), r.level(), r.logger(), r.message());
chain.setNext(new Handler(Level.WARN, json, new FileAppender(file)));
```

The file's first line becomes `{"time":"09:30:00","level":"WARN","logger":"payment","message":"order 1002: declined, over the card limit"}`. A real JSON format must also escape quotes and line breaks inside the message, or one message containing a quote breaks the line, so use a JSON library for it. The format sits on the handler, not inside each appender, so any format pairs with any destination. `java.util.logging` makes the same split, with a `Formatter` held by each `Handler`, the Bridge from [lesson 60](/learn/oop-java/60-other-patterns).

## Common mistakes

Both of these show up in real code, not only in interviews.

```predict-output
{
  "title": "A debug line nobody will see",
  "code": [
    "static String dumpCart() {",
    "    System.out.println(\"dumping the cart\");",
    "    return \"[book, pen, lamp]\";",
    "}",
    "",
    "public static void main(String[] args) {",
    "    Handler console = new Handler(Level.DEBUG, new ConsoleAppender());",
    "    LogManager logs = new LogManager(",
    "            Clock.systemUTC(), console, Level.INFO, Map.of());",
    "    Logger cart = logs.get(\"cart\");",
    "    cart.debug(\"cart is \" + dumpCart());",
    "    System.out.println(\"done\");",
    "}"
  ],
  "question": "The cart logger's threshold is INFO. What does this print?",
  "options": ["done", "dumping the cart, then done", "dumping the cart, a DEBUG line, then done"],
  "answer": 1,
  "output": ["dumping the cart", "done"],
  "why": "Java evaluates arguments before the call, so dumpCart runs and the string is built before debug can drop it. Guard costly messages with isEnabled(Level.DEBUG), or add a Supplier<String> overload that builds them after the check."
}
```

`Checkout.place` pays the same small price on every order: its debug message is built, then thrown away.

```predict-output
{
  "title": "Two tests share a singleton logger",
  "code": [
    "public class Main {",
    "    static void quietTest() { Log.getInstance().setThreshold(Level.ERROR); }",
    "    static void loudTest() { Log.getInstance().info(\"loud test ran\"); }",
    "    public static void main(String[] args) {",
    "        quietTest();",
    "        loudTest();",
    "        System.out.println(\"tests done\");",
    "    }",
    "}",
    "",
    "class Log {",
    "    private static final Log INSTANCE = new Log();",
    "    private Level threshold = Level.INFO;",
    "    private Log() {}",
    "    static Log getInstance() { return INSTANCE; }",
    "    void setThreshold(Level level) { threshold = level; }",
    "    void info(String message) {",
    "        if (Level.INFO.atLeast(threshold)) System.out.println(message);",
    "    }",
    "}"
  ],
  "options": ["loud test ran, then tests done", "tests done", "Compile error: the constructor is private"],
  "answer": 1,
  "output": ["tests done"],
  "why": "Both tests get the one Log, and quietTest's ERROR threshold is still set when loudTest runs, so its line is dropped. Swap the two calls and it prints: the result depends on test order."
}
```

## Key takeaways

- A log call passes two filters: the logger's threshold decides whether a record is made at all, and each handler's minimum decides which destinations write it.
- The handlers form a chain in which every link sees every record, built once at startup, so routing lines is setup, not code.
- Destinations are strategies behind `Appender`, so a new one, a log service or a test's list, is one new class or lambda; a format is a second strategy on the handler.
- Don't make the logger a Singleton: build one `LogManager` at startup, hand each class its logger, and let each test build its own.
- Pass the clock in and keep records immutable, so log output is repeatable and testable.
- Async logging decorates an appender with a queue and one writer thread, and brings two decisions: what to do when the queue is full, and flushing it at shutdown.

## Test your knowledge

```lesson-check
{
  "id": "oop-66-two-filters",
  "label": "Quick check",
  "question": "The payment logger's threshold is DEBUG, and the only handler's minimum is INFO. What happens to payment.debug(\"...\")?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "The console prints it, because the payment logger allows DEBUG", "feedback": "No. The logger lets it through, but a line must also meet the handler's minimum, and DEBUG is below INFO." },
    { "id": "b", "text": "The logger drops it before building a record", "feedback": "No. DEBUG meets the payment logger's threshold, so a record is built. It's the handler that skips it." },
    { "id": "c", "text": "The logger builds a record, and the handler doesn't write it", "feedback": "Correct. The two filters are separate: the logger's threshold per source, then each handler's minimum per destination." }
  ]
}
```

```lesson-check
{
  "id": "oop-66-new-destination",
  "label": "Quick check",
  "question": "Operations wants every ERROR also sent to a log service over HTTP. What changes?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "One new Appender class, and one more handler with minimum ERROR linked in at startup", "feedback": "Correct. Where a line goes is the Appender strategy, and which lines go there is the new handler's minimum." },
    { "id": "b", "text": "A new branch in Logger.log that sends ERROR records over HTTP", "feedback": "No. Logger only knows the head of the chain. Routing by level is the handlers' job, so Logger is never edited." },
    { "id": "c", "text": "An HttpHandler subclass that copies Handler's level check", "feedback": "No. The level check and the next link are the same for every destination. Only where the line goes is new." }
  ]
}
```

```lesson-check
{
  "id": "oop-66-not-singleton",
  "label": "Quick check",
  "question": "Why does Shop.main build the LogManager and hand Checkout its logger, instead of Checkout calling Log.getInstance()?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Because a singleton can't be made thread-safe", "feedback": "No. An enum or a holder-idiom singleton is thread-safe. The trouble is the global access, not the threads." },
    { "id": "b", "text": "So every class's logging setup is passed in: per-name levels, its own destinations, and nothing leaking from one test to the next", "feedback": "Correct. There is still one setup per program, but whoever builds it decides it, and a test can build its own." },
    { "id": "c", "text": "Because production needs several LogManagers", "feedback": "No. Production builds one. What matters is that it is created at startup and passed in, not reached through a global." }
  ]
}
```
