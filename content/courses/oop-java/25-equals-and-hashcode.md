---
title: "equals and hashCode: the contract hash collections rely on"
description: "Why equal objects must have equal hash codes, how a HashSet uses the hash to pick a bucket before equals runs, how to write both methods, and why a key that changes gets lost."
section: "What Every Class Must Get Right"
order: 25
---

[Lesson 04](/learn/oop-java/04-identity-and-equality) ended with a rule: a class that overrides `equals` must also override `hashCode`. Here is what happens when a class skips the second half. This `Point` overrides `equals` to compare `x` and `y`, and nothing else:

```java
Point p = new Point(1, 2);
Point q = new Point(1, 2);
System.out.println(p.equals(q));               // true
System.out.println(List.of(p).contains(q));    // true

Set<Point> set = new HashSet<>();
set.add(p);
System.out.println(set.contains(q));           // false
```

`p` and `q` are equal, and the list agrees. The set, holding the very same `p`, says `q` isn't there. A list and a set search in different ways, and once you see how a set searches, the rule from lesson 04 explains itself.

> [!IDEA]
> Equal objects must have equal hash codes, because a HashSet or HashMap uses the hash to decide where to look before it ever calls equals.

## A HashSet looks in one bucket, not everywhere

A list finds `q` by calling `equals` on every element in turn. That's fine for ten elements and slow for a million. A `HashSet` avoids the walk. It keeps an array of slots called buckets (a new set has 16), and every element lives in one of them. Which one is decided by a number the element computes about itself: its hash code, the `int` that `hashCode()` returns.

So every lookup has two stages. First the set calls `hashCode()` on the object you are looking for and turns the number into a bucket index. Then it calls `equals` only on the few elements already in that bucket. Think of a post room with one pigeonhole per flat: you go to the pigeonhole for flat 2, then read the names on the letters inside. The hash code is the flat number, and `equals` is reading the name.

Our `Point` doesn't override `hashCode`, so it inherits the one from `Object`. That version knows nothing about `x` and `y`: it gives each object its own number, called the identity hash. Two equal Points get two different numbers. Here is the program from the top, in full:

```java title="Point.java"
public class Point {
    final int x;
    final int y;

    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Point other && x == other.x && y == other.y;
    }
}
```

```java title="Main.java"
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class Main {
    public static void main(String[] args) {
        Point p = new Point(1, 2);
        Point q = new Point(1, 2);
        Set<Point> set = new HashSet<>();
        set.add(p);
        System.out.println(p.equals(q));
        System.out.println(List.of(p).contains(q));
        System.out.println(set.contains(q));
        set.add(q);
        System.out.println(set.size());
    }
}
```

```text title="Output"
true
true
false
2
```

The last line is the worst one. `set.add(q)` went to `q`'s own bucket, found it empty and stored `q`, so the set now holds two equal Points, which a set must never do.

Step through the set to watch both stages. The JVM chooses identity hashes, so the bucket numbers in the first two steps are examples; the ones from `Objects.hash` are real.

```hash-buckets
{
  "title": "A lookup searches one bucket",
  "buckets": 16,
  "steps": [
    {
      "op": "set.add(p)",
      "hash": "identity hash, not from x or y → bucket 6",
      "entries": { "6": ["Point(1,2)"] },
      "probe": { "bucket": 6, "result": "added" },
      "caption": "Point has no hashCode of its own, so the bucket comes from Object's identity hash, a number the JVM picks for p."
    },
    {
      "op": "set.contains(q)",
      "hash": "identity hash, not from x or y → bucket 11",
      "entries": { "6": ["Point(1,2)"] },
      "probe": { "bucket": 11, "result": "missing" },
      "caption": "q gets its own identity hash and a different bucket. Bucket 11 is empty, so equals is never called."
    },
    {
      "op": "set.add(p)",
      "hash": "Objects.hash(1, 2) = 994 → bucket 2",
      "entries": { "2": ["Point(1,2)"] },
      "probe": { "bucket": 2, "result": "added" },
      "caption": "A fresh set, and Point now overrides hashCode with Objects.hash(x, y). The bucket depends only on the coordinates."
    },
    {
      "op": "set.contains(q)",
      "hash": "Objects.hash(1, 2) = 994 → bucket 2",
      "entries": { "2": ["Point(1,2)"] },
      "probe": { "bucket": 2, "compare": ["Point(1,2)"], "result": "found" },
      "caption": "Equal coordinates pick the same bucket. equals runs on the one Point there and confirms the match."
    }
  ]
}
```

