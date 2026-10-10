---
title: "Object lifetime and garbage collection"
description: "Java has no delete. An object lives while a chain of references from a GC root reaches it, which explains what the collector frees, how Java still leaks, and why closing files is your job."
section: "Objects and Memory"
order: 9
---

Java has no `delete`. You create objects with `new` all day and never free a single one, yet a Java server can run for months without filling its memory. Something throws objects away for you, and it has to be sure nobody will use them again. Here is a case that tests how it decides:

```java
Dog a = new Dog("Rex");
Dog b = new Dog("Bo");
a.friend = b;
b.friend = a;
a = null;
b = null;
```

After the last line, each Dog still has an arrow pointing at it, from the other Dog. Are they alive or not? And if Java cleans up after you, how do Java services still run out of memory? One rule answers both.

> [!IDEA]
> An object lives as long as a chain of references from a GC root, such as a local variable or a static field, still leads to it, and the collector may reclaim everything else.

## Java frees an object once nothing can reach it

In languages like C, you give memory back yourself, and every slip is a bug: never give it back and memory runs out, give it back too early and other code reads memory that now belongs to something else. Java takes that job away from you. The JVM's garbage collector, or GC, finds the objects your program can no longer use and reuses their memory.

The collector can't guess your plans, so "can no longer use" needs a test a machine can check. Your code can only touch an object by following a reference to it, so if no chain of references leads to an object, no line of your program can ever reach it again. That is the whole test: reachable objects stay, and unreachable ones are garbage.

## Every path starts at a GC root

A chain of references has to start somewhere that isn't inside another object. Those starting points are called GC roots, and the main ones are:

- the local variables and parameters of every method that is still running, in every thread (each running method keeps them in its frame on the stack),
- the static fields of loaded classes, which live in the class area, outside any object,
- a few JVM internals, such as the running threads themselves and references held by native code.

Here a `Dog` has a `name` and a `friend`, and the class `Kennel` has one static field, `favourite`. Step through these lines and watch which objects stay connected to a root. The heap view greys out an object, and labels it unreachable, the moment no path leads to it.

```heap-view
{
  "title": "Roots, paths and orphans",
  "code": [
    "Dog a = new Dog(\"Rex\");",
    "a.friend = new Dog(\"Bo\");",
    "Kennel.favourite = new Dog(\"Ace\");",
    "a = new Dog(\"Max\");",
    "Kennel.favourite = null;"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "a is a local variable of a running method, so it is a root. Rex is reachable.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "friend": null } }]
    },
    {
      "line": 2,
      "caption": "No variable holds Bo, but a path does: from a to Rex, then to Bo. Any path from a root counts.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "friend": "@bo" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"", "friend": null } }
      ]
    },
    {
      "line": 3,
      "caption": "A static field is a root too. It sits in the class area, outside every method and every object.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex" } }],
      "statics": [{ "class": "Kennel", "fields": { "favourite": "@ace" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "friend": "@bo" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"", "friend": null } },
        { "id": "ace", "class": "Dog", "fields": { "name": "\"Ace\"", "friend": null } }
      ]
    },
    {
      "line": 4,
      "caption": "Re-pointing a cuts the only path to Rex, and so to Bo. One assignment turned both into garbage.",
      "stack": [{ "frame": "main", "vars": { "a": "@max" } }],
      "statics": [{ "class": "Kennel", "fields": { "favourite": "@ace" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "friend": "@bo" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"", "friend": null } },
        { "id": "ace", "class": "Dog", "fields": { "name": "\"Ace\"", "friend": null } },
        { "id": "max", "class": "Dog", "fields": { "name": "\"Max\"", "friend": null } }
      ]
    },
    {
      "line": 5,
      "caption": "Ace has no path now either. Grey objects are eligible for collection, but they stay in memory until the collector runs.",
      "stack": [{ "frame": "main", "vars": { "a": "@max" } }],
      "statics": [{ "class": "Kennel", "fields": { "favourite": null } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "friend": "@bo" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"", "friend": null } },
        { "id": "ace", "class": "Dog", "fields": { "name": "\"Ace\"", "friend": null } },
        { "id": "max", "class": "Dog", "fields": { "name": "\"Max\"", "friend": null } }
      ]
    }
  ]
}
```

So one assignment can orphan a whole group of objects, and one root that stays keeps everything behind it alive, however long the chain. That second half is how Java programs leak.

## A cycle that no root reaches is still garbage

Now the puzzle from the top. Rex and Bo point at each other, and then both variables are cleared. Watch the last step.

