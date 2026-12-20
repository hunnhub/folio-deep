---
title: "Identity and equality: == vs equals"
description: "Why two equal-looking objects fail ==, what equals really compares, and how the String pool and the Integer cache make == look right when it isn't."
section: "Objects and Memory"
order: 4
---

Here are two pairs of equal numbers, compared the same way:

```java
Integer a = 127, b = 127;
Integer c = 128, d = 128;
System.out.println(a == b);   // true
System.out.println(c == d);   // false
```

One number apart, and the answer flips. Nothing here is random, and Strings have their own version of this puzzle that interviewers love. Both come down to one distinction: asking whether two things are the same object is a different question from asking whether they mean the same thing, and Java gives each question its own tool.

> [!IDEA]
> `==` asks whether two references lead to the same object. `equals` asks whether two objects mean the same thing, and it only does that when their class defines it.

## Same object, or same meaning?

Picture two banknotes of the same value. They are equal, because either one pays for the same coffee. They are not the same note, because each carries its own serial number. A shop only cares about the value. A detective tracing one stolen note cares about which note it is.

Java has a word and a tool for each question. Being one particular object is called identity, and `==` checks it: on two references, `==` is true only when both arrows lead to the same object ([lesson 03](/learn/oop-java/03-references)). Meaning the same thing is called equality, and the `equals` method checks it, the way the shop compares values.

On primitives, `==` simply compares the values, because a primitive variable holds its value directly. The surprises all come from objects.

| | `==` | `equals(...)` |
| --- | --- | --- |
| The question | same object? | same meaning? |
| On `int`, `long`, `boolean` | compares the values | can't be called: primitives have no methods |
| On objects | compares the references | whatever the class defines; by default, identity |

## Two Points with equal fields are still two objects

Here is a `Point` with two fields and no methods of its own. Guess the three lines before you read the output.

```java title="Points.java"
public class Points {
    public static void main(String[] args) {
        Point p = new Point(1, 2);
        Point q = new Point(1, 2);
        Point r = p;
        System.out.println(p == q);
        System.out.println(p.equals(q));
        System.out.println(p == r);
    }
}

class Point {
    final int x;
    final int y;
    Point(int x, int y) { this.x = x; this.y = y; }
}
```

```text title="Output"
false
false
true
```

The middle line surprises most people. Step through the same code and watch where the arrows land.

```heap-view
{
  "title": "Two equal Points, two objects",
  "code": [
    "Point p = new Point(1, 2);",
    "Point q = new Point(1, 2);",
    "Point r = p;",
    "System.out.println(p == q);",
    "System.out.println(p.equals(q));",
    "System.out.println(p == r);"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "new builds a Point with x 1 and y 2. p holds an arrow to it.",
      "stack": [{ "frame": "main", "vars": { "p": "@pt1" } }],
      "heap": [{ "id": "pt1", "class": "Point", "fields": { "x": 1, "y": 2 } }]
    },
    {
      "line": 2,
      "caption": "A second new builds a second Point. The same numbers inside, but a separate object.",
      "stack": [{ "frame": "main", "vars": { "p": "@pt1", "q": "@pt2" } }],
      "heap": [
        { "id": "pt1", "class": "Point", "fields": { "x": 1, "y": 2 } },
        { "id": "pt2", "class": "Point", "fields": { "x": 1, "y": 2 } }
      ]
    },
    {
      "line": 3,
      "caption": "r = p copies the arrow. r and p now lead to one Point.",
      "stack": [{ "frame": "main", "vars": { "p": "@pt1", "q": "@pt2", "r": "@pt1" } }],
      "heap": [
        { "id": "pt1", "class": "Point", "fields": { "x": 1, "y": 2 } },
        { "id": "pt2", "class": "Point", "fields": { "x": 1, "y": 2 } }
      ]
    },
    {
      "line": 4,
      "caption": "== compares arrows, never fields. p and q lead to different objects, so it prints false.",
      "stack": [{ "frame": "main", "vars": { "p": "@pt1", "q": "@pt2", "r": "@pt1" } }],
      "heap": [
        { "id": "pt1", "class": "Point", "fields": { "x": 1, "y": 2 } },
        { "id": "pt2", "class": "Point", "fields": { "x": 1, "y": 2 } }
      ],
      "out": ["false"]
    },
    {
      "line": 5,
      "caption": "Point has no equals of its own, so the one inherited from Object runs, and it only checks ==.",
      "stack": [{ "frame": "main", "vars": { "p": "@pt1", "q": "@pt2", "r": "@pt1" } }],
      "heap": [
        { "id": "pt1", "class": "Point", "fields": { "x": 1, "y": 2 } },
        { "id": "pt2", "class": "Point", "fields": { "x": 1, "y": 2 } }
      ],
      "out": ["false"]
    },
    {
      "line": 6,
      "caption": "p and r lead to the same object. That is identity, the only thing == looks at.",
      "stack": [{ "frame": "main", "vars": { "p": "@pt1", "q": "@pt2", "r": "@pt1" } }],
      "heap": [
        { "id": "pt1", "class": "Point", "fields": { "x": 1, "y": 2 } },
        { "id": "pt2", "class": "Point", "fields": { "x": 1, "y": 2 } }
      ],
      "out": ["true"]
    }
  ]
}
```

