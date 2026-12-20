---
title: "Proxy"
description: "A stand-in that shares an object's interface and controls access to it: an image loaded on first use, a JDK dynamic proxy that logs every call, and why a call on this skips Spring's @Transactional."
section: "Design Patterns"
order: 51
---

A photo app builds one `HighResImage` per photo when it opens an album, and each one reads its 20 MB file from disk in its constructor. An album of 300 photos reads 6 GB before anything appears, though the user looks at three. Every screen that shows photos is written against an `Image` interface, and you'd rather not touch them.

So the album needs an object for every photo at once, but the loading should happen only for photos someone opens. The answer is an object that stands in for the real image until it is needed: a proxy. The same idea checks permissions, sends calls across a network, and runs Spring's `@Transactional`, the source of a very common Spring bug.

> [!IDEA]
> A proxy implements the same interface as the real object and stands in for it, so it decides when, whether and how each call reaches the real one: creating it late, checking rights, logging, or sending the call across a network.

## Building every image up front

Here is the album as it is now, cut down to three photos. Watch when the loading happens:

```java title="EagerAlbum.java"
import java.util.List;

public class EagerAlbum {
    public static void main(String[] args) {
        List<Image> album = List.of(
                new HighResImage("beach.jpg"),
                new HighResImage("city.jpg"),
                new HighResImage("forest.jpg"));
        System.out.println("album open, " + album.size() + " photos");
        album.get(1).display();
    }
}

interface Image {
    void display();
}

class HighResImage implements Image {
    private final String file;

    HighResImage(String file) {
        this.file = file;
        System.out.println("loading " + file + " (20 MB)");   // the slow part
    }

    public void display() {
        System.out.println("showing " + file);
    }
}
```

```text title="Output"
loading beach.jpg (20 MB)
loading city.jpg (20 MB)
loading forest.jpg (20 MB)
album open, 3 photos
showing city.jpg
```

All three files load before the album opens, though only `city.jpg` is shown. With 300 photos and three of them opened, 297 loads are wasted.

You could make every screen remember to load a photo just before showing it, but then each screen repeats the same check, and the one that forgets breaks. In [lesson 44](/learn/oop-java/44-thinking-in-patterns)'s table, this is "you need to control access to an object: create it late, check rights, log calls", a structural problem, because the answer is about how objects are put together.

## A stand-in that implements the same interface

The fix is a second class that implements `Image`. `ImageProxy` remembers the file name and creates the real `HighResImage` only when `display()` is first called. Switch to `ImageProxy.java` and look at its `real` field:

```java title="Image.java"
public interface Image {
    void display();
    String fileName();
}
```

```java title="HighResImage.java"
public class HighResImage implements Image {
    private final String file;

    public HighResImage(String file) {
        this.file = file;
        System.out.println("loading " + file + " (20 MB)");   // the slow part
    }

    public void display() {
        System.out.println("showing " + file);
    }

    public String fileName() {
        return file;
    }
}
```

```java title="ImageProxy.java"
public class ImageProxy implements Image {
    private final String file;
    private HighResImage real;          // null until someone needs the pixels

    public ImageProxy(String file) {
        this.file = file;               // cheap: just remember the name
    }

    public void display() {
        if (real == null) {
            real = new HighResImage(file);  // first use: load it now
        }
        real.display();                     // then pass the call on
    }

    public String fileName() {
        return file;                    // answered without loading anything
    }
}
```

```java title="Album.java"
import java.util.List;

public class Album {
    public static void main(String[] args) {
        List<Image> album = List.of(
                new ImageProxy("beach.jpg"),
                new ImageProxy("city.jpg"),
                new ImageProxy("forest.jpg"));
        System.out.println("album open, " + album.size() + " photos");
        for (Image image : album) {
            System.out.println("  " + image.fileName());
        }
        album.get(1).display();
        album.get(1).display();
    }
}
```

```text title="Output"
album open, 3 photos
  beach.jpg
  city.jpg
  forest.jpg
loading city.jpg (20 MB)
showing city.jpg
showing city.jpg
```

The album opened and listed all three names without loading a single file. The first `display()` on `city.jpg` loaded it, and the second reused the image already in `real`. `Album` changed in one way: it builds `ImageProxy` objects instead of `HighResImage` ones.

`ImageProxy` does two things, and the pattern needs both:

