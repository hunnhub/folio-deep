---
title: "Singleton"
description: "A class that guarantees one instance and one way to reach it. Why lazy creation races between threads, the four thread-safe fixes, how a singleton gets broken, and why injecting one is better."
section: "Design Patterns"
order: 45
---

A shop numbers its orders 1001, 1002, 1003 and so on, using a small class called `OrderIds`. The checkout code makes one with `new OrderIds()`. Months later someone builds the phone-order screen and makes another. Each counter starts at 1000, so the first web order and the first phone order are both order 1001.

Some objects must exist exactly once: a counter like this, settings read from a file, a pool of database connections. But `new` builds a fresh object every time, and "please make only one" is a rule nothing enforces. The class itself has to make a second instance impossible, and that is the problem the Singleton pattern solves.

> [!IDEA]
> A singleton is a class that guarantees exactly one instance and gives the whole program one way to reach it. The hard parts are thread safety, and keeping it from becoming a hidden global.

## Two calls to new make two counters

Here is the bug as a program. Watch what each counter hands out:

```java title="TwoCounters.java"
public class TwoCounters {
    public static void main(String[] args) {
        OrderIds web = new OrderIds();
        OrderIds phone = new OrderIds();
        System.out.println("web order " + web.next());
        System.out.println("phone order " + phone.next());
    }
}

class OrderIds {
    private long last = 1000;

    long next() {
        return ++last;
    }
}
```

```text title="Output"
web order 1001
phone order 1001
```

Each `new` built a separate object with its own `last` field, so both counters handed out 1001. Nothing in `OrderIds` stops a second one from being made.

In [lesson 44](/learn/oop-java/44-thinking-in-patterns)'s terms, the problem is "the whole program needs exactly one shared instance", a creational problem, because it is about how an object gets made.

## A private constructor and one static field

The classic singleton makes three changes to `OrderIds`, each with a job:

```java title="Shop.java"
public class Shop {
    public static void main(String[] args) {
        OrderIds web = OrderIds.getInstance();
        OrderIds phone = OrderIds.getInstance();
        System.out.println("web order " + web.next());
        System.out.println("phone order " + phone.next());
        System.out.println(web == phone);
    }
}

class OrderIds {
    private static final OrderIds INSTANCE = new OrderIds();

    private long last = 1000;

    private OrderIds() {}

    static OrderIds getInstance() {
        return INSTANCE;
    }

    long next() {
        return ++last;
    }
}
```

```text title="Output"
web order 1001
phone order 1002
true
```

1. **The constructor is `private`**, so `new OrderIds()` compiles only inside `OrderIds`. No other class can make a second one.
2. **A `static` field holds the one instance.** A static field belongs to the class, not to any object, so there is exactly one copy of it ([lesson 08](/learn/oop-java/08-static)). Its initializer runs once, when the JVM initializes the class.
3. **A `static` method returns it.** `getInstance()` is the one global access point: any code, anywhere, can call it.

`web` and `phone` now hold arrows to the same object, so `==` prints `true` and the second order carries on from the first. This version is called eager: the instance is built when the class is initialized, before anyone asks for it.

## Creating it only when it is first asked for

Some singletons are expensive to build, because they read a file or open connections, so you'd rather build one on the first call. That is lazy initialization, and the obvious version checks the field first:

```java
private static OrderIds instance;

static OrderIds getInstance() {
    if (instance == null) {
        instance = new OrderIds();
    }
    return instance;
}
```

The first call finds `null` and builds the counter; later calls skip the `if`.

But the JVM initializes a class only when it is first used (lesson 08), so the eager version already waits until something touches `OrderIds`; laziness matters only when other static members get used first. With one thread, both versions are correct, but most real Java programs have more than one.

## Two threads can both create it

A thread is one path of execution through your code. A web server runs many at once, often one per request, and they all share the heap and every static field. Code is thread-safe when it stays correct however the threads' steps interleave.

Suppose two threads make the first call to the lazy `getInstance()` at the same moment. Step through one way it can go, and watch the `instance` column:

```thread-timeline
{
  "title": "Two threads race through the lazy getInstance()",
  "threads": ["Thread A", "Thread B"],
  "shared": "instance",
  "steps": [
    { "thread": 0, "action": "if (instance == null)", "note": "true", "shared": "null", "caption": "Thread A checks the field, finds no counter yet, and decides to create one." },
    { "thread": 1, "action": "if (instance == null)", "note": "also true", "mark": "bad", "caption": "Before A has built anything, B checks too. Both threads have now decided to create a counter." },
    { "thread": 0, "action": "instance = new OrderIds()", "shared": "#1, last 1000", "caption": "A builds the first counter and stores it in the field." },
    { "thread": 0, "action": "ids.next()", "note": "1001", "shared": "#1, last 1001", "caption": "A gets counter #1 back, and its order gets id 1001." },
    { "thread": 1, "action": "instance = new OrderIds()", "note": "replaces #1", "shared": "#2, last 1000", "mark": "bad", "caption": "B passed its check earlier and never looks again. It builds a second counter and overwrites the field." },
    { "thread": 1, "action": "ids.next()", "note": "1001 again", "shared": "#2, last 1001", "mark": "bad", "caption": "Counter #2 starts from 1000 too. Two orders now share id 1001, the bug from the top of the page." }
  ]
}
```

No single line is wrong. The check (`instance == null`) and the action (`instance = new OrderIds()`) are two steps, and a thread can be paused between them while another runs. A bug whose result depends on how threads interleave is called a race condition. The window is tiny, so tests pass on your laptop and duplicate ids appear under real load.

## Four ways to make it thread-safe

Here is the racy version and the four standard fixes, one per tab, cut down to how the instance gets made. Each file's first comment says whether it is lazy and thread-safe:

```java title="LazyIds.java"
// Lazy: yes. Thread-safe: no.
public class LazyIds {
    private static LazyIds instance;

    private LazyIds() {
        System.out.println("LazyIds built");
    }

    public static LazyIds getInstance() {
        if (instance == null) {
            instance = new LazyIds();
        }
        return instance;
    }
}
```

```java title="SyncIds.java"
// Lazy: yes. Thread-safe: yes, but every call waits for a lock.
public class SyncIds {
    private static SyncIds instance;

    private SyncIds() {
        System.out.println("SyncIds built");
    }

    public static synchronized SyncIds getInstance() {
        if (instance == null) {
            instance = new SyncIds();
        }
        return instance;
    }
}
```

```java title="CheckedIds.java"
// Lazy: yes. Thread-safe: yes, but only because the field is volatile.
public class CheckedIds {
    private static volatile CheckedIds instance;

    private CheckedIds() {
        System.out.println("CheckedIds built");
    }

    public static CheckedIds getInstance() {
        if (instance == null) {                    // first check, no lock
            synchronized (CheckedIds.class) {
                if (instance == null) {            // second check, locked
                    instance = new CheckedIds();
                }
            }
        }
        return instance;
    }
}
```

```java title="HolderIds.java"
// Lazy: yes. Thread-safe: yes, the JVM's class initialization does it.
public class HolderIds {
    private HolderIds() {
        System.out.println("HolderIds built");
    }

    private static class Holder {
        static final HolderIds INSTANCE = new HolderIds();
    }

    public static HolderIds getInstance() {
        return Holder.INSTANCE;
    }
}
```

```java title="EnumIds.java"
// Lazy: no, built when the enum class is initialized. Thread-safe: yes.
public enum EnumIds {
    INSTANCE;

    EnumIds() {
        System.out.println("EnumIds built");
    }
}
```

```java title="Versions.java"
public class Versions {
    public static void main(String[] args) {
        System.out.println(LazyIds.getInstance() == LazyIds.getInstance());
        System.out.println(SyncIds.getInstance() == SyncIds.getInstance());
        System.out.println(CheckedIds.getInstance() == CheckedIds.getInstance());
        System.out.println(HolderIds.getInstance() == HolderIds.getInstance());
        System.out.println(EnumIds.INSTANCE == EnumIds.INSTANCE);
    }
}
```

```text title="Output"
LazyIds built
true
SyncIds built
true
CheckedIds built
true
HolderIds built
true
EnumIds built
true
```

With one thread, all five behave the same. The differences show only when threads race:

- **`LazyIds`** races, as the timeline showed.
- **`SyncIds`** makes `getInstance()` `synchronized`. Every object has a lock that one thread at a time can hold, and a synchronized static method holds its class's lock while it runs, so other callers wait. Check and create become one step to other threads. The price: every call waits its turn, even long after the instance exists.
- **`CheckedIds`** uses double-checked locking to avoid that price. The first check takes no lock, so once the instance exists, calls return at once. A thread that sees `null` takes the lock and checks again, because another thread may have built the instance while it waited.
- **`HolderIds`** lets the JVM lock. The JVM initializes a class once, on first use, and makes other threads wait until it is done. `Holder` is first used when `getInstance()` reads `Holder.INSTANCE`, so the instance is built on the first call, exactly once, and later calls take no lock. This is the holder idiom.
- **`EnumIds`** has one constant, which the JVM creates once while initializing the enum, with the same guarantee. It is also the shortest version and the hardest to break.