Every class inherits `equals` from `Object`, the class at the top of every class tree in Java. `Object` can't know what makes two Points, two Dogs or two Accounts alike, so its version checks the only thing it can: in the JDK's source it is the single line `return (this == obj);`. Until `Point` says otherwise, `p.equals(q)` asks exactly what `p == q` asks.

## A class decides what equal means

To make `equals` compare meaning, a class overrides it: it declares its own `equals(Object o)` with the same signature, which replaces the inherited one. For a Point, the meaning is its two coordinates. The example has two files, so switch tabs to see `Main.java`.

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

```java title="Main.java"
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Point p = new Point(1, 2);
        Point q = new Point(1, 2);
        System.out.println(p == q);
        System.out.println(p.equals(q));
        System.out.println(p.equals(new Point(2, 1)));
        System.out.println(List.of(p).contains(q));
    }
}
```

```text title="Output"
false
true
false
true
```

Now `p.equals(q)` is true, and `p == q` is still false, because there are still two objects. Overriding `equals` changes what `equals` answers, never what `==` does.

Read the method from left to right. `o instanceof Point other` is false for `null` and for anything that isn't a Point, and when it's true it names the Point `other` (a form of `instanceof` from Java 16, covered in [lesson 21](/learn/oop-java/21-casting-and-pattern-matching)). Then the coordinates are compared with `==`, which is right for `int` fields. The parameter must be `Object`: an `equals(Point other)` would be a second method beside the inherited one, not a replacement, and `@Override` makes the compiler check that.

The last line shows why this matters beyond your own code. `List.contains`, `indexOf` and `remove` all call `equals` to find a match, and `HashMap` and `HashSet` use it together with `hashCode`. Many JDK classes already define it: `String` compares characters, `Integer` compares the number inside, and a `List` compares its elements in order.

> [!NOTE]
> A class that overrides `equals` must also override `hashCode`, the number `HashMap` and `HashSet` use to decide where to look, which is why `Point` does. [Lesson 25](/learn/oop-java/25-equals-and-hashcode) explains the rule and how to write both properly.

## Why == sometimes works for Strings

Strings are objects, so `==` on two strings compares references, just as it did for Points. Yet `s1 == s2` often prints true, which is how many people come to believe it works. Step through and watch where each String lives.

