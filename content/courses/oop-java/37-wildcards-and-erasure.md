---
title: "Generics: wildcards, PECS and erasure"
description: "Why ? extends T lets you read from a list and ? super T lets you add to one, how PECS picks between them, and what type erasure leaves for the JVM at run time."
section: "Relationships and Types"
order: 37
---

Here is a method that adds up a list of numbers, and a call that looks like it can't fail:

```java
static double sum(List<Number> nums) { ... }

List<Integer> ints = List.of(1, 2, 3);
sum(ints);   // error: List<Integer> cannot be converted to List<Number>
```

Every Integer is a Number, so why won't it compile? Because, as [lesson 36](/learn/oop-java/36-generics-and-invariance) showed, a `List<Integer>` is not a `List<Number>`. If it were, `sum` could add a `Double` to your list of Integers. That rule keeps your list safe, but here it also blocks a method that only ever reads. Wildcards are how a method tells the compiler what it does with a list, so the compiler can allow every call that is safe.

And a second surprise is waiting at the end: once the program runs, the `<Integer>` is gone.

> [!IDEA]
> `? extends T` lets you read Ts out of a collection (a producer), and `? super T` lets you put Ts in (a consumer). After compiling, Java erases the type arguments.

## `? extends` accepts a list of any subtype

Change the parameter to `List<? extends Number>`. The `?` is called a wildcard, and it means "some type, I'm not saying which". `? extends Number` narrows that to "some type that is Number or a subclass of it". So a `List<Integer>`, a `List<Double>` and a `List<Number>` are all welcome:

```java title="Sum.java"
import java.util.List;

public class Sum {
    static double sum(List<? extends Number> nums) {
        double total = 0;
        for (Number n : nums) {
            total += n.doubleValue();
        }
        return total;
    }

    public static void main(String[] args) {
        List<Integer> ints = List.of(1, 2, 3);
        List<Double> weights = List.of(1.5, 2.5);
        List<Number> mixed = List.of(1, 0.5);
        System.out.println(sum(ints));
        System.out.println(sum(weights));
        System.out.println(sum(mixed));
    }
}
```

```text title="Output"
6.0
4.0
1.5
```

Inside `sum`, the compiler doesn't know which of the three lists it got, but it knows every element is at least a `Number`, so `n.doubleValue()` is always safe. The method only reads from the list, and reading is exactly what `? extends` allows.

## You can't add to a `? extends` list

Reading is safe. Adding isn't. Here a list of Cats is seen through a `List<? extends Animal>`. Watch which line the compiler rejects:

```java title="Producer.java"
import java.util.ArrayList;
import java.util.List;

public class Producer {
    public static void main(String[] args) {
        List<Cat> cats = new ArrayList<>(List.of(new Cat("Tom")));
        List<? extends Animal> animals = cats;
        Animal first = animals.get(0);
        animals.add(new Dog("Rex"));
    }
}

class Animal {
    final String name;
    Animal(String name) { this.name = name; }
    @Override public String toString() { return name; }
}

class Dog extends Animal { Dog(String name) { super(name); } }
class Cat extends Animal { Cat(String name) { super(name); } }
```

```text title="Output"
Producer.java:9: error: no suitable method found for add(Dog)
        animals.add(new Dog("Rex"));
               ^
    method List.add(CAP#1) is not applicable
      (argument mismatch; Dog cannot be converted to CAP#1)
    method List.add(int,CAP#1) is not applicable
      (actual and formal argument lists differ in length)
  where CAP#1 is a fresh type-variable:
    CAP#1 extends Animal from capture of ? extends Animal
1 error
error: compilation failed
```

Line 8, the read, is fine: whatever the list really holds, each element is an Animal. Line 9 is the error. `animals` only says "a list of some subtype of Animal", and here that subtype is Cat. If the compiler let a Dog in, `cats` would hold a Dog. It can't know which list it will get, so it refuses every add.

