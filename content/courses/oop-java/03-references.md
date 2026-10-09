---
title: "References: the arrow, not the box"
description: "A variable of a class type holds an arrow to an object, never the object. Assignment copies the arrow and null is an arrow to nothing, which explains aliasing and every NullPointerException."
section: "Objects and Memory"
order: 3
---

Run `Dog b = a;` and then `b.name = "Max";`, and `a.name` is `"Max"` too, although no line assigned to `a`. If each variable were a box holding its own Dog, that could not happen. So a variable is not a box with a Dog inside.

> **The idea:** a variable of a class type holds a reference, an arrow to an object, never the object itself, so assignment copies the arrow and both variables then lead to the same object.

## See it

Eight lines, one step each. Gold marks what the line changed. An object turns grey when no arrow reaches it any more.

```heap-view
{
  "title": "Two variables, one Dog, then an arrow to nothing",
  "code": [
    "Dog a = new Dog(\"Rex\");",
    "Dog b = a;",
    "b.name = \"Max\";",
    "System.out.println(a.name);",
    "b = new Dog(\"Bo\");",
    "System.out.println(a.name + \" \" + b.name);",
    "b = null;",
    "b.bark();"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "new builds one Dog on the heap and hands back an arrow to it. a holds the arrow, not the Dog.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }]
    },
    {
      "line": 2,
      "caption": "Assignment copies the arrow. Two variables, still exactly one Dog.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }]
    },
    {
      "line": 3,
      "caption": "b.name follows b's arrow and renames the only Dog there is.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } }]
    },
    {
      "line": 4,
      "caption": "Nothing was assigned to a, yet a.name prints Max, because both arrows end at the same object.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } }],
      "out": ["Max"]
    },
    {
      "line": 5,
      "caption": "A second new makes a second Dog, and only b is re-pointed at it.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@bo" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ]
    },
    {
      "line": 6,
      "caption": "Re-pointing b never touches a. Each variable holds its own copy of an arrow.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@bo" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ],
      "out": ["Max Bo"]
    },
    {
      "line": 7,
      "caption": "b = null clears b's arrow. No arrow reaches Bo now, so the garbage collector may reclaim it.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": null } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ]
    },
    {
      "line": 8,
      "caption": "A method call needs an object to run on. b leads nowhere, so Java throws.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": null } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ],
      "error": "NullPointerException: Cannot invoke \"Dog.bark()\" because \"b\" is null"
    }
  ]
}
```

Only `new` created objects, twice. Every other line moved an arrow: line 2 copied one, line 5 re-pointed one, line 7 cleared one. No line deleted Bo either, because Java has no delete. An object that nothing reaches is left for the garbage collector ([lesson 09](/learn/oop-java/09-object-lifetime-and-gc)).

## Code it

The same eight lines as a file you can run with `java Refs.java`:

```java title="Refs.java"
public class Refs {
    public static void main(String[] args) {
        Dog a = new Dog("Rex");
        Dog b = a;
        b.name = "Max";
        System.out.println(a.name);
        b = new Dog("Bo");
        System.out.println(a.name + " " + b.name);
        b = null;
        b.bark();
    }
}

class Dog {
    String name;
    Dog(String name) { this.name = name; }
    void bark() { System.out.println(name + ": woof"); }
}
```

```text title="Output"
Max
Max Bo
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "Dog.bark()" because "<local2>" is null
	at Refs.main(Refs.java:10)
```

`<local2>` is local variable slot 2, which is `b` (slot 0 is `args`, slot 1 is `a`). Running a file directly compiles it without variable names. IDEs, Maven and Gradle compile with `javac -g`, and then the same message says `because "b" is null`.

A collection stores arrows too, never copies of the objects:

```java title="Pack.java"
import java.util.ArrayList;
import java.util.List;

public class Pack {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        List<Dog> pack = new ArrayList<>();
        pack.add(rex);
        pack.add(rex);
        rex.name = "Max";
        System.out.println(pack.get(0).name + " " + pack.get(1).name);
        System.out.println(pack.get(0) == pack.get(1));
    }
}

class Dog {
    String name;
    Dog(String name) { this.name = name; }
    void bark() { System.out.println(name + ": woof"); }
}
```

```text title="Output"
Max Max
true
```

The list holds the same arrow twice, so one rename shows in both slots, and `==` (same object? [lesson 04](/learn/oop-java/04-identity-and-equality)) is true.

Most real NullPointerExceptions come from a method that returns `null` to mean "nothing". Since Java 15 the message names exactly which part was null:

```java title="Kennel.java"
import java.util.HashMap;
import java.util.Map;

public class Kennel {
    public static void main(String[] args) {
        Map<String, Dog> dogs = new HashMap<>();
        dogs.put("Rex", new Dog("Rex"));

        Dog bo = dogs.get("Bo");
        if (bo != null) {
            bo.bark();
        } else {
            System.out.println("No dog called Bo");
        }
        dogs.get("Rex").bark();
        dogs.get("Bo").bark();
    }
}

class Dog {
    String name;
    Dog(String name) { this.name = name; }
    void bark() { System.out.println(name + ": woof"); }
}
```

```text title="Output"
No dog called Bo
Rex: woof
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "Dog.bark()" because the return value of "java.util.Map.get(Object)" is null
	at Kennel.main(Kennel.java:16)
```