```heap-view
{
  "title": "Two literals share one String, new makes another",
  "code": [
    "String s1 = \"hi\";",
    "String s2 = \"hi\";",
    "String s3 = new String(\"hi\");",
    "System.out.println(s1 == s2);",
    "System.out.println(s1 == s3);",
    "System.out.println(s1.equals(s3));"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "A string literal lives in the String pool. s1 points at the pooled String.",
      "stack": [{ "frame": "main", "vars": { "s1": "@lit" } }],
      "heap": [{ "id": "lit", "class": "String", "fields": { "value": "\"hi\"" }, "pool": true }]
    },
    {
      "line": 2,
      "caption": "The same literal again gives an arrow to the same pooled object. No new String is made.",
      "stack": [{ "frame": "main", "vars": { "s1": "@lit", "s2": "@lit" } }],
      "heap": [{ "id": "lit", "class": "String", "fields": { "value": "\"hi\"" }, "pool": true }]
    },
    {
      "line": 3,
      "caption": "new always builds a fresh String outside the pool, even with the same characters.",
      "stack": [{ "frame": "main", "vars": { "s1": "@lit", "s2": "@lit", "s3": "@copy" } }],
      "heap": [
        { "id": "lit", "class": "String", "fields": { "value": "\"hi\"" }, "pool": true },
        { "id": "copy", "class": "String", "fields": { "value": "\"hi\"" } }
      ]
    },
    {
      "line": 4,
      "caption": "s1 and s2 lead to one object, so == is true.",
      "stack": [{ "frame": "main", "vars": { "s1": "@lit", "s2": "@lit", "s3": "@copy" } }],
      "heap": [
        { "id": "lit", "class": "String", "fields": { "value": "\"hi\"" }, "pool": true },
        { "id": "copy", "class": "String", "fields": { "value": "\"hi\"" } }
      ],
      "out": ["true"]
    },
    {
      "line": 5,
      "caption": "s3 leads to a different object, so == is false, although the characters match.",
      "stack": [{ "frame": "main", "vars": { "s1": "@lit", "s2": "@lit", "s3": "@copy" } }],
      "heap": [
        { "id": "lit", "class": "String", "fields": { "value": "\"hi\"" }, "pool": true },
        { "id": "copy", "class": "String", "fields": { "value": "\"hi\"" } }
      ],
      "out": ["false"]
    },
    {
      "line": 6,
      "caption": "String overrides equals to compare characters, so equals is true for any two strings that spell the same.",
      "stack": [{ "frame": "main", "vars": { "s1": "@lit", "s2": "@lit", "s3": "@copy" } }],
      "heap": [
        { "id": "lit", "class": "String", "fields": { "value": "\"hi\"" }, "pool": true },
        { "id": "copy", "class": "String", "fields": { "value": "\"hi\"" } }
      ],
      "out": ["true"]
    }
  ]
}
```

A string literal is text in double quotes in your source code, like `"hi"`. Java keeps one shared String object for each distinct literal in an area of the heap called the String pool, and every `"hi"` in the program gets an arrow to that one object. Putting a string into the pool is called interning. Sharing is safe because a String can never change after it is created ([lesson 12](/learn/oop-java/12-immutability)), so nobody holding an arrow to the pooled `"hi"` can change it for everyone else.

Any string your program builds while it runs is a new object outside the pool, just like `s3`: one made with `new`, one read from a user, or one joined from a variable.

Joining is where it gets subtle. When every part of `"a" + "b"` is known at compile time, the compiler does the joining itself and writes the literal `"ab"` into the class file, so it goes to the pool like any other literal. Such an expression is called a compile-time constant: literals, and `final` variables set to them, combined with operators. As soon as an ordinary variable is involved, the joining happens at run time and makes a new String. This program tries both kinds of join:

```java title="Strings.java"
public class Strings {
    public static void main(String[] args) {
        String a = "a";
        String joined = a + "b";
        System.out.println("a" + "b" == "ab");
        System.out.println(joined == "ab");
        System.out.println(joined.equals("ab"));
        System.out.println(joined.intern() == "ab");
    }
}
```

```text title="Output"
true
false
true
true
```

The first comparison is a compile-time constant, folded into the pooled `"ab"`. In the second, `joined` was built at run time, so `==` is false even though `equals` is true. The last line uses `intern()`, which returns the pooled String with the same characters, adding one if the pool has none yet.

> [!WARNING]
> Compare strings with `equals`. `==` calls two equal strings a match only when they happen to be one object, such as two pooled literals, and a string read from a user, a file or a database is not.

## Small Integers come from a cache

`int` is a primitive, but collections such as `List<Integer>` can only hold objects. So each primitive type has a wrapper class whose objects hold one value: `Integer` for `int`, `Long` for `long`, and so on. When you write `Integer a = 127;`, Java wraps the number in an Integer for you, which is called autoboxing. Taking the number back out is unboxing.