The odd name `CAP#1` is the compiler's name for the unknown type behind the `?`, the "capture of ? extends Animal". It knows CAP#1 is some kind of Animal, but not which kind, and a Dog can't be converted to a type nobody knows. (The one value you can add is `null`, which fits every type.) So a `? extends` parameter is a producer: values only come out of it.

## `? super` accepts a list of any supertype

Now the opposite job: a method that puts Dogs into a list. `List<? super Dog>` means "a list of Dog or of some superclass of Dog": a `List<Dog>`, a `List<Animal>` or a `List<Object>`. Adding a Dog is always safe, because whichever list it is, a Dog belongs in it:

```java title="AddDogs.java"
import java.util.ArrayList;
import java.util.List;

public class AddDogs {
    static void addDogs(List<? super Dog> out) {
        out.add(new Dog("Rex"));
        out.add(new Dog("Bo"));
    }

    public static void main(String[] args) {
        List<Dog> dogs = new ArrayList<>();
        List<Animal> pets = new ArrayList<>(List.of(new Cat("Tom")));
        List<Object> things = new ArrayList<>(List.of("ball"));
        addDogs(dogs);
        addDogs(pets);
        addDogs(things);
        System.out.println(dogs + " " + pets + " " + things);
    }
}

class Animal {
    final String name;
    Animal(String name) { this.name = name; }
    @Override public String toString() { return name; }
}

class Dog extends Animal { Dog(String name) { super(name); } }
class Cat extends Animal { Cat(String name) { super(name); } }
```

```text title="Output"
[Rex, Bo] [Tom, Rex, Bo] [ball, Rex, Bo]
```

One method filled three different lists, including one that already held a Cat and one that held a String.

Reading is now the restricted side. Inside `addDogs` the list could be a `List<Object>` holding `"ball"`, so all the compiler can promise about an element is that it is an Object:

```java
Object first = out.get(0);   // fine
Dog dog = out.get(0);        // error: CAP#1 cannot be converted to Dog
```

So a `? super` parameter is a consumer: values only go into it.

## PECS: producer extends, consumer super

