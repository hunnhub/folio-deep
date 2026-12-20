---
title: "Composition over inheritance"
description: "Why a HashSet subclass that counts its adds reports 6 for 3 elements, how wrapping the set and forwarding calls to it fixes that, and when extending a class is still the right design."
section: "Relationships and Types"
order: 35
---

Say you need a set that also remembers how many elements anyone has tried to add to it. Java already has `HashSet`, so the obvious move is to extend it: override `add` and `addAll` to bump a counter, and let `HashSet` do the storing.

Then you add three elements, and the counter says 6. Read your class on its own and nothing in it is wrong. The bug lives in the relationship between your class and its parent, and it's the reason behind one of the best-known pieces of design advice: favor composition over inheritance.

> [!IDEA]
> Extending a class ties you to how its methods are written, not just to what they promise, while wrapping an object and forwarding calls to it ties you only to its interface.

## A counting set built by extending HashSet

Here is the subclass, and a `main` that adds three strings in one call. Before you read the output, decide what you expect `addCount` to be.

```java title="CountingAdds.java"
import java.util.*;

public class CountingAdds {
    public static void main(String[] args) {
        InstrumentedHashSet<String> s = new InstrumentedHashSet<>();
        s.addAll(List.of("a", "b", "c"));
        System.out.println("size: " + s.size());
        System.out.println("addCount: " + s.getAddCount());
    }
}

class InstrumentedHashSet<E> extends HashSet<E> {
    private int addCount = 0;

    @Override
    public boolean add(E e) {
        addCount++;
        return super.add(e);
    }

    @Override
    public boolean addAll(Collection<? extends E> c) {
        addCount += c.size();
        return super.addAll(c);
    }

    public int getAddCount() {
        return addCount;
    }
}
```

```text title="Output"
size: 3
addCount: 6
```

The set itself is right, with 3 elements, but each one was counted twice: once by your `addAll`, and once more by code you didn't write. (The `<E>` stands for whatever type of element the set holds, here `String`, and `Collection<? extends E>` means any collection of those. Generics get their own lesson, [lesson 36](/learn/oop-java/36-generics-and-invariance).)

## Why three elements count as six

`HashSet` doesn't write its own `addAll`. It inherits one from `AbstractCollection`, a class two levels up that many collections share, and that `addAll` is a plain loop that calls `add` once per element. Simplified from the JDK's source, it looks like this:

```java
// AbstractCollection.addAll, simplified
public boolean addAll(Collection<? extends E> c) {
    boolean changed = false;
    for (E e : c) {
        if (add(e)) changed = true;
    }
    return changed;
}
```

That `add(e)` really means `this.add(e)`, and a call on `this` is dispatched like any other call ([lesson 19](/learn/oop-java/19-static-and-dynamic-type)): the JVM starts its search at the object's class. A class calling its own overridable methods like this is called self-use. Step through the call to watch it bounce back down into your code:

```dispatch-trace
{
  "title": "s.addAll of three elements: where each call lands",
  "code": [
    "InstrumentedHashSet<String> s = new InstrumentedHashSet<>();",
    "s.addAll(List.of(\"a\", \"b\", \"c\"));",
    "System.out.println(s.getAddCount());   // 6"
  ],
  "classes": [
    { "name": "AbstractCollection", "members": ["addAll(c)", "containsAll(c)", "toString()"] },
    { "name": "AbstractSet", "extends": "AbstractCollection", "members": ["equals(o)", "hashCode()", "removeAll(c)"] },
    { "name": "HashSet", "extends": "AbstractSet", "members": ["add(e)", "contains(o)", "remove(o)", "size()"] },
    { "name": "InstrumentedHashSet", "extends": "HashSet", "members": ["field addCount", "add(e)", "addAll(c)", "getAddCount()"] }
  ],
  "declared": "InstrumentedHashSet",
  "object": "InstrumentedHashSet",
  "steps": [
    {
      "call": "s.addAll(List.of(\"a\", \"b\", \"c\"))",
      "stage": "run",
      "at": "InstrumentedHashSet",
      "find": "addAll(c)",
      "result": "runs",
      "caption": "The run-time search starts at the object's class. Your addAll runs and adds 3 to addCount."
    },
    {
      "call": "super.addAll(c)",
      "stage": "compile",
      "at": "HashSet",
      "find": "addAll(c)",
      "result": "not-here",
      "caption": "super starts the search at the parent instead. HashSet does not write its own addAll."
    },
    {
      "stage": "compile",
      "at": "AbstractSet",
      "find": "addAll(c)",
      "result": "not-here",
      "caption": "AbstractSet does not write one either, so the search moves up again."
    },
    {
      "stage": "compile",
      "at": "AbstractCollection",
      "find": "addAll(c)",
      "result": "bound",
      "caption": "A super call is fixed at compile time. AbstractCollection's loop now runs, on your object."
    },
    {
      "call": "this.add(e), inside the loop",
      "stage": "run",
      "at": "InstrumentedHashSet",
      "find": "add(e)",
      "result": "runs",
      "caption": "The loop calls add(e) on this, and this is your object. So the search starts at the bottom: your add runs, and addCount is 4."
    },
    {
      "call": "super.add(e)",
      "stage": "compile",
      "at": "HashSet",
      "find": "add(e)",
      "result": "bound",
      "caption": "Your add hands the element up to HashSet's add, which stores it."
    },
    {
      "call": "this.add(e), for \"b\" and \"c\"",
      "stage": "run",
      "at": "InstrumentedHashSet",
      "find": "add(e)",
      "result": "runs",
      "caption": "The same trip repeats for b and c. Three elements went in, and addCount ends at 6."
    }
  ]
}
```