> [!TIP]
> A thread-safe `getInstance()` promises one instance, nothing more. If that instance changes its state, as `next()` does with `++last`, two threads can still both return 1001. Make such methods `synchronized` too, or use `AtomicLong`, a counter whose increments are thread-safe.

## Double-checked locking needs volatile

A line like `instance = new OrderIds()` looks like one step but is three: get memory, run the constructor to set the fields, and store the reference in `instance`. Without `volatile`, Java's memory model, the rules for when one thread sees another's writes, lets the compiler and processor reorder the last two, since no code in the same thread can tell. Another thread can. Step through double-checked locking on the counter, whose constructor sets `last` to 1000:

```thread-timeline
{
  "title": "Double-checked locking without volatile",
  "threads": ["Thread A", "Thread B"],
  "shared": "instance",
  "steps": [
    { "thread": 0, "action": "if (instance == null)", "note": "true, takes the lock", "shared": "null", "caption": "A finds no counter, takes the lock, checks again and starts to build one." },
    { "thread": 0, "action": "instance = new OrderIds()", "note": "reference stored first", "shared": "#1, last 0", "mark": "bad", "caption": "Reordered: the reference is stored before the constructor's writes. The field is no longer null, but last still holds 0." },
    { "thread": 1, "action": "if (instance == null)", "note": "false, no lock taken", "mark": "bad", "caption": "B's first check takes no lock, so B never waits for A. It sees a reference and goes straight to return." },
    { "thread": 1, "action": "ids.next()", "note": "returns 1", "shared": "#1, last 1", "mark": "bad", "caption": "B uses the half-built counter. last was still 0, so this order gets id 1 instead of 1001." },
    { "thread": 0, "action": "constructor sets last = 1000", "shared": "#1, last 1000", "caption": "A's constructor write lands. The counter looks right now, but B has already used it broken." }
  ]
}
```

The lock protects only the code inside it, and B's first check runs outside it. Declaring the field `volatile` closes the gap: a write to a volatile field can't be moved ahead of the writes before it, and a thread that reads the field and sees the new reference also sees everything written before it, constructor included.

> [!WARNING]
> Double-checked locking without `volatile` compiles, passes every test, and is still broken. With `volatile` it has been correct since Java 5 repaired the memory model.

## Reflection, serialization and cloning can make a second one

A private constructor stops ordinary code, but three back doors create objects without anyone writing `new`:

- **Reflection**, Java's API for calling code by name at run time, can call a private constructor after `setAccessible(true)`.
- **Serialization** turns an object into bytes to save or send, and reading them back builds a new object without running the constructor.
- **Cloning** copies the object field by field, if the class implements `Cloneable`.

[Lesson 30](/learn/oop-java/30-enums) showed the first two beating a plain class-based singleton. This one defends itself; look for the guard in the constructor and `readResolve()`:

```java title="OrderIds.java"
public class OrderIds implements java.io.Serializable {
    private static final OrderIds INSTANCE = new OrderIds();

    private long last = 1000;

    private OrderIds() {
        if (INSTANCE != null) {
            throw new IllegalStateException("use getInstance()");
        }
    }

    public static OrderIds getInstance() {
        return INSTANCE;
    }

    // Serialization calls this after reading, and keeps what it returns.
    private Object readResolve() {
        return INSTANCE;
    }

    public long next() {
        return ++last;
    }
}
```

```java title="Attack.java"
import java.io.*;
import java.lang.reflect.*;

public class Attack {
    public static void main(String[] args) throws Exception {
        OrderIds ids = OrderIds.getInstance();
        System.out.println("read back: " + (copy(ids) == ids));

        Constructor<OrderIds> hidden = OrderIds.class.getDeclaredConstructor();
        hidden.setAccessible(true);
        try {
            hidden.newInstance();
        } catch (InvocationTargetException e) {
            System.out.println("reflection: " + e.getCause().getMessage());
        }
    }

    static Object copy(Object object) throws Exception {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        new ObjectOutputStream(bytes).writeObject(object);
        ByteArrayInputStream in = new ByteArrayInputStream(bytes.toByteArray());
        return new ObjectInputStream(in).readObject();
    }
}
```

```text title="Output"
read back: true
reflection: use getInstance()
```