Autoboxing calls `Integer.valueOf`, and `valueOf` doesn't always build a new object. Java creates one Integer for each value from -128 to 127 in advance and hands those out every time. Here is the puzzle from the top of the page, one variable per line:

```heap-view
{
  "title": "127 comes from the cache, 128 is built fresh",
  "code": [
    "Integer a = 127;",
    "Integer b = 127;",
    "Integer c = 128;",
    "Integer d = 128;",
    "System.out.println(a == b);",
    "System.out.println(c == d);",
    "System.out.println(c.equals(d));"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "Autoboxing calls Integer.valueOf(127). 127 is in the cached range, so valueOf returns the Integer made in advance.",
      "stack": [{ "frame": "main", "vars": { "a": "@i127" } }],
      "statics": [{ "class": "Integer.IntegerCache", "fields": { "cache[255]": "@i127" } }],
      "heap": [{ "id": "i127", "class": "Integer", "fields": { "value": 127 } }]
    },
    {
      "line": 2,
      "caption": "valueOf(127) returns the same cached object again. a and b are two arrows to one Integer.",
      "stack": [{ "frame": "main", "vars": { "a": "@i127", "b": "@i127" } }],
      "statics": [{ "class": "Integer.IntegerCache", "fields": { "cache[255]": "@i127" } }],
      "heap": [{ "id": "i127", "class": "Integer", "fields": { "value": 127 } }]
    },
    {
      "line": 3,
      "caption": "128 is outside the cache, so valueOf builds a new Integer.",
      "stack": [{ "frame": "main", "vars": { "a": "@i127", "b": "@i127", "c": "@c128" } }],
      "statics": [{ "class": "Integer.IntegerCache", "fields": { "cache[255]": "@i127" } }],
      "heap": [
        { "id": "i127", "class": "Integer", "fields": { "value": 127 } },
        { "id": "c128", "class": "Integer", "fields": { "value": 128 } }
      ]
    },
    {
      "line": 4,
      "caption": "Another 128 means another new Integer: the same value in two separate objects.",
      "stack": [{ "frame": "main", "vars": { "a": "@i127", "b": "@i127", "c": "@c128", "d": "@d128" } }],
      "statics": [{ "class": "Integer.IntegerCache", "fields": { "cache[255]": "@i127" } }],
      "heap": [
        { "id": "i127", "class": "Integer", "fields": { "value": 127 } },
        { "id": "c128", "class": "Integer", "fields": { "value": 128 } },
        { "id": "d128", "class": "Integer", "fields": { "value": 128 } }
      ]
    },
    {
      "line": 5,
      "caption": "a and b lead to one object, so == is true. The cache did that, not a comparison of numbers.",
      "stack": [{ "frame": "main", "vars": { "a": "@i127", "b": "@i127", "c": "@c128", "d": "@d128" } }],
      "statics": [{ "class": "Integer.IntegerCache", "fields": { "cache[255]": "@i127" } }],
      "heap": [
        { "id": "i127", "class": "Integer", "fields": { "value": 127 } },
        { "id": "c128", "class": "Integer", "fields": { "value": 128 } },
        { "id": "d128", "class": "Integer", "fields": { "value": 128 } }
      ],
      "out": ["true"]
    },
    {
      "line": 6,
      "caption": "c and d lead to two objects, so == is false, though both hold 128.",
      "stack": [{ "frame": "main", "vars": { "a": "@i127", "b": "@i127", "c": "@c128", "d": "@d128" } }],
      "statics": [{ "class": "Integer.IntegerCache", "fields": { "cache[255]": "@i127" } }],
      "heap": [
        { "id": "i127", "class": "Integer", "fields": { "value": 127 } },
        { "id": "c128", "class": "Integer", "fields": { "value": 128 } },
        { "id": "d128", "class": "Integer", "fields": { "value": 128 } }
      ],
      "out": ["false"]
    },
    {
      "line": 7,
      "caption": "Integer overrides equals to compare the numbers inside, so equals is true for any two 128s.",
      "stack": [{ "frame": "main", "vars": { "a": "@i127", "b": "@i127", "c": "@c128", "d": "@d128" } }],
      "statics": [{ "class": "Integer.IntegerCache", "fields": { "cache[255]": "@i127" } }],
      "heap": [
        { "id": "i127", "class": "Integer", "fields": { "value": 127 } },
        { "id": "c128", "class": "Integer", "fields": { "value": 128 } },
        { "id": "d128", "class": "Integer", "fields": { "value": 128 } }
      ],
      "out": ["true"]
    }
  ]
}
```