`super.addAll(c)` sent the call up to the parent, but the parent's code called `add` on `this`, and `this` was still your object. So every element went through your counting code twice. `HashSet`'s documentation doesn't promise any of this. It's a detail of how `HashSet` happens to be written today.

## Your subclass depends on how the parent is written

The tempting fix is to delete your `addAll` override. Then the inherited loop calls your `add` three times, and the count is 3. That's correct today, but only because of the hidden loop. If a later `HashSet` wrote its own faster `addAll` that put elements straight into its storage, your class would silently stop counting them, without one line of your code changing.

The parent can also grow. Java 21 gave `LinkedHashSet` two new methods, `addFirst` and `addLast`. A counting subclass written for Java 17, back when every way of adding went through `add`, now has two doors it doesn't guard:

```java title="NewDoors.java"
import java.util.*;

public class NewDoors {
    public static void main(String[] args) {
        CountingLinkedSet<String> s = new CountingLinkedSet<>();
        s.add("b");
        s.addFirst("a");
        s.addLast("c");
        System.out.println(s + " addCount: " + s.addCount);
    }
}

class CountingLinkedSet<E> extends LinkedHashSet<E> {
    int addCount;

    @Override
    public boolean add(E e) {
        addCount++;
        return super.add(e);
    }
}
```

```text title="Output"
[a, b, c] addCount: 1
```

Three elements went in and one was counted. The new methods store elements without calling `add`, and the subclass inherited them the day it first ran on Java 21. When a change inside a parent breaks subclasses that didn't change, it's called the fragile base class problem.

Both bugs have the same root. A subclass depends on the parent's implementation (which methods exist, and which call which), and none of that is in the parent's contract, meaning what its documentation promises. That's why people say inheritance breaks encapsulation: the parent's insides stop being private to the parent.

## Wrap the set instead of extending it

The fix is to stop being a `HashSet` and start having one. Your class keeps a set in a private field and passes each call on to it. Building an object out of other objects held in its fields is called composition, and passing a call on to the object in the field is called forwarding, or, loosely, delegation. Compare the two designs, and watch the line that calls the set:

```code-compare
{
  "title": "Is a HashSet, or has one",
  "panes": [
    {
      "label": "Extends HashSet",
      "tone": "bad",
      "code": [
        "import java.util.*;",
        "",
        "class InstrumentedHashSet<E> extends HashSet<E> {",
        "    private int addCount;",
        "",
        "    @Override",
        "    public boolean add(E e) {",
        "        addCount++;",
        "        return super.add(e);",
        "    }",
        "",
        "    @Override",
        "    public boolean addAll(",
        "            Collection<? extends E> c) {",
        "        addCount += c.size();",
        "        return super.addAll(c);",
        "    }",
        "",
        "    public static void main(String[] args) {",
        "        var s = new InstrumentedHashSet<String>();",
        "        s.addAll(List.of(\"a\", \"b\", \"c\"));",
        "        System.out.println(s.addCount);",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 3, "text": "Is a HashSet: it inherits every method, and the way those methods call each other." },
        { "line": 16, "text": "The parent's addAll, run on this same object." }
      ],
      "output": ["6"]
    },
    {
      "label": "Wraps a set",
      "tone": "good",
      "code": [
        "import java.util.*;",
        "",
        "class InstrumentedSet<E> {",
        "    private final Set<E> set;",
        "    private int addCount;",
        "",
        "    InstrumentedSet(Set<E> set) {",
        "        this.set = set;",
        "    }",
        "",
        "    public boolean add(E e) {",
        "        addCount++;",
        "        return set.add(e);",
        "    }",
        "",
        "    public boolean addAll(",
        "            Collection<? extends E> c) {",
        "        addCount += c.size();",
        "        return set.addAll(c);",
        "    }",
        "",
        "    public static void main(String[] args) {",
        "        var s = new InstrumentedSet<String>(",
        "                new HashSet<>());",
        "        s.addAll(List.of(\"a\", \"b\", \"c\"));",
        "        System.out.println(s.addCount);",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 4, "text": "Has a set: a separate object, reached only through its public methods." },
        { "line": 19, "text": "HashSet's addAll, run on that separate object." }
      ],
      "output": ["3"]
    }
  ],
  "verdict": "The counting code is the same. Inheritance lets the parent's internal calls reach it; the wrapper keeps them inside the other object."
}
```