The hash decides where to look, and `equals` only judges what it finds there. `HashMap` even stores each entry's hash beside it and compares those numbers before calling `equals`, so Points with different hashes never match, even when they share a bucket.

## The contract: what the two methods promise

The documentation of `Object` spells out what every `equals` and `hashCode` must do. Collections are written against these promises, so a class that breaks one gets wrong answers from code it never wrote. For `equals`:

| Promise | It means |
| --- | --- |
| reflexive | `x.equals(x)` is true |
| symmetric | `x.equals(y)` and `y.equals(x)` give the same answer |
| transitive | if `x` equals `y` and `y` equals `z`, then `x` equals `z` |
| consistent | the answer changes only if a field that `equals` uses changes |
| null | `x.equals(null)` is false, and doesn't throw |

And for `hashCode`:

1. Asked twice about an object that hasn't changed, it returns the same number.
2. Two objects that are equal by `equals` return the same number.
3. Two objects that are not equal may still return the same number. That's called a collision, and it's allowed.

Rule 2 is the one the lookup depends on: the set uses the hash to choose a bucket, so if equal objects could have different hashes, it would search the wrong one. Rule 3 is why the reverse isn't required. A bucket may hold several objects, and `equals` tells them apart. Collisions cost speed, not correctness, so a good hash spreads objects over many buckets.

## Writing equals in five steps

Lesson 04 wrote `equals` in one line. Here it is in its long form, one step per line, with a `hashCode` built from the same fields:

```java title="Point.java"
import java.util.Objects;

public class Point {
    private final int x;
    private final int y;

    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;                    // 1. the same object
        if (o == null) return false;                   // 2. never equal to null
        if (getClass() != o.getClass()) return false;  // 3. the same class
        Point other = (Point) o;                       // 4. cast
        return x == other.x && y == other.y;           // 5. compare the fields
    }

    @Override
    public int hashCode() {
        return Objects.hash(x, y);
    }
}
```

```java title="Main.java"
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

public class Main {
    public static void main(String[] args) {
        Point p = new Point(1, 2);
        Set<Point> set = new HashSet<>();
        set.add(p);
        System.out.println(set.contains(new Point(1, 2)));
        System.out.println(p.equals(null) + " " + p.equals("(1, 2)"));
        System.out.println(p.hashCode() + " " + Objects.hash(1, 2));
        System.out.println(new Point(2, 1).hashCode());
    }
}
```

```text title="Output"
true
false false
994 994
1024
```

Each step has a reason:

1. `this == o` answers the cheapest case first: an object always equals itself.
2. `o == null` keeps the promise that nothing equals null. Without it, step 3 would throw a NullPointerException on `o.getClass()`.
3. `getClass()` returns the object's run-time class, so a Point can only equal another Point, never the String `"(1, 2)"`.
4. The cast is safe now, because step 3 proved `o` is a Point.
5. Compare the fields that make up the meaning: `==` for primitives, and `Objects.equals(a, b)` for fields that are objects, since it copes with null ([lesson 04](/learn/oop-java/04-identity-and-equality)).

`Objects.hash(x, y)` starts at 1 and, for each field in turn, multiplies by 31 and adds the field's hash code, which for an `int` is the value itself. So (1, 2) gives 31 × (31 × 1 + 1) + 2 = 994, and the multiplying makes order matter, which is why (2, 1) gives 1024. Build it from the same fields `equals` compares. A field that `equals` ignores must stay out of `hashCode`, or two equal objects could differ in that field and get different hashes.