```heap-view
{
  "title": "Two Dogs that point at each other",
  "code": [
    "Dog a = new Dog(\"Rex\");",
    "Dog b = new Dog(\"Bo\");",
    "a.friend = b;",
    "b.friend = a;",
    "a = null;",
    "b = null;"
  ],
  "steps": [
    {
      "line": 2,
      "caption": "Two Dogs, each reached straight from a root on the stack.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@bo" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "friend": null } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"", "friend": null } }
      ]
    },
    {
      "line": 3,
      "caption": "Rex now points at Bo, so Bo has two ways in.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@bo" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "friend": "@bo" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"", "friend": null } }
      ]
    },
    {
      "line": 4,
      "caption": "Bo points back at Rex. The two objects form a cycle.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@bo" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "friend": "@bo" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"", "friend": "@rex" } }
      ]
    },
    {
      "line": 5,
      "caption": "a is cleared, but Rex lives on: the path from b to Bo, then back to Rex, still reaches it.",
      "stack": [{ "frame": "main", "vars": { "a": null, "b": "@bo" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "friend": "@bo" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"", "friend": "@rex" } }
      ]
    },
    {
      "line": 6,
      "caption": "Each Dog still has an arrow pointing at it, yet both are garbage. Neither arrow starts at a root.",
      "stack": [{ "frame": "main", "vars": { "a": null, "b": null } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "friend": "@bo" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"", "friend": "@rex" } }
      ]
    }
  ]
}
```

The question was never "does anything point at this object?" It is "does a path from a root reach it?", and here no path does. Swift, for one, counts the references to each object and frees it when the count drops to zero, so this pair, with both counts stuck at one, leaks there. Java traces paths from the roots instead, so a cycle with no way in is ordinary garbage.

You can watch the collector do this. A `WeakReference` is a special reference that the collector ignores when it works out what is reachable. Its `get()` returns the object while the object exists, and `null` once it has been collected. Below, a static field holds Ace, while Rex and Bo point at each other with no way in:

```java title="Kennel.java"
import java.lang.ref.WeakReference;

public class Kennel {
    static Dog favourite;

    public static void main(String[] args) {
        favourite = new Dog("Ace");
        WeakReference<Dog> ace = new WeakReference<>(favourite);
        WeakReference<Dog> rex = makePair();
        System.gc();
        System.out.println("Ace, held by a static field: " + state(ace));
        System.out.println("Rex, in a cycle no root reaches: " + state(rex));
    }

    static WeakReference<Dog> makePair() {
        Dog rex = new Dog("Rex");
        Dog bo = new Dog("Bo");
        rex.friend = bo;
        bo.friend = rex;
        return new WeakReference<>(rex);
    }

    static String state(WeakReference<Dog> watch) {
        return watch.get() == null ? "collected" : "alive";
    }
}
```

```java title="Dog.java"
public class Dog {
    String name;
    Dog friend;
    Dog(String name) { this.name = name; }
}
```

```text title="Output"
Ace, held by a static field: alive
Rex, in a cycle no root reaches: collected
```

Ace survived because a static field is a root. Rex was collected even though Bo still pointed at him, because `makePair` had returned and its frame, the only root that ever reached the pair, was gone. The `System.gc()` line asked the JVM to collect right then, which needs a closer look.

## You can ask for a collection, not order one

`System.gc()` reads like a command, but its documentation calls it a suggestion: the JVM makes a "best effort", with no promise about what gets reclaimed, or whether anything does. HotSpot, the standard JVM, answers it with a full collection, which is why the program above prints the same thing every time. Start the same program with `java -XX:+DisableExplicitGC` and the call does nothing, so Rex prints as alive.

The JVM picks its own moments, usually when the area where new objects are created fills up. Most objects die young, like the temporary strings inside one method call, so the default collector (G1, since Java 9) collects that young area often and cheaply. On HotSpot, a `System.gc()` in production triggers a full collection the JVM didn't need, which can pause your application. If you feel you need one, something is probably holding references it shouldn't, which is the next problem.

## Java leaks when you keep what you no longer need

The collector can't tell an object you still need from one you forgot about: if a path leads to it, it stays. So a memory leak in Java is an object the program will never use again that is still reachable from a root.

The most common way to get one is a static collection that only grows. This service keeps each request's buffer "for a debug page", and nothing ever removes one:

```java title="Leak.java"
import java.util.ArrayList;
import java.util.List;

public class Leak {
    static final List<byte[]> recent = new ArrayList<>();

    static void handleRequest() {
        byte[] buffer = new byte[1_000_000];   // 1 MB to build the reply in
        recent.add(buffer);                    // kept "for a debug page"
    }

    public static void main(String[] args) {
        for (int hour = 1; hour <= 3; hour++) {
            for (int i = 0; i < 100; i++) {
                handleRequest();
            }
            System.out.println("hour " + hour + ": " + recent.size() + " MB held");
        }
    }
}
```