`super.addAll(c)` runs the parent's code on your object, so its `this.add(e)` lands in your override. `set.addAll(c)` runs on a different object, the `HashSet` in the field. When that set's loop calls `this.add(e)`, `this` is the `HashSet`, so its own `add` runs. Your code is never called back, so nothing is counted twice, whatever the set does inside.

> [!NOTE]
> In UML terms ([lesson 34](/learn/oop-java/34-association-aggregation-composition)), a part handed in from outside, like this set, is aggregation, and composition means a part the whole creates and owns. The slogan uses "composition" loosely, for any object built from other objects.

## A wrapper that is also a Set

The wrapper above has a problem of its own: it isn't a `Set`, so you can't loop over it, call `contains`, or pass it to a method that takes a `Set`. The fix is to implement the `Set<E>` interface and forward every one of its methods to the wrapped set. Most of the class is one-line forwards; only `add` and `addAll` do anything extra. Switch tabs to see it in use:

```java title="InstrumentedSet.java"
import java.util.*;

public class InstrumentedSet<E> implements Set<E> {
    private final Set<E> set;
    private int addCount;

    public InstrumentedSet(Set<E> set) { this.set = set; }
    public int getAddCount() { return addCount; }
    public boolean add(E e) { addCount++; return set.add(e); }
    public boolean addAll(Collection<? extends E> c) {
        addCount += c.size();
        return set.addAll(c);
    }

    // Everything else goes straight to the wrapped set.
    public int size() { return set.size(); }
    public boolean isEmpty() { return set.isEmpty(); }
    public boolean contains(Object o) { return set.contains(o); }
    public Iterator<E> iterator() { return set.iterator(); }
    public Object[] toArray() { return set.toArray(); }
    public <T> T[] toArray(T[] a) { return set.toArray(a); }
    public boolean remove(Object o) { return set.remove(o); }
    public boolean containsAll(Collection<?> c) { return set.containsAll(c); }
    public boolean retainAll(Collection<?> c) { return set.retainAll(c); }
    public boolean removeAll(Collection<?> c) { return set.removeAll(c); }
    public void clear() { set.clear(); }
    public boolean equals(Object o) { return set.equals(o); }
    public int hashCode() { return set.hashCode(); }
    public String toString() { return set.toString(); }
}
```

```java title="Counting.java"
import java.util.*;

public class Counting {
    public static void main(String[] args) {
        InstrumentedSet<String> hashed = new InstrumentedSet<>(new HashSet<>());
        hashed.addAll(List.of("a", "b", "c"));
        System.out.println("addCount: " + hashed.getAddCount());

        InstrumentedSet<String> sorted = new InstrumentedSet<>(new TreeSet<>());
        sorted.addAll(List.of("pear", "apple", "fig"));
        sorted.add("apple");
        System.out.println(sorted + " addCount: " + sorted.getAddCount());

        Set<String> anySet = sorted;
        System.out.println(anySet.contains("fig") + ", size " + anySet.size());
    }
}
```

```text title="Output"
addCount: 3
[apple, fig, pear] addCount: 4
true, size 3
```

`InstrumentedSet` now depends only on the `Set` interface, the promises every set makes. That's why one class can wrap a `HashSet` in one place and a `TreeSet` in another, picked when the object is created. `TreeSet` even writes its own `addAll`, unlike `HashSet`, and the count is still right: 3 from `addAll`, plus 1 for the duplicate `"apple"`, because the counter records attempts. The wrapped set's internal calls never reach the wrapper, so how it is written stops mattering.