`==` never compared the numbers: the cache decided both answers. That makes this a nasty bug: tests use small values like 7 and 42, where `==` happens to work, and production then compares order ids in the thousands.

> [!NOTE]
> Java only promises the cache for -128 to 127. The JVM option `-XX:AutoBoxCacheMax` can make the Integer cache larger, so even whether 128 gives two objects depends on how the JVM was started.

## Choosing between == and equals

Every comparison you write asks one of the two questions, so pick the tool that asks the one you mean:

| You are comparing | Use | Why |
| --- | --- | --- |
| primitives such as `int` or `char` | `==` | the variables hold the values themselves |
| a reference with `null` | `== null` | the question is whether there is an object at all |
| enum constants | `==` | each constant is exactly one object ([lesson 30](/learn/oop-java/30-enums)) |
| strings, boxed numbers, your own classes | `equals` | you care about meaning, not which object |

`equals` has one trap of its own. `x.equals(y)` is a method call on `x`, so when `x` is null it throws a NullPointerException. When a value may be null, put the side you know isn't null first, or use `Objects.equals(a, b)`, which copes with null on either side and otherwise calls `a.equals(b)`. Here are the safe forms and the crash, with a key that isn't in the map:

```java title="NullSafe.java"
import java.util.Map;
import java.util.Objects;

public class NullSafe {
    public static void main(String[] args) {
        Map<String, String> owners = Map.of("Rex", "Asha");
        String owner = owners.get("Bo");
        System.out.println(owner == null);
        System.out.println("Asha".equals(owner));
        System.out.println(Objects.equals(owner, "Asha"));
        System.out.println(owners.get("Bo").equals("Asha"));
    }
}
```

```text title="Output"
true
false
false
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "String.equals(Object)" because the return value of "java.util.Map.get(Object)" is null
	at NullSafe.main(NullSafe.java:11)
```

The first three comparisons cope with the null that `get` returns. The last one calls `equals` on the null and crashes, and the message names `Map.get` as the source.

## Common mistakes

Each of these comes up in interviews. Commit to an answer before you reveal it.

```predict-output
{
  "title": "An Integer and an int",
  "code": [
    "Integer a = 128, b = 128;",
    "int c = 128;",
    "System.out.println(a == b);",
    "System.out.println(a == c);"
  ],
  "options": ["true, then true", "false, then false", "false, then true", "true, then false"],
  "answer": 2,
  "output": ["false", "true"],
  "why": "128 is outside the cache, so a and b are two Integer objects and == compares references. Against an int, a is unboxed, so == compares two numbers."
}
```

```predict-output
{
  "title": "Joined at compile time, or at run time",
  "code": [
    "String a = \"a\";",
    "final String b = \"b\";",
    "System.out.println(a + \"b\" == \"ab\");",
    "System.out.println(\"a\" + b == \"ab\");"
  ],
  "options": ["false, then false", "false, then true", "true, then true", "Compile error"],
  "answer": 1,
  "output": ["false", "true"],
  "why": "a is an ordinary variable, so a + \"b\" is joined at run time into a new String. b is final and set to a literal, so \"a\" + b is a compile-time constant: the pooled \"ab\"."
}
```

```predict-output
{
  "title": "Finding a Dog in a list",
  "code": [
    "import java.util.List;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        List<Dog> dogs = List.of(new Dog(\"Rex\"));",
    "        List<String> names = List.of(\"Rex\");",
    "        System.out.println(dogs.contains(new Dog(\"Rex\")));",
    "        System.out.println(names.contains(new String(\"Rex\")));",
    "    }",
    "}",
    "",
    "class Dog {",
    "    String name;",
    "    Dog(String name) { this.name = name; }",
    "}"
  ],
  "options": ["true, then true", "false, then true", "false, then false"],
  "answer": 1,
  "output": ["false", "true"],
  "why": "contains calls equals. Dog inherits Object's equals, which checks identity, and the new Dog is another object. String overrides equals to compare characters, so the copy matches."
}
```

