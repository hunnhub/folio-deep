---
title: "References: the arrow, not the box"
description: "A variable of a class type holds an arrow to an object, never the object itself. That one idea explains aliasing, copying, null and every NullPointerException."
section: "Objects and Memory"
order: 3
---

Here is a puzzle that catches a lot of people who are learning Java:

```java
Dog a = new Dog("Rex");
Dog b = a;
b.name = "Max";
System.out.println(a.name);   // prints Max
```

Nobody changed `a.name`, yet it prints `Max`. If you picture `a` and `b` as two boxes that each hold a Dog, this makes no sense. It makes complete sense once you know what a variable of a class type really holds, and that same idea explains aliasing bugs, how to copy an object, and every NullPointerException you will ever see.

> [!IDEA]
> A variable of a class type doesn't hold an object. It holds a reference, an arrow pointing at an object, and assignment copies the arrow.

## Primitives hold values, objects are reached by reference

Java has two kinds of variables. A variable of a primitive type, such as `int`, `long`, `double` or `boolean`, holds the value itself. `int x = 5` puts the number 5 in `x`, and `int y = x` copies that number into `y`. After that the two are independent: changing `y` never changes `x`.

A variable whose type is a class, such as `Dog`, `String` or `Account`, works differently. Objects live in a separate area of memory called the heap. The variable holds a reference to the object, which you can think of as an arrow pointing at it (under the hood, it is roughly the object's address). `new Dog("Rex")` builds a Dog on the heap and hands back an arrow to it, and `Dog a = ...` stores that arrow in `a`.

| | A primitive: `int x = 5;` | A reference: `Dog a = new Dog("Rex");` |
| --- | --- | --- |
| The variable holds | the value 5 | an arrow to a Dog on the heap |
| `y = x` or `b = a` copies | the number | the arrow, not the Dog |
| Changing the copy | leaves `x` alone | changes the one Dog both arrows reach |
| Can it be `null`? | no | yes: an arrow to nothing |

## Two variables, one object

Now the puzzle is easy to read. Step through it, one line at a time, and watch the arrows. Gold marks what each line changed.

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
      "caption": "A second new makes a second Dog, and only b is pointed at it.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@bo" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ]
    },
    {
      "line": 6,
      "caption": "Pointing b somewhere new never touches a. Each variable holds its own copy of an arrow.",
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

Notice that only `new` ever created an object, twice. Every other line just moved an arrow: line 2 copied one, line 5 pointed one somewhere else, line 7 cleared one. When two variables point at the same object, as `a` and `b` did after line 2, they are called aliases: two names for one thing. Aliasing is not a bug in itself, but forgetting that it is happening is behind a lot of bugs.

Nothing in the code deleted Bo either. Java has no `delete`: an object that no arrow reaches is cleaned up by the garbage collector ([lesson 09](/learn/oop-java/09-object-lifetime-and-gc)).

## Copying an object takes code

Because assignment copies the arrow, `Dog backup = rex;` is not a backup at all. To get a second, independent Dog you have to build one, and the usual way is a copy constructor: a constructor that takes another Dog and copies its fields.

```java title="Backup.java"
public class Backup {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        Dog alias = rex;
        Dog copy = new Dog(rex);
        rex.name = "Max";
        System.out.println(alias.name + " " + copy.name);
    }
}

class Dog {
    String name;
    Dog(String name) { this.name = name; }
    Dog(Dog other) { this.name = other.name; }
    void bark() { System.out.println(name + ": woof"); }
}
```

```text title="Output"
Max Rex
```

`alias` saw the rename because it is the same Dog. `copy` kept `Rex` because `new Dog(rex)` built a second object. For objects that contain other objects, copying gets more subtle, and [lesson 27](/learn/oop-java/27-shallow-and-deep-copy) covers shallow and deep copies.

## Collections store references too

A `List<Dog>` doesn't hold Dogs. It holds arrows to Dogs, exactly like a variable does. Add the same Dog twice and you have two arrows to one object:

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

One rename shows up in both slots, and `==` prints `true`. For objects, `==` compares the arrows: it asks "do these lead to the same object?", which is the subject of [lesson 04](/learn/oop-java/04-identity-and-equality).

> [!WARNING]
> If a class hands out its internal list, callers get an arrow to the same list and can change it behind the class's back. That is why well-encapsulated classes return copies ([lesson 12](/learn/oop-java/12-immutability)).

## null: an arrow to nothing

A reference variable can also hold `null`, which means it points at no object. That is perfectly legal. The problem comes when you use it as if there were an object at the end: call a method, read a field, or index into it. There is nothing to follow, so Java throws a `NullPointerException`.

Here is the puzzle from the top as a complete file, ending with that mistake:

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

The message says `"<local2>"`, local variable number 2, which is `b` (number 0 is `args`, number 1 is `a`). Running a file directly with `java Refs.java` compiles it without variable names. IDEs, Maven and Gradle keep them, and there the same line says `because "b" is null`.

In real code, most NullPointerExceptions come from a method that returns `null` to mean "nothing found". `Map.get` is the classic one: it returns `null` for a key that isn't there.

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

Line 10 checks for `null` and handles the missing dog. Line 16 forgets, and crashes.

> [!TIP]
> Read the whole NullPointerException message. Since Java 15 it names exactly what was null, such as "the return value of Map.get", which usually points straight at the bug.

## Common mistakes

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

Only the reference is copied. Both variables now point at the same object, so a change made through one is visible through the other. No new object is created: `b = a` makes zero objects, and only `new` makes one. If you need an independent object, you copy it on purpose, for example with a copy constructor like `new Dog(a)`.

**Next they ask:** "Then what does `b = null` do to the object?" Nothing. It clears `b`'s reference only. The object stays alive while any reference still reaches it, and becomes eligible for garbage collection once none does.

### "What causes a NullPointerException?"

Using a reference that points at no object as if it did: calling a method on it, reading or writing a field, reading an array element or its length, unboxing it, throwing it or synchronizing on it. Since Java 15 the message names what was null. The fix is to deal with the cause: check for `null` where it is a legal answer, and reject it early with `Objects.requireNonNull` where it is not.

**Next they ask:** "How do you design an API that avoids them?" Don't use `null` to mean "nothing". Return an empty collection or an `Optional`, and validate constructor arguments so an object can never hold a null it shouldn't ([lesson 11](/learn/oop-java/11-encapsulation-and-invariants)).

## Key takeaways

- A primitive variable holds a value; a class-type variable holds a reference, an arrow to an object on the heap.
- Assignment copies the arrow, never the object. Two variables pointing at one object are aliases.
- To get an independent object, build one, for example with a copy constructor.
- Collections and arrays store references too, and `new Dog[2]` creates no Dogs.
- `null` is an arrow to nothing. Using it as if it pointed at an object throws a NullPointerException.

## Test your knowledge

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