A wrapper that implements the same interface as the object it wraps and adds behaviour around it is the Decorator pattern ([lesson 50](/learn/oop-java/50-decorator)). The JDK uses it in `Collections.unmodifiableSet` and `Collections.synchronizedSet`, which wrap any set you hand them.

> [!TIP]
> Writing a dozen forwarding methods by hand is tedious and easy to get wrong. IntelliJ IDEA and Eclipse can both generate delegate methods for a field.

## When inheritance is the right choice

Composition isn't a ban on `extends`. Inheritance is the right tool when two things hold:

1. **The subclass really is a kind of the parent, in behaviour.** Code written for the parent must still work when handed the subclass. "Is-a" in English isn't enough: Java's `Stack extends Vector`, so every stack also accepts `add(0, x)`, which slips an element in at the bottom. Checking that a subtype keeps every promise is the Liskov Substitution Principle ([lesson 41](/learn/oop-java/41-liskov-substitution)).
2. **The parent was designed to be extended.** Such a class documents its self-use and turns it into hooks: methods it calls on purpose so that subclasses can supply them. The `Account` in [lesson 01](/learn/oop-java/01-why-objects) is one: it's abstract, and `withdraw` calls `overdraftLimit()` so each subclass can fill it in. The JDK's `AbstractList` is another: its documentation says that for a read-only list you extend it, write `get` and `size`, and it builds the rest on those two.

Owning both classes helps too. Inheritance inside your own code, where one team can change parent and child together, is far less risky than extending a class from a library you don't control. And when you write a class that isn't designed for extension, mark it `final` so nobody can subclass it ([lesson 17](/learn/oop-java/17-final)), as `String` is.

| Reach for | When |
| --- | --- |
| `extends` | the child is a true subtype, and the parent is built for extension or you own both |
| a wrapper that implements the interface | you want to add behaviour around a class you don't control, or choose the wrapped object at run time |
| a plain field | you only need to use another object, not stand in for it |

Composition costs something too: the forwarding methods, and a wrapper that is a `Set` but not a `HashSet`, so it can't go where that exact class is required.

## Common mistakes

Each of these comes from a parent's code and a child's override meeting in a way that neither file shows on its own.

```predict-output
{
  "title": "The same override, on ArrayList",
  "code": [
    "import java.util.*;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        NoNulls<String> list = new NoNulls<>();",
    "        list.addAll(Arrays.asList(\"a\", null));",
    "        System.out.println(list);",
    "    }",
    "}",
    "",
    "class NoNulls<E> extends ArrayList<E> {",
    "    @Override",
    "    public boolean add(E e) {",
    "        if (e == null) throw new IllegalArgumentException(\"null\");",
    "        return super.add(e);",
    "    }",
    "}"
  ],
  "options": ["[a, null]", "IllegalArgumentException", "NullPointerException"],
  "answer": 0,
  "output": ["[a, null]"],
  "why": "ArrayList's addAll copies the elements into its array in one go and never calls add, so the check never runs. HashSet's addAll goes through add; ArrayList's doesn't. Only the source tells you."
}
```

```predict-output
{
  "title": "Counting from the constructor",
  "code": [
    "import java.util.*;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        CountingSet<String> s = new CountingSet<>(List.of(\"a\", \"b\"));",
    "        System.out.println(s.addCount);",
    "    }",
    "}",
    "",
    "class CountingSet<E> extends HashSet<E> {",
    "    int addCount = 0;",
    "",
    "    CountingSet(Collection<? extends E> c) { super(c); }",
    "",
    "    @Override",
    "    public boolean add(E e) {",
    "        addCount++;",
    "        return super.add(e);",
    "    }",
    "}"
  ],
  "options": ["2", "4", "0"],
  "answer": 2,
  "output": ["0"],
  "why": "HashSet's constructor calls addAll, whose loop calls your add twice, so addCount reaches 2. Then super(c) returns, your field initializer runs, and it sets addCount back to 0."
}
```

```predict-output
{
  "title": "Properties is a Hashtable",
  "code": [
    "Properties config = new Properties();",
    "config.put(\"port\", 8080);",
    "System.out.println(config.getProperty(\"port\"));"
  ],
  "options": ["8080", "null", "ClassCastException"],
  "answer": 1,
  "output": ["null"],
  "why": "Properties extends Hashtable, so it inherits put, which takes any object. getProperty only returns String values, so the Integer is ignored. Extending a class hands callers every method it has, even ones that break your rules."
}
```