`Map.get` returns `null` for a missing key. The check on line 10 handles it; line 16 forgets.

## Rules

| Code | What happens to the arrows | New objects |
| --- | --- | --- |
| `new Dog("Rex")` | builds a Dog on the heap and returns an arrow to it | 1 |
| `Dog b = a;` | copies `a`'s arrow into `b` | 0 |
| `b.name = "Max";` | follows `b`'s arrow and changes that object | 0 |
| `b = new Dog("Bo");` | re-points `b` only; `a` is untouched | 1 |
| `b = null;` | `b` holds no arrow; the object itself is untouched | 0 |
| `b.bark()` with `b` null | nothing to follow: NullPointerException | 0 |
| `a == b` | compares arrows: do they lead to the same object? | 0 |
| `int y = x;` | copies the number itself; primitives hold values, not arrows | 0 |

## Traps

```predict-output
{
  "title": "A final reference",
  "code": [
    "final Dog d = new Dog(\"Rex\");",
    "d.name = \"Max\";",
    "System.out.println(d.name);"
  ],
  "options": ["Rex", "Max", "Compile error"],
  "answer": 1,
  "output": ["Max"],
  "why": "final freezes the arrow, not the object. d.name follows the arrow and changes the Dog. Only d = new Dog(\"Bo\") would fail to compile."
}
```

```predict-output
{
  "title": "A number and a Dog, copied the same way",
  "code": [
    "int x = 5;",
    "int y = x;",
    "y = 6;",
    "Dog a = new Dog(\"Rex\");",
    "Dog b = a;",
    "b.name = \"Max\";",
    "System.out.println(x + \" \" + a.name);"
  ],
  "options": ["5 Rex", "5 Max", "6 Max", "6 Rex"],
  "answer": 1,
  "output": ["5 Max"],
  "why": "Both assignments copy what the variable holds. y got a copy of the number 5. b got a copy of the arrow, and both arrows lead to the same Dog."
}
```

```predict-output
{
  "title": "An array of Dogs",
  "code": [
    "Dog[] kennel = new Dog[2];",
    "System.out.println(kennel.length);",
    "kennel[0].bark();"
  ],
  "options": ["2, then NullPointerException", "0, then NullPointerException", "2, then nothing", "Compile error"],
  "answer": 0,
  "output": ["2"],
  "error": "NullPointerException: Cannot invoke \"Dog.bark()\" because \"kennel[0]\" is null",
  "why": "new Dog[2] creates one array holding two null arrows and no Dogs at all. Each slot needs its own new Dog(...)."
}
```

## In the interview

### "What happens when you assign one object variable to another?"

Only the reference is copied. Both variables now point at the same object, so a change made through one is visible through the other. No object is created: `b = a` makes zero objects, and only `new` makes one. To get an independent object you copy it on purpose, for example with a copy constructor such as `new Dog(a)`.

**Next they ask:** "Then what does `b = null` do to the object?" Nothing. It clears `b`'s reference only. The object stays alive while any reference reaches it, and becomes eligible for garbage collection once none does.

### "What causes a NullPointerException?"

Using a reference that points at no object as if it did: calling a method on it, reading or writing a field, reading an array element or its length, unboxing it, throwing it or synchronizing on it. Since Java 15 the message names what was null, such as the return value of `Map.get`. Fix the cause: check where null is a legal answer, and reject it early with `Objects.requireNonNull` where it is not.

**Next they ask:** "How do you design an API that avoids them?" Don't use `null` to mean "nothing": return an empty collection or an `Optional`, and validate constructor arguments so an object can never hold a null it shouldn't ([lesson 11](/learn/oop-java/11-encapsulation-and-invariants)).

## Check yourself

```lesson-check
{
  "id": "oop-03-how-many",
  "label": "Quick check",
  "question": "After Dog a = new Dog(\"Rex\"); Dog b = a; Dog c = b; how many Dog objects exist?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "One", "feedback": "Correct. Only new creates objects. The two assignments copied the same arrow twice." },
    { "id": "b", "text": "Two", "feedback": "No. Dog b = a creates no Dog. It copies a's arrow." },
    { "id": "c", "text": "Three", "feedback": "No. Three variables, but only one new, so one Dog with three arrows to it." }
  ]
}
```

```lesson-check
{
  "id": "oop-03-null",
  "label": "Quick check",
  "question": "a and b point at the same Dog. Then b = null; runs. What happens to the Dog?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "It is deleted at once.", "feedback": "No. Java never deletes an object on your command. Assigning null only changes b." },
    { "id": "b", "text": "Nothing. a still reaches it.", "feedback": "Correct. Only b's arrow is gone. The Dog lives on as long as some reference reaches it." },
    { "id": "c", "text": "a becomes null too.", "feedback": "No. a and b hold separate copies of the arrow. Changing b's copy leaves a's alone." }
  ]
}
```

```lesson-check
{
  "id": "oop-03-which-throws",
  "label": "Quick check",
  "question": "Dog d = null; Which line throws a NullPointerException?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "System.out.println(d);", "feedback": "No. println(Object) prints the word null. It never follows the arrow." },
    { "id": "b", "text": "System.out.println(d == null);", "feedback": "No. == compares the reference itself and prints true. Nothing is followed." },
    { "id": "c", "text": "System.out.println(d.name);", "feedback": "Correct. Reading a field means following the arrow, and there is no object at the end of it." }
  ]
}
```