```text title="Output"
hour 1: 100 MB held
hour 2: 200 MB held
hour 3: 300 MB held
```

Each call to `handleRequest` returns, and its frame goes away with the local `buffer`, which on its own would make the buffer garbage. But `recent` is a static field, a root that lasts as long as its class is loaded, which for your own classes means the whole run. The path from `recent` through the list keeps every buffer alive. A real service handles thousands of requests an hour, so in time the heap fills and the JVM throws `OutOfMemoryError: Java heap space`.

The fix is to cut the path once you're done with an object. If the debug page only shows the last few requests, keep only those:

```java title="Good: Keep the last ten, and let the rest go"
static void handleRequest() {
    byte[] buffer = new byte[1_000_000];
    recent.add(buffer);
    if (recent.size() > 10) {
        recent.remove(0);   // the oldest buffer loses its last arrow
    }
}
```

Now the list never holds more than ten buffers, about 10 MB, however long the service runs.

> [!WARNING]
> Listeners leak the same way. A screen that registers itself with a long-lived event bus and never unregisters stays reachable through the bus's list after it closes, along with everything it points at. Whatever adds a reference to a long-lived collection must also take it out.

## Closing a file is your job, not the collector's

The collector manages one thing: memory on the heap. Many objects also hold something outside the heap, such as an open file, a network socket or a database connection, which the operating system hands out in limited numbers per process. The collector runs when memory gets tight, not when file handles do, so a program can run out of handles with its heap nearly empty.

So you release resources yourself, by calling `close()`. The obvious way to write that has a hole in it:

```java title="Bad: close() never runs if query throws"
DbConnection db = new DbConnection("orders");
db.query("SELECT * FROM orders");
db.close();
```

If `query` throws, the exception jumps straight past `db.close()` and the connection stays open. Java 7 added try-with-resources to close it on every path. You open the resource in parentheses after `try`, and when the block ends, normally or by an exception, Java calls its `close()` for you. It works with any class that implements `AutoCloseable`, such as the JDK's files, streams, sockets and database connections. Here `DbConnection` stands in for a real one and prints when it opens and closes:

```java title="Cleanup.java"
public class Cleanup {
    public static void main(String[] args) {
        try (DbConnection db = new DbConnection("orders")) {
            db.query("SELECT * FROM orders");
            throw new IllegalStateException("bad row");
        } catch (IllegalStateException e) {
            System.out.println("handled: " + e.getMessage());
        }
    }
}

class DbConnection implements AutoCloseable {
    private final String name;

    DbConnection(String name) {
        this.name = name;
        System.out.println("open " + name);
    }

    void query(String sql) {
        System.out.println(name + ": " + sql);
    }

    @Override
    public void close() {
        System.out.println("close " + name);
    }
}
```

```text title="Output"
open orders
orders: SELECT * FROM orders
close orders
handled: bad row
```

`close` ran before the `catch` block did, so by the time your handler runs, the connection is already closed.

Java once tried to tie cleanup to the collector instead. A class could override `finalize()`, and the collector would call it some time after the object became unreachable. It was never a destructor: it might run much later or never, it ran on a JVM thread you don't control, and code inside it could even make the object reachable again. Java 9 deprecated `finalize()`, and Java 18 marked it for removal. Libraries that want a safety net use `java.lang.ref.Cleaner` today, but it too runs only when the collector gets to the object, so try-with-resources stays the real answer.

## Common mistakes

Three beliefs interviewers like to test. Predict each one before you reveal it.

```predict-output
{
  "title": "Nulling a variable",
  "code": [
    "List<Dog> pack = new ArrayList<>();",
    "Dog rex = new Dog(\"Rex\");",
    "pack.add(rex);",
    "rex = null;",
    "System.out.println(pack.get(0).name);"
  ],
  "options": ["Rex", "null", "NullPointerException"],
  "answer": 0,
  "output": ["Rex"],
  "why": "rex = null clears one arrow, not the Dog. The list holds its own arrow to the same Dog, so the Dog is still reachable and unchanged."
}
```

```predict-output
{
  "title": "finalize() as a destructor",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        new Noisy();",
    "        System.out.println(\"main done\");",
    "    }",
    "}",
    "",
    "class Noisy {",
    "    @Override",
    "    protected void finalize() {",
    "        System.out.println(\"finalize ran\");",
    "    }",
    "}"
  ],
  "options": ["main done", "finalize ran, then main done", "main done, then finalize ran"],
  "answer": 0,
  "output": ["main done"],
  "why": "The Noisy object is garbage at once, but finalize runs only if the collector gets to it, and the JVM exited first. Nothing promises it ever runs."
}
```