> [!TIP]
> Your IDE can generate both methods, and a record writes them for you ([lesson 29](/learn/oop-java/29-records)). Learn the five steps anyway: interviewers ask you to write `equals` by hand.

The one-liner from lesson 04, `o instanceof Point other && ...`, does steps 2 to 4 at once, because `instanceof` is false for null, checks the type and names the cast result. But it checks the type differently from step 3, and the difference matters once there is a subclass.

## getClass() or instanceof: the subclass question

`getClass()` demands exactly the same class, while `instanceof Point` accepts any Point, subclasses included. Here `ColorPoint` extends Point with a color and compares it in its own `equals`. Point uses `instanceof`:

```java title="Point.java"
import java.util.Objects;

public class Point {
    final int x;
    final int y;

    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Point other && x == other.x && y == other.y;
    }

    @Override
    public int hashCode() {
        return Objects.hash(x, y);
    }
}
```

```java title="ColorPoint.java"
public class ColorPoint extends Point {
    final String color;

    ColorPoint(int x, int y, String color) {
        super(x, y);
        this.color = color;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof ColorPoint other
                && super.equals(other)
                && color.equals(other.color);
    }
}
```

```java title="Main.java"
import java.util.HashSet;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Point p = new Point(1, 2);
        ColorPoint red = new ColorPoint(1, 2, "red");
        System.out.println(p.equals(red));
        System.out.println(red.equals(p));
        System.out.println(new HashSet<>(List.of(p, red)).size());
        System.out.println(new HashSet<>(List.of(red, p)).size());
    }
}
```

```text title="Output"
true
false
2
1
```

`p.equals(red)` asks Point's question, "is it a Point with my coordinates?", and a ColorPoint is a Point, so the answer is yes. `red.equals(p)` asks ColorPoint's question, "is it a ColorPoint?", and `p` isn't. Symmetry is broken, and the last two lines show the cost. When a set adds the second object, it asks that object's `equals` about the one already inside, so the same two objects make a set of two or a set of one, depending on the order.

Now switch Point's `equals` to the `getClass()` check from the five steps. ColorPoint stays exactly as it is. Predict the line before you reveal it:

```predict-output
{
  "title": "Point checks getClass() instead",
  "code": [
    "import java.util.Objects;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Point p = new Point(1, 2);",
    "        ColorPoint red = new ColorPoint(1, 2, \"red\");",
    "        System.out.println(p.equals(red) + \" \" + red.equals(p));",
    "    }",
    "}",
    "",
    "class Point {",
    "    final int x, y;",
    "    Point(int x, int y) { this.x = x; this.y = y; }",
    "    @Override public boolean equals(Object o) {",
    "        if (o == null || getClass() != o.getClass()) return false;",
    "        Point other = (Point) o;",
    "        return x == other.x && y == other.y;",
    "    }",
    "    @Override public int hashCode() { return Objects.hash(x, y); }",
    "}"
  ],
  "options": ["true true", "true false", "false false"],
  "answer": 2,
  "output": ["false false"],
  "why": "Point now demands exactly the same class, so a ColorPoint never equals a plain Point, whichever side asks. Both directions agree again."
}
```

`getClass()` has a price of its own: a subclass object never equals a parent object, even when the subclass adds no fields and changes nothing about what equal means. That breaks the idea that a subclass object can stand in wherever its parent is expected ([lesson 41](/learn/oop-java/41-liskov-substitution)).

| | `instanceof` | `getClass()` |
| --- | --- | --- |
| A subclass object can equal a parent object | yes | never |
| Symmetric when a subclass adds a field to `equals` | no | yes |
| The safe choice when | the class is `final` | subclasses may add fields |