The constructor's first run happens while `INSTANCE` is still `null`, so any later call throws. Reflection wraps it in an `InvocationTargetException`, hence `getCause()`. After reading an object, serialization calls the class's private `readResolve()`, if it has one, and returns its result instead, so the fresh copy is discarded. Since the class isn't `Cloneable`, `clone()` is closed.

An enum needs none of these defences: reflection refuses to create enum objects, a constant is saved as its name and read back as the same constant, and `Enum` makes `clone()` final and has it throw. That is why Joshua Bloch's *Effective Java* calls a one-constant enum often the best way to write a singleton.

## A singleton is a global variable in disguise

`getInstance()` can be called from anywhere, and that is the pattern's biggest cost. Compare a `Checkout` that reaches for the singleton with one that is handed what it needs:

```code-compare
{
  "title": "Reaching for the singleton, or being handed one",
  "panes": [
    {
      "label": "Reaches for a global",
      "tone": "bad",
      "code": [
        "class Checkout {",
        "    String place() {",
        "        long id = OrderIds.getInstance().next();",
        "        return \"Order \" + id;",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 1, "text": "Nothing outside the method says Checkout needs a counter." },
        { "line": 3, "text": "Always the one real counter. A test can't swap in a fake, and ids carry over from test to test." }
      ]
    },
    {
      "label": "Handed its dependency",
      "tone": "good",
      "code": [
        "interface IdSource {",
        "    long next();",
        "}",
        "",
        "class Checkout {",
        "    private final IdSource ids;",
        "",
        "    Checkout(IdSource ids) {",
        "        this.ids = ids;",
        "    }",
        "",
        "    String place() {",
        "        return \"Order \" + ids.next();",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 8, "text": "The constructor states the need. Startup code creates one counter and passes it to everyone." },
        { "line": 13, "text": "A test passes () -> 7 and knows exactly which id to expect." }
      ]
    }
  ],
  "verdict": "Both can share one counter. Only the second lets the caller, or a test, decide which one."
}
```

The first `Checkout` hides its dependency behind an empty constructor, and every test shares the one real counter, the leak lesson 08 showed for static fields. The second states the need in its constructor. This is dependency injection ([lesson 43](/learn/oop-java/43-dependency-inversion)): startup code creates one counter and passes it in, and a test passes a lambda instead.