```predict-output
{
  "title": "Two resources and an exception",
  "code": [
    "try (DbConnection a = new DbConnection(\"orders\");",
    "     DbConnection b = new DbConnection(\"users\")) {",
    "    System.out.println(\"working\");",
    "    throw new IllegalStateException(\"bad row\");",
    "} catch (IllegalStateException e) {",
    "    System.out.println(\"handled: \" + e.getMessage());",
    "}"
  ],
  "question": "In what order do the last three lines print?",
  "options": [
    "close orders, close users, handled: bad row",
    "close users, close orders, handled: bad row",
    "handled: bad row, close users, close orders"
  ],
  "answer": 1,
  "output": ["open orders", "open users", "working", "close users", "close orders", "handled: bad row"],
  "why": "Resources close in reverse order, so users closes first, since it was opened later and may depend on orders. Both close before the catch block runs."
}
```

## In the interview

### "Can Java have memory leaks?"

Yes. The collector frees only objects that no path from a GC root reaches, so a Java leak is an object the program will never use again that is still reachable. The classic causes are static collections and caches that only grow, and listeners that are registered and never removed. For example, a static `List<byte[]>` that every request adds to keeps every buffer alive until the JVM throws `OutOfMemoryError`. The fix is to cut the path when you're done: remove the entry, bound the cache, unregister the listener.

**Next they ask:** "How would you find one in a running service?" If heap use after each full collection keeps rising, something is holding on. Take a heap dump (`jcmd <pid> GC.heap_dump leak.hprof`) and open it in a tool like Eclipse MAT, which shows the biggest objects and the path from a root that keeps each alive.

### "How does the garbage collector decide what to collect?"

It traces. It starts at the GC roots: local variables and parameters of running methods in every thread, static fields of loaded classes, and a few JVM internals. It follows every reference from them and marks each object it reaches. Everything left unmarked is garbage, cycles included, because Java doesn't count references: two objects that point only at each other are collected. The JVM also decides when to collect, and the default collector, G1, collects young objects most often, because most objects die young.

**Next they ask:** "Can you force a collection?" No. `System.gc()` is a request the JVM may ignore, and HotSpot ignores it when started with `-XX:+DisableExplicitGC`, so code that needs it to work is already broken.

> [!INTERVIEW]
> Say "reachable from a GC root", not "nothing references it". The second is how reference counting works, and the cycle question that usually follows exposes it.

## Key takeaways

- An object stays alive while some path of references from a GC root reaches it: a local variable of a running method, a static field, or a JVM internal.
- An unreachable object is garbage even if other objects, like the other half of a cycle, still point at it.
- Setting a variable to `null` removes one arrow, not the object.
- Java leaks when objects you're done with stay reachable, usually through a static collection or listener list that only grows.
- The collector frees memory, not files or connections: close those with try-with-resources, never with `finalize()`.
- `System.gc()` is a request; the JVM decides when to collect.

## Test your knowledge

```lesson-check
{
  "id": "oop-09-cycle",
  "label": "Quick check",
  "question": "Two Dogs point at each other through their friend fields, and no variable or static field reaches either one. What may the collector do?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Nothing, because each Dog is still referenced.", "feedback": "No. The test is whether a path from a root reaches the object, not whether anything points at it." },
    { "id": "b", "text": "Reclaim one of them, which breaks the cycle.", "feedback": "No. Neither is reachable, so both are garbage at once. There is no cycle to break first." },
    { "id": "c", "text": "Reclaim both of them.", "feedback": "Correct. Tracing starts at the roots, and no root leads into this pair." }
  ]
}
```

```lesson-check
{
  "id": "oop-09-leak",
  "label": "Quick check",
  "question": "Which of these keeps objects alive after the program is done with them?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "A static list that every request adds to and nothing removes from", "feedback": "Correct. A static field is a root, so everything in the list stays reachable for as long as the program runs." },
    { "id": "b", "text": "A local variable in a method that has returned", "feedback": "No. When the method returns its frame is gone, so its locals are no longer roots." },
    { "id": "c", "text": "Two objects that point only at each other", "feedback": "No. A cycle that no root reaches is garbage like anything else." }
  ]
}
```

```lesson-check
{
  "id": "oop-09-close",
  "label": "Quick check",
  "question": "Why close a database connection with try-with-resources instead of leaving it to the garbage collector?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "The collector closes it too, but try-with-resources is faster.", "feedback": "No. The collector's job is memory, and nothing ties when it runs to how many connections you hold." },
    { "id": "b", "text": "The collector runs when memory is short, so connections can run out long before it gets to them.", "feedback": "Correct. try-with-resources calls close() the moment the block ends, on every path." },
    { "id": "c", "text": "finalize() would close it, but it is slow.", "feedback": "No. finalize() might run late or never, and it has been deprecated for removal since Java 18." }
  ]
}
```