No version of `equals` lets a subclass add a field to equality and still keep every promise. So the usual advice sidesteps the question: make a value class like Point `final` ([lesson 17](/learn/oop-java/17-final)), so nothing can extend it, and use `instanceof`. Records work exactly this way. If you need a colored point, give a new class a Point field instead of extending Point ([lesson 35](/learn/oop-java/35-composition-over-inheritance)).

## A key that changes gets lost

The bucket is chosen once, when an object goes in. A HashSet is a HashMap underneath, with its elements stored as the map's keys, and the map keeps each entry's hash and never recomputes it. So if a field that `hashCode` uses changes while the object is inside, the object stays filed under its old hash. This Point's fields aren't final:

```java title="Point.java"
import java.util.Objects;

public class Point {
    int x;
    int y;

    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Point other && x == other.x && y == other.y;
    }

    @Override
    public int hashCode() {
        return Objects.hash(x, y);
    }
}
```

```java title="Main.java"
import java.util.HashSet;
import java.util.Set;

public class Main {
    public static void main(String[] args) {
        Point p = new Point(1, 2);
        Set<Point> set = new HashSet<>();
        set.add(p);
        p.x = 5;
        System.out.println(set.contains(p));
        System.out.println(set.contains(new Point(1, 2)));
        System.out.println(set.remove(p));
        System.out.println(set.size());
        for (Point each : set) {
            System.out.println(each == p);
        }
    }
}
```

```text title="Output"
false
false
false
1
true
```

The set can't find `p`, can't find a Point with its old coordinates, and can't remove it, yet the loop shows `p` is still inside. Step through to see where each lookup goes:

```hash-buckets
{
  "title": "A key that changes is stranded",
  "buckets": 16,
  "steps": [
    {
      "op": "set.add(p)",
      "hash": "Objects.hash(1, 2) = 994 → bucket 2",
      "entries": { "2": ["Point(1,2)"] },
      "probe": { "bucket": 2, "result": "added" },
      "caption": "p is filed in bucket 2, and the set stores the hash 994 beside it."
    },
    {
      "op": "p.x = 5",
      "hash": "now Objects.hash(5, 2) = 1118 → bucket 14",
      "entries": { "2": [{ "label": "Point(5,2)", "stranded": true }] },
      "caption": "The object changes inside the set. Nothing moves it: it stays in bucket 2, but its hash now points at bucket 14."
    },
    {
      "op": "set.contains(p)",
      "hash": "Objects.hash(5, 2) = 1118 → bucket 14",
      "entries": { "2": [{ "label": "Point(5,2)", "stranded": true }] },
      "probe": { "bucket": 14, "result": "missing" },
      "caption": "The lookup goes where the new hash points. Bucket 14 is empty, so the set says p isn't there."
    },
    {
      "op": "set.contains(new Point(1, 2))",
      "hash": "Objects.hash(1, 2) = 994 → bucket 2",
      "entries": { "2": [{ "label": "Point(5,2)", "stranded": true }] },
      "probe": { "bucket": 2, "compare": ["Point(5,2)"], "result": "missing" },
      "caption": "The old coordinates find the right bucket and the stored hash matches, but equals compares (1, 2) with (5, 2) and says no."
    },
    {
      "op": "set.remove(p)",
      "hash": "Objects.hash(5, 2) = 1118 → bucket 14",
      "entries": { "2": [{ "label": "Point(5,2)", "stranded": true }] },
      "probe": { "bucket": 14, "result": "missing" },
      "caption": "remove searches bucket 14 too, so it fails. The object is still in the set, and no lookup can reach it."
    }
  ]
}
```

An entry like this is stranded: it sits in one bucket while its hash points at another. No lookup reaches it, so it stays for as long as the set lives, which in a long-running cache is a slow memory leak.

The fix is to keep hash keys immutable: make every field that `equals` and `hashCode` use `final` ([lesson 12](/learn/oop-java/12-immutability)), as `String` and `Integer` do. If an object in a set really must change, remove it, change it, then add it again. Putting this section and the last one together gives the Point to write by default:

```java title="Good: A final class with final fields, instanceof and Objects.hash"
import java.util.Objects;

public final class Point {
    private final int x;
    private final int y;

    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Point other && x == other.x && y == other.y;
    }

    @Override
    public int hashCode() {
        return Objects.hash(x, y);
    }
}
```

## Common mistakes

Each of these comes up in interviews. Commit to an answer before you reveal it.

```predict-output
{
  "title": "An equals that takes a Point",
  "code": [
    "import java.util.List;",
    "import java.util.Objects;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Point p = new Point(1, 2);",
    "        System.out.println(p.equals(new Point(1, 2)));",
    "        System.out.println(List.of(p).contains(new Point(1, 2)));",
    "    }",
    "}",
    "",
    "class Point {",
    "    final int x, y;",
    "    Point(int x, int y) { this.x = x; this.y = y; }",
    "    public boolean equals(Point o) { return x == o.x && y == o.y; }",
    "    @Override public int hashCode() { return Objects.hash(x, y); }",
    "}"
  ],
  "options": ["true, then true", "true, then false", "false, then false"],
  "answer": 1,
  "output": ["true", "false"],
  "why": "equals(Point) is an overload, a second method beside Object's equals(Object). Collections call equals(Object), which still checks identity. @Override on it would not compile, and that would have caught the bug."
}
```

```predict-output
{
  "title": "hashCode without equals",
  "code": [
    "import java.util.HashSet;",
    "import java.util.Objects;",
    "import java.util.Set;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Set<Point> set = new HashSet<>();",
    "        set.add(new Point(1, 2));",
    "        set.add(new Point(1, 2));",
    "        System.out.println(set.size());",
    "    }",
    "}",
    "",
    "class Point {",
    "    final int x, y;",
    "    Point(int x, int y) { this.x = x; this.y = y; }",
    "    @Override public int hashCode() { return Objects.hash(x, y); }",
    "}"
  ],
  "options": ["1", "2", "Compile error"],
  "answer": 1,
  "output": ["2"],
  "why": "Both Points reach bucket 2, but the inherited equals checks identity, and these are two objects. So the set keeps both. Each method is useless without the other."
}
```

```predict-output
{
  "title": "A hashCode that always returns 42",
  "code": [
    "import java.util.HashSet;",
    "import java.util.Set;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Set<Point> set = new HashSet<>();",
    "        set.add(new Point(1, 2));",
    "        set.add(new Point(3, 4));",
    "        System.out.println(set.contains(new Point(3, 4)));",
    "    }",
    "}",
    "",
    "class Point {",
    "    final int x, y;",
    "    Point(int x, int y) { this.x = x; this.y = y; }",
    "    @Override public boolean equals(Object o) {",
    "        return o instanceof Point p && x == p.x && y == p.y;",
    "    }",
    "    @Override public int hashCode() { return 42; }",
    "}"
  ],
  "options": ["true", "false", "IllegalStateException"],
  "answer": 0,
  "output": ["true"],
  "why": "It keeps the contract: equal Points get equal hashes. But every Point collides in one bucket, so each lookup calls equals on all of them, and the set is as slow as a list."
}
```

```predict-output
{
  "title": "A map key that changes",
  "code": [
    "Map<Point, String> owners = new HashMap<>();",
    "Point home = new Point(1, 2);",
    "owners.put(home, \"Asha\");",
    "home.x = 9;",
    "System.out.println(owners.get(home) + \" \" + owners.size());"
  ],
  "options": ["Asha 1", "null 1", "null 0"],
  "answer": 1,
  "output": ["null 1"],
  "why": "Point here is the one with non-final fields. get hashes (9, 2) and searches a bucket the entry isn't in. The entry is still in the map, filed under the hash of (1, 2)."
}
```

## In the interview

### "What is the equals and hashCode contract? What happens if you override only one?"