There is still one counter; what changed is who decides. Spring works this way: the objects it manages, called beans, are singletons by default, one per application, but they are ordinary classes that a test can build fresh.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "Is an enum singleton lazy?",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Config.hello();",
    "        Registry.hello();",
    "    }",
    "}",
    "",
    "enum Config {",
    "    INSTANCE;",
    "    Config() { System.out.println(\"Config built\"); }",
    "    static void hello() { System.out.println(\"Config hello\"); }",
    "}",
    "",
    "class Registry {",
    "    private Registry() { System.out.println(\"Registry built\"); }",
    "    private static class Holder { static final Registry ONE = new Registry(); }",
    "    static Registry getInstance() { return Holder.ONE; }",
    "    static void hello() { System.out.println(\"Registry hello\"); }",
    "}"
  ],
  "options": [
    "Config hello, Registry hello",
    "Config built, Config hello, Registry hello",
    "Config built, Config hello, Registry built, Registry hello"
  ],
  "answer": 1,
  "output": ["Config built", "Config hello", "Registry hello"],
  "why": "Calling any static method initializes the enum, and that builds INSTANCE. Registry's instance lives in Holder, which nothing used, so it was never built."
}
```

```predict-output
{
  "title": "A singleton that is Cloneable",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) throws Exception {",
    "        Settings a = Settings.getInstance();",
    "        Settings b = a.clone();",
    "        System.out.println(a == b);",
    "    }",
    "}",
    "",
    "class Settings implements Cloneable {",
    "    private static final Settings INSTANCE = new Settings();",
    "",
    "    private Settings() {}",
    "",
    "    static Settings getInstance() { return INSTANCE; }",
    "",
    "    @Override",
    "    public Settings clone() throws CloneNotSupportedException {",
    "        return (Settings) super.clone();",
    "    }",
    "}"
  ],
  "options": ["false", "true", "CloneNotSupportedException"],
  "answer": 0,
  "output": ["false"],
  "why": "Object.clone() copies the object field by field without calling any constructor, so the private constructor never gets a say. Two Settings objects now exist."
}
```

```predict-output
{
  "title": "Two tests share one singleton",
  "code": [
    "static void firstIdIs1001() {",
    "    long id = OrderIds.getInstance().next();",
    "    System.out.println(id == 1001 ? \"pass\" : \"FAIL: got \" + id);",
    "}",
    "",
    "public static void main(String[] args) {",
    "    firstIdIs1001();",
    "    firstIdIs1001();",
    "}"
  ],
  "options": ["pass, pass", "Compile error: the constructor is private", "pass, FAIL: got 1002"],
  "answer": 2,
  "output": ["pass", "FAIL: got 1002"],
  "why": "Both tests get the same counter, which keeps its state for the whole run, so the second test gets 1002. Test runners usually run a whole suite in one JVM, so this happens there too."
}
```

## In the interview

### "Implement a thread-safe singleton."

The simplest is an enum with one constant, `enum OrderIds { INSTANCE; }`. The JVM creates the constant once while initializing the enum, which it does under a lock, and an enum also survives reflection and serialization. If it has to be a class and lazy, I use the holder idiom: a private constructor, and a private static nested `Holder` class whose static final field holds the instance. `getInstance()` returns `Holder.INSTANCE`, so the JVM builds it on the first call, exactly once, with no locking afterwards. Double-checked locking also works, but only with a `volatile` field.

**Next they ask:** "Why does double-checked locking need `volatile`?" Without it, other threads can see the reference before the constructor's writes, so a thread whose unlocked first check sees it uses a half-built object. `volatile` makes the finished object visible along with the reference.

### "How can a singleton be broken?"

Four ways. Two threads in a lazy `getInstance()` can both see `null` and both create one. Reflection can call the private constructor after `setAccessible(true)`. Deserializing builds a new object unless the class has a `readResolve()` that returns the existing one. And if the class is `Cloneable`, `clone()` copies it. The defences are a thread-safe `getInstance()`, a constructor that throws once the instance exists, `readResolve()`, and not implementing `Cloneable`. An enum singleton needs none of them, because the JVM guarantees one object per constant.

**Next they ask:** "So are singletons bad?" One instance is often right; the global access point is the problem, because it hides dependencies and leaks state between tests. Create the instance at startup and inject it, as Spring's default singleton scope does.

## Key takeaways

- A class-based singleton is a private constructor, a static field holding the one instance, and a static method that returns it.
- A lazy `getInstance()` that checks for `null`, then creates, lets two threads build two instances.
- The thread-safe versions are a synchronized method, double-checked locking with `volatile`, the holder idiom and an enum; the last two let the JVM's class initialization do the locking.
- Reflection, serialization and cloning can make a second instance of a class-based singleton; a one-constant enum resists all three.
- A global access point hides dependencies and leaks state between tests, so prefer one instance created at startup and injected.

## Test your knowledge

```lesson-check
{
  "id": "oop-45-dcl-volatile",
  "label": "Quick check",
  "question": "Why does double-checked locking need the instance field to be volatile?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Without it, synchronized does not work on static fields", "feedback": "No. The lock works fine. The trouble is the first check, which runs outside the lock." },
    { "id": "b", "text": "Without it, another thread can see the reference before the constructor has finished and use a half-built object", "feedback": "Correct. volatile guarantees that a thread seeing the reference also sees every write made before it was stored." },
    { "id": "c", "text": "Without it, two threads can both get past the second check", "feedback": "No. The second check runs inside the lock, so only one thread at a time reaches it." }
  ]
}
```

```lesson-check
{
  "id": "oop-45-holder",
  "label": "Quick check",
  "question": "Why is the holder idiom both lazy and thread-safe?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "The JVM initializes Holder once, on the first call to getInstance(), and makes other threads wait while it does", "feedback": "Correct. Class initialization happens on first use, exactly once, under the JVM's own lock." },
    { "id": "b", "text": "The compiler quietly makes getInstance() synchronized", "feedback": "No. Nothing is synchronized, which is why later calls take no lock at all." },
    { "id": "c", "text": "Each thread gets its own copy of a static final field", "feedback": "No. A static field exists once per class and every thread shares it." }
  ]
}
```

```lesson-check
{
  "id": "oop-45-testing",
  "label": "Quick check",
  "question": "A Checkout calls OrderIds.getInstance() inside its methods. What is the main problem for testing it?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "getInstance() is too slow to call in tests", "feedback": "No. Returning a field is fast. The problem is which object comes back, not how quickly." },
    { "id": "b", "text": "Checkout can no longer be compiled without a test framework", "feedback": "No. It compiles fine. It just can't be given anything but the one real counter." },
    { "id": "c", "text": "A test can't hand Checkout a fake counter, and the real one's state carries over between tests", "feedback": "Correct. Passing the counter in through the constructor fixes both, and there can still be just one." }
  ]
}
```