## In the interview

### "What is the difference between == and equals()?"

`==` compares what two variables hold. For primitives that is the value, and for references it is the reference, so it is true only when both point at the same object: identity. `equals` is a method that asks whether two objects mean the same thing. Object's default version is just `this == obj`, so it compares content only in classes that override it, as String, Integer and the collections do. Two `new Point(1, 2)` are never `==`, and they are equal only if Point defines equals. So I use `==` for primitives, null checks and enums, and `equals` for everything else.

**Next they ask:** "If you override `equals`, what else must you override?" `hashCode`, so that equal objects get equal hash codes. Otherwise a `HashMap` or `HashSet` looks in the wrong place and misses an object that is equal.

### "Why does == sometimes work for Strings?"

Because string literals are interned. Java keeps one String object per distinct literal in the String pool, so every `"hi"` in the code, and every compile-time constant such as `"a" + "b"`, is the same object, and `==` is true. Strings made at run time, with `new`, by joining a variable or from input, are new objects, so `==` is false even when the characters match. Sharing is safe because String is immutable. It is never something to rely on: compare strings with `equals`.

**Next they ask:** "Then why is `Integer` 127 `==` 127, but 128 isn't?" Autoboxing calls `Integer.valueOf`, which returns cached objects for -128 to 127 and new ones outside that range. `==` compares the objects, so it only looks right for small numbers.

## Key takeaways

- `==` compares what two variables hold: the value for a primitive, the reference for an object, so on objects it asks "same object?".
- `equals` asks "same meaning?", but Object's version is just `==`, so it compares content only in classes that override it, such as `String`, `Integer` and a `Point` that defines it.
- String literals and compile-time constants share one object in the String pool, so `==` can look right by accident; strings built at run time are new objects.
- Autoboxing reuses cached Integers from -128 to 127, which is why `==` works for 127 and fails for 128.
- Use `==` for primitives, `null` checks and enums, and `equals` (or `Objects.equals` when null is possible) for everything else.

## Test your knowledge

```lesson-check
{
  "id": "oop-04-default-equals",
  "label": "Quick check",
  "question": "Point declares x and y but no equals method. What does new Point(1, 2).equals(new Point(1, 2)) return?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "true, because the fields match", "feedback": "No. Nothing compares the fields: Point inherits Object's equals, which only checks whether both are the same object." },
    { "id": "b", "text": "false", "feedback": "Correct. Object's equals is this == obj, and two new expressions make two objects." },
    { "id": "c", "text": "It does not compile, because Point has no equals", "feedback": "No. Every class inherits equals from Object, so the call compiles and runs Object's version." }
  ]
}
```

```lesson-check
{
  "id": "oop-04-new-string",
  "label": "Quick check",
  "question": "String s = new String(\"hi\"); Which of these prints true?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "System.out.println(s == \"hi\");", "feedback": "No. new built a fresh String outside the pool, so s and the literal are two objects." },
    { "id": "b", "text": "System.out.println(s == new String(\"hi\"));", "feedback": "No. Each new makes another object, so these are two different references." },
    { "id": "c", "text": "System.out.println(s.equals(\"hi\"));", "feedback": "Correct. String's equals compares the characters, whichever objects hold them." }
  ]
}
```

```lesson-check
{
  "id": "oop-04-boxed-ids",
  "label": "Quick check",
  "question": "Code compares two Integer ids with ==. Its tests use ids like 7 and 42, and pass. Why can it fail in production?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Ids above 127 are boxed into separate objects, and == compares the objects.", "feedback": "Correct. The small test values came from the cache, so == only looked like a value check." },
    { "id": "b", "text": "It can't fail: == on two Integers compares the numbers.", "feedback": "No. == on two Integer references asks whether they are the same object. Only the cache makes it look right for small values." },
    { "id": "c", "text": "Another thread can change the value inside an Integer.", "feedback": "No. Integer is immutable. The problem is identity: by default, two Integers holding 1000 are two objects." }
  ]
}
```