1. **It implements `Image`**, the real object's interface, so it can go anywhere an `Image` goes and callers can't tell the difference.
2. **It controls the real object.** It creates `HighResImage` on first use and keeps it in `real`. Its `fileName()` never touches the real image, because the proxy already knows the answer.

A proxy that delays creating an expensive object is called a virtual proxy. Why not put the `if (real == null)` inside `HighResImage`? It may be a library class you can't edit, and "how to load an image" and "when to load it" are separate jobs ([lesson 39](/learn/oop-java/39-single-responsibility)).

## The first display() creates the real image

Now follow the calls from `Album` one at a time. Watch when the `HighResImage` box appears:

```sequence-view
{
  "title": "A virtual proxy creates the real image on first use",
  "participants": [
    { "id": "album", "label": ":Album" },
    { "id": "proxy", "label": ":ImageProxy" },
    { "id": "real", "label": ":HighResImage" }
  ],
  "steps": [
    {
      "messages": [
        { "from": "album", "to": "proxy", "label": "fileName()" },
        { "from": "proxy", "to": "album", "label": "\"city.jpg\"", "return": true }
      ],
      "caption": "Listing the album asks each proxy for its name. The proxy answers from its own field, and nothing is loaded."
    },
    {
      "messages": [{ "from": "album", "to": "proxy", "label": "display()" }],
      "caption": "The first display() arrives. Album calls it exactly as it would call the real image."
    },
    {
      "messages": [{ "from": "proxy", "to": "real", "label": "new HighResImage(file)", "create": true }],
      "caption": "real is still null, so the proxy creates the real image now. The 20 MB load happens here, on first use."
    },
    {
      "messages": [{ "from": "proxy", "to": "real", "label": "display()" }],
      "caption": "Then it passes on the call it was given, and the photo appears."
    },
    {
      "messages": [
        { "from": "album", "to": "proxy", "label": "display()" },
        { "from": "proxy", "to": "real", "label": "display()" }
      ],
      "caption": "The second display() finds real already set and goes straight through. The photo is loaded once, however often it is shown."
    }
  ]
}
```

Loading has moved from opening the album to the first look at each photo, and after that each call costs one `null` check.

> [!WARNING]
> Two threads calling `display()` for the first time at once can both see `real == null` and load the image twice. It's the race from the lazy singleton in [lesson 45](/learn/oop-java/45-singleton), with the same fixes, such as making `display()` `synchronized`.

## Callers see only the interface

Here is where the proxy sits in the design. Step through it and watch which classes name `HighResImage`:

```class-diagram
{
  "title": "The proxy and the real image share one interface",
  "types": [
    { "name": "Album", "at": [0, 0], "members": ["+ static main(String[] args) : void"] },
    { "name": "Image", "kind": "interface", "at": [1, 0], "members": ["+ display() : void", "+ fileName() : String"] },
    { "name": "ImageProxy", "at": [1, 1], "members": ["- file : String", "- real : HighResImage", "+ display() : void", "+ fileName() : String"] },
    { "name": "HighResImage", "at": [2, 1], "members": ["- file : String", "+ display() : void", "+ fileName() : String"] }
  ],
  "relations": [
    { "from": "Album", "to": "Image", "type": "dependency", "label": "uses" },
    { "from": "Album", "to": "ImageProxy", "type": "dependency", "label": "creates" },
    { "from": "ImageProxy", "to": "Image", "type": "implements" },
    { "from": "HighResImage", "to": "Image", "type": "implements" },
    { "from": "ImageProxy", "to": "HighResImage", "type": "association", "label": "real", "ends": ["1", "0..1"] }
  ],
  "steps": [
    {
      "focus": ["ImageProxy->Image", "HighResImage->Image"],
      "caption": "Both classes implement Image, so either one fits in the album's List<Image>, and the list can't tell them apart."
    },
    {
      "focus": ["Album->Image", "Album->ImageProxy"],
      "caption": "Album names ImageProxy only where it creates one. The loop that lists and shows photos sees nothing but Image."
    },
    {
      "focus": ["ImageProxy->HighResImage"],
      "caption": "The proxy is the only class that names HighResImage, because it must create one. 0..1 says the real image may not exist yet."
    }
  ]
}
```

The Gang of Four call `Image` the subject, `HighResImage` the real subject and `ImageProxy` the proxy.

## One shape, four jobs

Proxies differ in the work they do before passing a call on:

| Kind | Before passing a call on, it | Where you meet it |
| --- | --- | --- |
| Virtual | creates the expensive real object, the first time | Hibernate, a database library, whose lazy objects query the database on first use |
| Protection | checks that the caller is allowed, and refuses if not | Spring Security's `@PreAuthorize`, which checks a role before the method runs |
| Remote | turns the call into a network message to an object in another process | Java RMI (remote method invocation) stubs, and Feign clients, which send each call as an HTTP request |
| Logging, caching, transactions | does extra work around the call | Spring's `@Transactional` and `@Cacheable` |

It's also the decorator's shape from [lesson 50](/learn/oop-java/50-decorator), with a different intent: a decorator adds behaviour, while a proxy controls access. [Lesson 52](/learn/oop-java/52-facade-and-the-wrappers) compares all four wrapper patterns.

## A dynamic proxy writes the proxy class for you

`ImageProxy` was written by hand for one interface. Logging every call to every service that way would take a proxy class per interface, with every method passing its call on.

Java can generate the proxy class while the program runs. `Proxy.newProxyInstance`, in `java.lang.reflect`, takes a list of interfaces and an `InvocationHandler`, an interface with one method, `invoke`. It returns an object of a brand-new class that implements those interfaces, and every call on it, whatever the method, becomes one call to `invoke`, given the method and its arguments. This is called a dynamic proxy. Switch to `LogCalls.java` and find the one method every call goes through:

```java title="Orders.java"
public interface Orders {
    void place(long id);
    void save(long id);
}
```

```java title="OrderService.java"
public class OrderService implements Orders {
    public void place(long id) {
        System.out.println("checking order " + id);
        save(id);                       // the same as this.save(id)
    }

    public void save(long id) {
        System.out.println("saving order " + id);
    }
}
```

```java title="LogCalls.java"
import java.lang.reflect.*;

public class LogCalls implements InvocationHandler {
    private final Object target;           // the real object

    LogCalls(Object target) {
        this.target = target;
    }

    // Every call on the proxy, whatever the method, arrives here.
    public Object invoke(Object proxy, Method method, Object[] args)
            throws Throwable {
        System.out.println("log: before " + method.getName());
        try {
            return method.invoke(target, args);   // pass it to the real one
        } catch (InvocationTargetException e) {
            throw e.getCause();                   // rethrow what it threw
        } finally {
            System.out.println("log: after " + method.getName());
        }
    }

    static <T> T around(T target, Class<T> type) {
        Object proxy = Proxy.newProxyInstance(type.getClassLoader(),
                new Class<?>[] { type }, new LogCalls(target));
        return type.cast(proxy);
    }
}
```

```java title="Logged.java"
public class Logged {
    public static void main(String[] args) {
        Orders orders = LogCalls.around(new OrderService(), Orders.class);
        orders.save(1001);
        System.out.println();
        orders.place(1002);
    }
}
```

```text title="Output"
log: before save
saving order 1001
log: after save

log: before place
checking order 1002
saving order 1002
log: after place
```

`LogCalls` never mentions `Orders` or `OrderService`. It keeps the real object as a plain `Object` and passes each call on with `method.invoke(target, args)`, which runs that same method on the real object through reflection (calling code by name at run time). So the same class would log calls on any interface.

- **`around`** gives `newProxyInstance` a class loader (the object that loads classes into the JVM) to define the new class in, the interfaces and the handler, then `type.cast` turns the `Object` it returns back into the interface.
- **The `catch`** unwraps the `InvocationTargetException` that `method.invoke` puts around anything the real method throws, so callers see the exception they'd get without the proxy.
- **The proxy is a separate object**, of a generated class named something like `jdk.proxy1.$Proxy0` that implements `Orders`.

Now look at the second half of the output. `place` was logged, but the `save` it made, "saving order 1002", has no log lines around it.

## A call on this skips the proxy

Step through `orders.place(1002)` and watch which lifeline the `save` call stays on:

```sequence-view
{
  "title": "orders.place(1002) through a logging proxy",
  "participants": [
    { "id": "client", "label": ":Logged" },
    { "id": "proxy", "label": "proxy:Orders" },
    { "id": "real", "label": ":OrderService" }
  ],
  "steps": [
    {
      "messages": [{ "from": "client", "to": "proxy", "label": "place(1002)" }],
      "caption": "The caller holds an Orders, which is really the proxy, so the call reaches the proxy first."
    },
    {
      "messages": [{ "from": "proxy", "to": "proxy", "label": "log: before place" }],
      "caption": "The handler does its extra work first. In a transaction proxy, this is where the transaction begins."
    },
    {
      "messages": [{ "from": "proxy", "to": "real", "label": "place(1002)" }],
      "caption": "Then method.invoke passes the call to the real OrderService."
    },
    {
      "messages": [{ "from": "real", "to": "real", "label": "save(1002)" }],
      "caption": "save(1002) loops back into the real object, on its own lifeline. Nothing crosses to the proxy, so the handler never sees it."
    },
    {
      "messages": [{ "from": "proxy", "to": "proxy", "label": "log: after place" }],
      "caption": "place returns and the handler logs it. Only place was seen; the save inside it went around the proxy."
    }
  ]
}
```

The proxy and the real object are two separate objects. The caller holds the proxy, but inside `OrderService`'s own methods, `this` is the real object, so `save(id)` goes straight to it. Only calls that come in from outside, through the proxy, get the proxy's extra work. A call an object makes on itself is called a self-invocation.

## Why @Transactional on a self-call does nothing

A transaction is a group of database writes that succeed or fail together: either all of them are saved or none are. In Spring you mark a method `@Transactional`, and Spring runs it inside one.

Spring does it with a proxy. When it creates a bean, one of the objects it manages, whose class has `@Transactional` methods, it wraps that object in a proxy and injects the proxy everywhere the bean is needed. The proxy's handler works like `LogCalls`, but instead of printing, it begins a transaction, passes the call on, and commits, or rolls back if the method threw an unchecked exception. So the self-call that our log missed misses the transaction too:

```java title="Bad: save() is called on this, so it runs with no transaction"
// in OrderService, which Spring hands to other beans as a proxy
public void place(long id) {
    checkStock(id);
    save(id);                 // this.save(id): the real object, not the proxy
}

@Transactional
public void save(long id) {
    // insert the order, then insert its items
}
```

Nothing fails and nothing warns you. `save` runs with no transaction, so its two inserts are committed one at a time, and the day the second one fails, the first stays in the database: half an order. The fix is to make the call go through a proxy:

```java title="Good: save() lives in another bean, so the call goes through its proxy"
// in OrderService; Spring injected OrderStore's proxy into the store field
public void place(long id) {
    checkStock(id);
    store.save(id);           // store is a proxy, so the transaction begins
}

// in OrderStore
@Transactional
public void save(long id) {
    // insert the order, then insert its items
}
```

The other common fix is to put `@Transactional` on `place` itself, so the transaction starts where callers come in and `save` runs inside it.

> [!NOTE]
> Spring Boot builds this proxy by default as a generated subclass of your class, using a library called CGLIB, rather than a JDK dynamic proxy. It is still a separate object in front of yours, so it misses calls on `this` too.

## Common mistakes

All three come from forgetting that a dynamic proxy is a separate object of a class Java generated. Try each one before you reveal the answer.

```predict-output
{
  "title": "Casting the proxy to the real class",
  "code": [
    "Orders orders = LogCalls.around(new OrderService(), Orders.class);",
    "OrderService real = (OrderService) orders;",
    "real.save(1001);"
  ],
  "options": ["log: before save, saving order 1001, log: after save", "saving order 1001", "ClassCastException"],
  "answer": 2,
  "error": "ClassCastException",
  "why": "The proxy's class was generated to implement Orders and nothing else. It holds an OrderService but isn't one, so code holding a JDK proxy must use the interface type."
}
```

```predict-output
{
  "title": "Asking for a proxy of a class",
  "code": [
    "OrderService logged = LogCalls.around(new OrderService(), OrderService.class);",
    "logged.save(1001);"
  ],
  "options": ["log: before save, saving order 1001, log: after save", "Compile error", "IllegalArgumentException"],
  "answer": 2,
  "error": "IllegalArgumentException: OrderService is not an interface",
  "why": "around compiles for any type, but Proxy can only generate a class that implements interfaces; it can't extend a class. Proxying a class takes a generated subclass, which is what CGLIB makes."
}
```

```predict-output
{
  "title": "A proxy compared with itself",
  "code": [
    "Orders orders = LogCalls.around(new OrderService(), Orders.class);",
    "System.out.println(orders.equals(orders));"
  ],
  "options": ["true", "log: before equals, log: after equals, then false", "log: before equals, log: after equals, then true"],
  "answer": 1,
  "output": ["log: before equals", "log: after equals", "false"],
  "why": "equals, hashCode and toString reach the handler like interface methods. It passes equals to the real OrderService, which compares itself with the proxy, a different object, so the answer is false."
}
```