If two objects are equal by `equals`, they must return the same `hashCode`. Unequal objects may share a hash, a collision, and `equals` sorts those out. The rule exists because HashMap and HashSet use the hash to pick a bucket and only call `equals` on what is in it. Override only `equals`, and two equal Points keep different identity hashes, so `contains` misses and the set accepts a duplicate. Override only `hashCode`, and they reach the same bucket, but the inherited `equals` checks identity and still says they differ. So I override both, from the same fields.

**Next they ask:** "Why should a HashMap key be immutable?" The map files each key under the hash it had when it was put in. If a field that `hashCode` uses changes, lookups compute a new hash and search the wrong bucket, so `get` returns null and `remove` fails while the entry stays in the map.

### "Should equals use getClass() or instanceof?"

`instanceof` lets a subclass object equal a parent object, which breaks symmetry as soon as a subclass adds a field to `equals`: the parent says yes and the subclass says no. `getClass()` keeps `equals` symmetric, but then a subclass object never equals its parent, even when it adds nothing. My default is to make value classes final and use `instanceof`, which is what records do, and to use composition rather than extend a class that defines `equals`.

**Next they ask:** "What does a record give you here?" It generates `equals` and `hashCode` from its components, and a record is final, so the subclass problem can't arise.

## Key takeaways

- A HashSet or HashMap uses `hashCode` to pick a bucket, then calls `equals` only on the entries in that bucket.
- Equal objects must have equal hash codes. Unequal objects may collide, which costs speed, not correctness.
- Override `equals` and `hashCode` together, from the same fields; with only one, equal objects go missing or get stored twice.
- A correct `equals` checks the same object, null, the class, then casts and compares fields; `Objects.hash` of those fields makes a matching `hashCode`.
- `instanceof` in a class that can be extended breaks symmetry once a subclass adds a field, so make value classes final, or use `getClass()`.
- Never change a field that `hashCode` uses while the object sits in a hash collection: the entry gets stranded in the wrong bucket.

## Test your knowledge

```lesson-check
{
  "id": "oop-25-only-equals",
  "label": "Quick check",
  "question": "Point overrides equals but not hashCode. After set.add(new Point(1, 2)) on a HashSet, what does set.contains(new Point(1, 2)) return?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "true, because equals says the two Points are equal", "feedback": "No. equals never runs: the lookup goes to the bucket of the second Point's own identity hash, and the first Point isn't there." },
    { "id": "b", "text": "false", "feedback": "Correct. The two Points have different identity hashes, so the set searches a bucket that doesn't hold the first one." },
    { "id": "c", "text": "It doesn't compile, because HashSet needs a hashCode", "feedback": "No. Every class inherits hashCode from Object, so it compiles. It just hashes by identity." }
  ]
}
```

```lesson-check
{
  "id": "oop-25-collision",
  "label": "Quick check",
  "question": "Two Points that are not equal return the same hashCode. What does that mean?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "hashCode breaks the contract and must be fixed", "feedback": "No. The contract only forbids equal objects with different hashes. Unequal objects may collide." },
    { "id": "b", "text": "A HashSet will keep only one of them", "feedback": "No. They share a bucket, but equals says they differ, so the set keeps both." },
    { "id": "c", "text": "Nothing is wrong: they share a bucket, and equals tells them apart", "feedback": "Correct. A collision costs a little speed, never correctness." }
  ]
}
```

```lesson-check
{
  "id": "oop-25-mutable-key",
  "label": "Quick check",
  "question": "A Point is a key in a HashMap. Then its x field changes. Why does map.get(thatPoint) now return null?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "get hashes the new x and y, so it searches a bucket the entry isn't in", "feedback": "Correct. The entry is still filed under the hash it had when it was put in." },
    { "id": "b", "text": "The map removed the entry when its key changed", "feedback": "No. The map can't see the change. The entry is still there, and size() still counts it." },
    { "id": "c", "text": "get compares keys with ==, and the key is now a different object", "feedback": "No. It is the same object, and get uses hashCode and then equals. The problem is which bucket it searches." }
  ]
}
```