## In the interview

### "Why favor composition over inheritance?"

Inheritance ties a subclass to its parent's implementation, not just its interface. The classic case is a `HashSet` subclass that counts adds by overriding `add` and `addAll`: adding three elements counts six, because the inherited `addAll` calls `add` internally. That self-use isn't in the parent's contract, so a new release can change it and break subclasses that never changed. With composition, my class holds a `Set` in a field, implements `Set`, and forwards every call. It depends only on the interface, can wrap any implementation, and the wrapped set's internal calls never reach my code.

**Next they ask:** "What does composition cost you?" A forwarding method for everything in the interface, which an IDE can generate, and the wrapper isn't the wrapped class, so it can't go where a `HashSet` specifically is required.

### "When is inheritance the right choice?"

When two things hold. The subclass is a true subtype: it keeps every promise the parent makes, so it works anywhere the parent is expected. And the parent was designed for extension: usually abstract, with documented hooks it calls on purpose, like `AbstractList`, where a read-only list needs only `get` and `size`. Inheritance between classes I own is also fine, because I can change both together. A class I don't control that wasn't built for subclassing should be wrapped, and my own classes that aren't built for it should be `final`.

**Next they ask:** "So is Template Method a bad pattern?" No. It's inheritance from a base class built for it, whose hooks are called on purpose; Strategy solves the same problem with composition, and [lesson 58](/learn/oop-java/58-template-method) compares the two.

> [!INTERVIEW]
> Name the mechanism, not the slogan. "The subclass depends on the parent's self-use, which isn't in its contract" is a much stronger answer than "composition is more flexible", and the counting set proves it in ten seconds.

## Key takeaways

- Extending a class makes your code depend on how the parent is written, including which of its methods call each other, and none of that is in its contract.
- Self-use is the trap: an override that the parent's own methods call runs at moments you didn't plan for, so `addAll` counted every element twice.
- A parent can change under you: Java 21's new `LinkedHashSet` methods skip every older subclass's `add` override.
- Composition keeps the other object in a field and forwards calls to it, so that object's internal calls stay inside it and never reach your code.
- A wrapper that implements the interface works anywhere the interface does, can wrap any implementation, and depends only on the interface's promises.
- Use inheritance for a true is-a when the parent is designed for extension or you own both classes; otherwise wrap, and make classes not built for extension `final`.

## Test your knowledge

```lesson-check
{
  "id": "oop-35-why-six",
  "label": "Quick check",
  "question": "InstrumentedHashSet counts in both add and addAll. Why does addAll of 3 elements count 6?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "addAll stores every element twice.", "feedback": "No. The set holds 3 elements, as it should. Only the counter is wrong." },
    { "id": "b", "text": "HashSet's inherited addAll calls add for each element, and that call runs your override.", "feedback": "Correct. The call on this is dispatched from the object's class, which is your subclass." },
    { "id": "c", "text": "super.addAll calls your addAll a second time.", "feedback": "No. super.addAll runs the parent's addAll. It's the add calls inside it that come back to you." }
  ]
}
```

```lesson-check
{
  "id": "oop-35-wrapper-count",
  "label": "Quick check",
  "question": "The wrapper also counts in both add and addAll. Why does it count 3 for the same call?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Its addAll has @Override, so the parent's loop is skipped.", "feedback": "No. The subclass used @Override too and still counted 6. The annotation changes nothing at run time." },
    { "id": "b", "text": "The wrapped HashSet's addAll no longer calls add.", "feedback": "No. It still does, but it calls add on itself, the HashSet, not on the wrapper." },
    { "id": "c", "text": "set.addAll runs on the wrapped HashSet, whose loop calls the HashSet's own add, not yours.", "feedback": "Correct. The internal calls stay inside the other object, so your code is never called back." }
  ]
}
```

```lesson-check
{
  "id": "oop-35-when-extends",
  "label": "Quick check",
  "question": "Which of these is the best case for extends?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "An abstract class built for subclassing, whose documentation names the hooks you fill in", "feedback": "Correct. Its self-use is deliberate and documented, so overriding the hooks is safe." },
    { "id": "b", "text": "A library's concrete class, to add logging around a few of its methods", "feedback": "No. Your overrides would depend on its undocumented self-use. Wrap it instead." },
    { "id": "c", "text": "Any class whose helper methods you want to reuse", "feedback": "No. Reuse alone doesn't make an is-a. Hold the object in a field and call it." }
  ]
}
```