## In the interview

### "Proxy vs Decorator?"

They have the same shape and a different intent. Both implement the interface of the object they wrap, hold a reference to it and pass calls on. A decorator adds behaviour, and the client builds the stack itself, as many layers as it wants: `new Milk(new Sugar(coffee))`. A proxy controls access to one real object: it may create it on first use, check permissions or send the call across a network, and the client usually doesn't know it's there. `ImageProxy` decides when `HighResImage` gets loaded; `Milk` never decides whether the coffee is called.

**Next they ask:** "Is a wrapper that logs every call a proxy or a decorator?" The code can be identical, so the name follows the intent: one the client adds for a feature is a decorator, and one put in front of the object to manage how calls reach it, often by a framework, is a proxy.

### "Why doesn't @Transactional work when a method calls another method in the same class?"

Spring applies `@Transactional` through a proxy. Other beans are injected with the proxy, which begins a transaction, calls the real method and commits. When `place()` calls `save()` in the same class, it is calling `this.save()`, and `this` is the real object, not the proxy, so no transaction code runs and nothing warns you. The fix is to make the call go through a proxy: move `save()` into another bean and inject it, or put `@Transactional` on the method callers enter through. Private methods fail the same way, because no proxy can intercept them.

**Next they ask:** "How does Spring build the proxy?" As a JDK dynamic proxy implementing the bean's interfaces, or as a CGLIB-generated subclass, which Spring Boot uses by default. A JDK proxy needs an interface; a subclass can't intercept `final` methods.

## Key takeaways

- A proxy implements the real object's interface and stands in for it, deciding when, whether and how each call reaches the real one.
- A virtual proxy creates an expensive object on first use, so code that never needs it never pays for it.
- Proxies differ in the work they do first: create late, check rights, cross the network, or log, cache and run transactions.
- `java.lang.reflect.Proxy` generates a class at run time that implements the interfaces you name and sends every call to one `InvocationHandler`; it can't proxy a class.
- A call an object makes on `this` never passes through its proxy, which is why a self-call skips Spring's `@Transactional`.
- Proxy and Decorator share a shape: a decorator adds behaviour, while a proxy controls access.

## Test your knowledge

```lesson-check
{
  "id": "oop-51-virtual-count",
  "label": "Quick check",
  "question": "An album holds 300 ImageProxy objects. The user opens two photos, one of them twice. How many HighResImage objects were created?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "300", "feedback": "No. The 300 proxies exist from the start, but each creates its real image only on its first display()." },
    { "id": "b", "text": "3", "feedback": "No. The second display() of the same photo finds real already set and reuses that image." },
    { "id": "c", "text": "2", "feedback": "Correct. One real image per photo that was displayed, created on its first display() and kept in real." }
  ]
}
```

```lesson-check
{
  "id": "oop-51-dynamic-proxy",
  "label": "Quick check",
  "question": "What does Proxy.newProxyInstance give you?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "An object of a class generated at run time that implements the given interfaces and sends every call to your InvocationHandler", "feedback": "Correct. The handler's invoke gets the method and its arguments, and decides what to do with them." },
    { "id": "b", "text": "The target object itself, with logging compiled into its methods", "feedback": "No. The target is untouched. The proxy is a separate object that passes calls to it, which is why calls on this skip it." },
    { "id": "c", "text": "A subclass of the target's class that overrides every method", "feedback": "No. JDK proxies only implement interfaces. A generated subclass is what libraries like CGLIB make." }
  ]
}
```

```lesson-check
{
  "id": "oop-51-self-invocation",
  "label": "Quick check",
  "question": "In a Spring bean, place() has no annotation and calls save(), which is @Transactional, in the same class. Another bean calls place(). What happens?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "save() runs in a transaction, because it is annotated", "feedback": "No. The proxy is what acts on the annotation, and this call never reaches the proxy." },
    { "id": "b", "text": "save() runs with no transaction, because the call goes to this, the real object, not the proxy", "feedback": "Correct. Only calls that come in through the proxy get a transaction." },
    { "id": "c", "text": "Spring refuses to start, with an error about calling a method on this", "feedback": "No. Nothing warns you. The code runs normally, just without a transaction around save()." }
  ]
}
```