Joshua Bloch gave this rule a short name in *Effective Java*, and interviewers still ask for it: PECS, for producer extends, consumer super. For each parameter, ask what the method does with it (in the JDK column, `E` is the list's own element type):

| What the parameter does | Declare it as | In the JDK |
| --- | --- | --- |
| gives you Ts (a producer) | `? extends T` | `list.addAll(Collection<? extends E> c)` |
| takes Ts from you (a consumer) | `? super T` | `Collections.addAll(Collection<? super T> c, T... elements)` |
| both gives and takes Ts | `T`, no wildcard | `list.replaceAll(UnaryOperator<E> operator)` |
| neither: it only uses `Object` methods | `?` alone, the unbounded wildcard | `list.containsAll(Collection<?> c)` |

The textbook case is `Collections.copy(List<? super T> dest, List<? extends T> src)`. Values come out of `src`, so it is a producer and gets `extends`. They go into `dest`, so it is a consumer and gets `super`. Click through the three tabs: one exact type for both lists, then a simplified copy with the JDK's signature (the real one overwrites slots `dest` already has instead of appending), then what is left of it after compiling.

```code-compare
{
  "title": "copy: exact types, PECS, and what is left after compiling",
  "panes": [
    {
      "label": "One T: does not compile",
      "tone": "bad",
      "code": [
        "static <T> void copy(List<T> dest, List<T> src) {",
        "    for (T item : src) {",
        "        dest.add(item);",
        "    }",
        "}",
        "",
        "List<Dog> dogs = List.of(new Dog(\"Rex\"), new Dog(\"Bo\"));",
        "List<Animal> pets = new ArrayList<>(List.of(new Cat(\"Tom\")));",
        "copy(pets, dogs);"
      ],
      "notes": [
        { "line": 1, "text": "Both lists must have exactly the same T." },
        { "line": 9, "text": "Does not compile: T would have to be Animal and Dog at once." }
      ]
    },
    {
      "label": "PECS, as in Collections.copy",
      "tone": "good",
      "code": [
        "static <T> void copy(List<? super T> dest, List<? extends T> src) {",
        "    for (T item : src) {",
        "        dest.add(item);",
        "    }",
        "}",
        "",
        "List<Dog> dogs = List.of(new Dog(\"Rex\"), new Dog(\"Bo\"));",
        "List<Animal> pets = new ArrayList<>(List.of(new Cat(\"Tom\")));",
        "copy(pets, dogs);",
        "Animal last = pets.get(2);",
        "System.out.println(pets + \" \" + last);"
      ],
      "notes": [
        { "line": 1, "text": "src produces Ts, so extends. dest consumes Ts, so super." },
        { "line": 2, "text": "Out of src: every item is at least a T." },
        { "line": 3, "text": "Into dest: a list of T or of any supertype accepts a T." },
        { "line": 9, "text": "T is Dog: Dogs flow out of a List<Dog> and into a List<Animal>." }
      ],
      "output": ["[Tom, Rex, Bo] Bo"]
    },
    {
      "label": "After erasure",
      "tone": "neutral",
      "code": [
        "static void copy(List dest, List src) {",
        "    for (Object item : src) {",
        "        dest.add(item);",
        "    }",
        "}",
        "",
        "List dogs = List.of(new Dog(\"Rex\"), new Dog(\"Bo\"));",
        "List pets = new ArrayList(List.of(new Cat(\"Tom\")));",
        "copy(pets, dogs);",
        "Animal last = (Animal) pets.get(2);",
        "System.out.println(pets + \" \" + last);"
      ],
      "notes": [
        { "line": 1, "text": "Both wildcards are gone: two plain Lists." },
        { "line": 2, "text": "T had no bound, so it became Object." },
        { "line": 10, "text": "The compiler added this cast, because a T comes out here." }
      ],
      "output": ["[Tom, Rex, Bo] Bo"]
    }
  ],
  "verdict": "Wildcards decide which calls compile. After compiling they are gone, and the JVM runs plain Lists with casts the compiler added."
}
```

The body of `copy` is the same in the first two tabs. The wildcards only widen which lists a caller may pass, and nothing inside the method got less safe. Hold on to the third tab for the next section.

> [!TIP]
> Put wildcards on parameters, not on return types. A method that returns `List<? extends Animal>` hands every caller a list they can't add to.

## After compiling, the type arguments are erased

Look at the third tab again: every `<...>` is gone. Java's compiler checks all your generic types and then removes them, which is called type erasure:

- Each type parameter becomes its bound: a plain `T` becomes `Object`, and `T extends Animal` becomes `Animal`.
- `List<Dog>`, `List<? super T>` and every other generic type lose their type arguments, the part in angle brackets, and become plain `List`, which is called a raw type.
- Wherever a T comes out and is used as something specific, the compiler inserts a cast, like `(Animal)` in the third tab.

Why throw the types away? Generics arrived in Java 5, in 2004, when millions of lines of code already used plain `List`. Erasure let old code and new generic code share the same `ArrayList` class at run time, with nothing to convert. The price is that a running program can't tell a `List<String>` from a `List<Integer>`. Watch what that allows:

```java title="Erased.java"
import java.util.ArrayList;
import java.util.List;

public class Erased {
    @SuppressWarnings("unchecked")
    public static void main(String[] args) {
        List<String> words = new ArrayList<>();
        List<Integer> numbers = new ArrayList<>();
        System.out.println(words.getClass() == numbers.getClass());
        System.out.println(numbers.getClass().getName());

        List raw = numbers;      // a raw type: no type checks
        raw.add("seven");        // a String goes into a List<Integer>
        System.out.println(numbers.size());
        Integer first = numbers.get(0);
    }
}
```

```text title="Output"
true
java.util.ArrayList
1
Exception in thread "main" java.lang.ClassCastException: class java.lang.String cannot be cast to class java.lang.Integer (java.lang.String and java.lang.Integer are in module java.base of loader 'bootstrap')
	at Erased.main(Erased.java:15)
```

Both lists report one class, plain `java.util.ArrayList`. The raw `List` on line 12 switched type checking off, so line 13 put a String into a `List<Integer>` with no error at all. The crash came on line 15, which has no cast in the source: it is the cast the compiler inserted. Without `@SuppressWarnings`, `java Erased.java` prints a warning about line 13 before it runs: "unchecked call to add(E) as a member of the raw type List". A generic collection holding the wrong type is called heap pollution.

> [!WARNING]
> Treat an unchecked warning as a bug report. It marks the spot where heap pollution gets in, and the crash shows up somewhere else, at a later `get`. Don't use raw types in new code; when you don't know the type, write `List<?>`.

## What erasure rules out

The type arguments don't exist at run time, so anything that would need them then can't be written:

| You can't write | Why not | Write this instead |
| --- | --- | --- |
| `new T()` | T is erased, so at run time there is no class to call a constructor on | take a `Supplier<T>` and call `get()` |
| `o instanceof List<String>`, for an `Object o` | the list object doesn't record String, so there is nothing to test | `o instanceof List<?>` |
| `print(List<String>)` next to `print(List<Integer>)` | both erase to `print(List)`: two methods with one signature | give them different names |
| `new T[10]` or `new List<String>[10]` | an array checks its element type at run time, and that type is gone | use a `List<T>` |
| `List<int>` | T erases to Object, so a type argument must be an object type, and an `int` is not an object | `List<Integer>` |

## Common mistakes

```predict-output
{
  "title": "A Comparator for Animals, sorting Dogs",
  "code": [
    "List<Dog> dogs = new ArrayList<>(List.of(new Dog(\"Rex\"), new Dog(\"Bo\")));",
    "Comparator<Animal> byName = (a, b) -> a.name.compareTo(b.name);",
    "dogs.sort(byName);",
    "System.out.println(dogs);"
  ],
  "options": ["[Bo, Rex]", "[Rex, Bo]", "Compile error: a Comparator<Animal> is not a Comparator<Dog>"],
  "answer": 0,
  "output": ["[Bo, Rex]"],
  "why": "List.sort takes a Comparator<? super E>. A comparator consumes the elements it compares, and anything that can compare two Animals can compare two Dogs. Consumer, so super."
}
```

```predict-output
{
  "title": "Making a new T",
  "code": [
    "class Box<T> {",
    "    T make() {",
    "        return new T();",
    "    }",
    "}"
  ],
  "question": "What happens when you compile this?",
  "options": ["It compiles, and make() builds a T", "Compile error", "It compiles, then throws at run time"],
  "answer": 1,
  "error": "error: unexpected type",
  "why": "After erasure T is just Object, so at run time there is no class whose constructor could run. Take a Supplier<T> in the constructor and call get() instead."
}
```

```predict-output
{
  "title": "instanceof with a type argument",
  "code": [
    "Object o = new ArrayList<String>();",
    "System.out.println(o instanceof List<String>);"
  ],
  "options": ["true", "false", "Compile error"],
  "answer": 2,
  "error": "Object cannot be safely cast to List<String>",
  "why": "The ArrayList object doesn't record String, so the JVM would have nothing to check, and Java refuses to guess. o instanceof List<?> compiles and prints true."
}
```

```predict-output
{
  "title": "Two overloads, one erasure",
  "code": [
    "import java.util.List;",
    "",
    "class Printer {",
    "    void print(List<String> words) { }",
    "    void print(List<Integer> numbers) { }",
    "}"
  ],
  "question": "What happens when you compile this?",
  "options": ["Compile error", "It compiles: two overloads", "It compiles, and the second print hides the first"],
  "answer": 0,
  "error": "name clash: print(List<Integer>) and print(List<String>) have the same erasure",
  "why": "Overloads must still differ after erasure, and both of these become print(List). Give them different names, such as printWords and printNumbers."
}
```

## In the interview

### "What is type erasure?"

Type erasure means generic types exist only at compile time. The compiler checks every use, then erases the type arguments: each type parameter becomes its bound, or Object if it has none, wildcards disappear, and casts are inserted where values come out. So at run time a `List<String>` and a `List<Integer>` are the same `ArrayList` class. Java 5 did it this way so generic and older code could share the same classes at run time. The cost is that you can't write `new T()`, `obj instanceof List<String>`, generic arrays, or overloads that differ only in type arguments.

**Next they ask:** "If the types are erased, how can a library like Jackson tell that a field is a `List<Dog>`?" Erasure removes type arguments from objects and from the code that runs, but declarations keep them in the class file as metadata. Reflection reads them back: `Field.getGenericType()` on that field returns `java.util.List<Dog>`.

### "Explain PECS."

PECS means producer extends, consumer super. If a parameter only gives you values, it is a producer, so declare it `? extends T`: a method that reads Animals can then take a `List<Dog>`. If it only takes values, it is a consumer, so declare it `? super T`: a method that adds Dogs can then fill a `List<Animal>` or a `List<Object>`. `Collections.copy(List<? super T> dest, List<? extends T> src)` uses both. A parameter that gives and takes uses the exact type, `List<T>`.

**Next they ask:** "Why can't you add a Dog to a `List<? extends Animal>`?" Because the list behind it might be a `List<Cat>`. The compiler only knows "some subtype of Animal", so it rejects every add except `null`.

> [!INTERVIEW]
> Quote the signature of `Collections.copy` when you explain PECS. It shows both halves of the rule in one line, and saying where the values flow (out of `src`, into `dest`) shows you understand why each wildcard is there.

## Key takeaways

- `List<? extends T>` accepts a list of T or of any subtype. You can read Ts from it, but you can't add to it.
- `List<? super T>` accepts a list of T or of any supertype. You can add Ts to it, but what you read back is only an Object.
- PECS: a parameter that produces values uses `extends`, one that consumes them uses `super`, and one that does both uses the exact type.
- After compiling, type arguments are erased: T becomes its bound or Object, and the compiler inserts casts where values come out.
- Erasure is why there is no `new T()`, no `instanceof List<String>` on an Object, no generic arrays, and why overloads that differ only by type argument clash.

## Test your knowledge

```lesson-check
{
  "id": "oop-37-read-animals",
  "label": "Quick check",
  "question": "printAll must accept a List<Dog> or a List<Cat> and read each element as an Animal. Which parameter type works?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "List<Animal>", "feedback": "No. A List<Dog> is not a List<Animal>, so passing one does not compile." },
    { "id": "b", "text": "List<? extends Animal>", "feedback": "Correct. Any list of Animal or a subtype fits, and every element reads as an Animal." },
    { "id": "c", "text": "List<? super Animal>", "feedback": "No. That accepts Animal or its supertypes, such as List<Object>, and its elements read back as Object." }
  ]
}
```

```lesson-check
{
  "id": "oop-37-super-accepts",
  "label": "Quick check",
  "question": "static void addDogs(List<? super Dog> out) adds Dogs to out. Which list can't you pass?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "List<Object>", "feedback": "No. Object is a supertype of Dog, so a Dog belongs in that list." },
    { "id": "b", "text": "List<Animal>", "feedback": "No. Animal is a supertype of Dog, so adding Dogs to it is safe." },
    { "id": "c", "text": "List<Cat>", "feedback": "Correct. Cat is neither Dog nor a supertype of Dog, and a Dog must never get into a list of Cats." }
  ]
}
```

```lesson-check
{
  "id": "oop-37-erasure-runtime",
  "label": "Quick check",
  "question": "At run time, what does an object made by new ArrayList<Dog>() know about Dog?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Nothing. It is a plain ArrayList, and casts the compiler inserted check what comes out.", "feedback": "Correct. The type argument is erased, so the checking happens at compile time and in those casts." },
    { "id": "b", "text": "It records Dog and rejects a Cat in add(), the way an array does.", "feedback": "No. That is how arrays behave. A generic list doesn't know its type argument, so a raw add of a Cat goes through." },
    { "id": "c", "text": "It records Dog, but only getClass() can read it.", "feedback": "No. getClass() returns plain ArrayList, the same class for every type argument." }
  ]
}
```
