---
title: "Casting, instanceof and pattern matching"
description: "A cast changes the type of the reference you look through, never the object. Upcasts, downcasts, ClassCastException, instanceof patterns and the Java 21 switch on type."
section: "Polymorphism"
order: 21
---

Here are three casts of the same Dog. They look almost alike, yet the first works, the second compiles and then crashes when the program runs, and the third doesn't compile at all:

```java
Animal pet = new Dog("Rex");
Dog dog = (Dog) pet;    // works
Cat cat = (Cat) pet;    // compiles, then throws ClassCastException
Cat odd = (Cat) dog;    // does not compile
```

If a cast turned an object into another type, this would make no sense. It makes complete sense once you know what a cast really changes, and the same idea explains `instanceof`, pattern matching, and why interviewers frown at code full of type checks.

> [!IDEA]
> A cast never changes the object. It changes the type of the reference you look through, and a downcast to the wrong type fails at run time with a ClassCastException.

## A cast changes the reference, not the object

A cast is a type in parentheses in front of an expression, like `(Dog) pet`. It tells the compiler: treat this as a reference of type Dog. To see what that buys you, recall from [lesson 19](/learn/oop-java/19-static-and-dynamic-type) that a reference's declared type decides which methods you may call through it.

So think of a reference type as a lens you look at an object through. An `Object` lens shows only the methods every object has, an `Animal` lens adds `speak()`, and a `Dog` lens shows everything a Dog has, `fetch()` included. Swapping the lens never changes the thing on the other side of it.

Step through one Dog seen through all three, then cast back and forth. Count the objects on the heap at every step.

```heap-view
{
  "title": "One Dog, seen through three reference types",
  "code": [
    "Dog dog = new Dog(\"Rex\");",
    "Animal animal = dog;",
    "Object object = dog;",
    "animal.speak();",
    "Dog back = (Dog) object;",
    "back.fetch();",
    "Cat cat = (Cat) animal;"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "One Dog on the heap. Through a Dog reference you may call everything a Dog has, fetch() included.",
      "stack": [{ "frame": "main", "vars": { "dog": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }]
    },
    {
      "line": 2,
      "caption": "An upcast, done for you. Same arrow, wider lens: through animal you may call speak(), but not fetch().",
      "stack": [{ "frame": "main", "vars": { "dog": "@rex", "animal": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }]
    },
    {
      "line": 3,
      "caption": "Through an Object reference only Object's methods, like equals() and getClass(), compile. Still one Dog.",
      "stack": [{ "frame": "main", "vars": { "dog": "@rex", "animal": "@rex", "object": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }]
    },
    {
      "line": 4,
      "caption": "The lens limits what you may call, not what runs. The object is a Dog, so Dog's speak() runs.",
      "stack": [{ "frame": "main", "vars": { "dog": "@rex", "animal": "@rex", "object": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }],
      "out": ["Rex says Woof"]
    },
    {
      "line": 5,
      "caption": "A downcast. The JVM checks that the object really is a Dog, then hands back a Dog-typed copy of the arrow.",
      "stack": [{ "frame": "main", "vars": { "dog": "@rex", "animal": "@rex", "object": "@rex", "back": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }]
    },
    {
      "line": 6,
      "caption": "Through the Dog lens fetch() compiles again. No cast so far has created or changed an object.",
      "stack": [{ "frame": "main", "vars": { "dog": "@rex", "animal": "@rex", "object": "@rex", "back": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }],
      "out": ["Rex fetches the ball"]
    },
    {
      "line": 7,
      "caption": "Any Animal might be a Cat, so this compiles. At run time the JVM finds a Dog and throws.",
      "stack": [{ "frame": "main", "vars": { "dog": "@rex", "animal": "@rex", "object": "@rex", "back": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }],
      "error": "ClassCastException: class Dog cannot be cast to class Cat"
    }
  ]
}
```

There is one Dog from start to finish. No line made a new object or changed a field; the casts only produced references of another type, and that changed what the compiler lets you write. Step 4 is the other half of lesson 19: the lens decides what you may call, but the object decides which code runs.

> [!NOTE]
> Casting a primitive is a different operation. `(int) 3.9` converts the value and gives you a new one, `3`. A reference cast never converts anything.

## Upcasts are automatic, downcasts are checked

Casts are named by their direction in the class hierarchy, which diagrams draw with the parent on top. Going from a class to one of its parents, Dog to Animal, is an **upcast**. Going from a parent to a child, Animal to Dog, is a **downcast**.

An upcast can never fail, because every Dog is an Animal. So Java does it for you whenever you assign or pass a Dog where an Animal is expected, and writing `(Animal) dog` is legal but adds nothing. A downcast can fail, because not every Animal is a Dog. So Java makes you write it out, as a claim you are making about the object, and the JVM checks that claim every time the cast runs.

| | Upcast: `Animal a = dog;` | Downcast: `Dog d = (Dog) a;` |
| --- | --- | --- |
| Direction | child to parent | parent to child |
| Written by | Java, implicitly | you, explicitly |
| Can it fail? | never | yes, with a ClassCastException |
| What you may call | fewer methods | more methods |
| The object | unchanged | unchanged |

## A wrong downcast throws ClassCastException

Here is that check failing in a realistic bug: a loop that assumes every pet in the shelter is a dog. The program is four files; click through the tabs, and look at line 6 of `Shelter.java`.

```java title="Animal.java"
public class Animal {
    String name;

    Animal(String name) {
        this.name = name;
    }

    void speak() {
        System.out.println(name + " makes a sound");
    }
}
```

```java title="Dog.java"
public class Dog extends Animal {
    Dog(String name) {
        super(name);
    }

    @Override
    void speak() {
        System.out.println(name + " says Woof");
    }

    void fetch() {
        System.out.println(name + " fetches the ball");
    }
}
```

```java title="Cat.java"
public class Cat extends Animal {
    Cat(String name) {
        super(name);
    }

    @Override
    void speak() {
        System.out.println(name + " says Meow");
    }
}
```

```java title="Shelter.java"
public class Shelter {
    public static void main(String[] args) {
        Animal[] pets = { new Dog("Rex"), new Cat("Tom") };
        for (Animal pet : pets) {
            pet.speak();
            Dog dog = (Dog) pet;
            dog.fetch();
        }
    }
}
```

```text title="Output"
Rex says Woof
Rex fetches the ball
Tom says Meow
Exception in thread "main" java.lang.ClassCastException: class Cat cannot be cast to class Dog (Cat and Dog are in unnamed module of loader 'app')
	at Shelter.main(Shelter.java:6)
```

Rex passed the check, so `fetch()` ran. Tom is a Cat, so the cast on line 6 threw, and `fetch()` was never reached. The message names the object's real class first, then the type you asked for: `class Cat cannot be cast to class Dog`. The part in brackets only says where the classes were loaded from.

Why didn't the compiler catch it? The array's declared type is `Animal[]`, and an Animal might be a Dog. Which objects end up in the array is something only the running program knows, so the compiler leaves the check to the JVM.

## A cast that can never work does not compile

The compiler does reject a cast when it can prove no object could ever pass it. Here are three casts it knows enough to judge:

```java title="Broken.java"
public class Broken {
    public static void main(String[] args) {
        String text = "Rex";
        Dog dog = new Dog("Rex");
        Dog fromText = (Dog) text;
        Cat cat = (Cat) dog;
        Runnable job = (Runnable) dog;
    }
}

class Animal {
    String name;
    Animal(String name) { this.name = name; }
    void speak() { System.out.println(name + " makes a sound"); }
}

class Dog extends Animal {
    Dog(String name) { super(name); }
    @Override void speak() { System.out.println(name + " says Woof"); }
    void fetch() { System.out.println(name + " fetches the ball"); }
}

class Cat extends Animal {
    Cat(String name) { super(name); }
    @Override void speak() { System.out.println(name + " says Meow"); }
}
```

```text title="Output"
Broken.java:5: error: incompatible types: String cannot be converted to Dog
        Dog fromText = (Dog) text;
                             ^
Broken.java:6: error: incompatible types: Dog cannot be converted to Cat
        Cat cat = (Cat) dog;
                        ^
2 errors
error: compilation failed
```

A String can never be a Dog, because the two classes are unrelated. Dog and Cat are siblings: a `Dog` variable can only point at a Dog or a subclass of Dog, and since a class has exactly one parent, nothing is both a Dog and a Cat. For two classes, then, a cast compiles only when one is a subclass of the other.

Line 7 compiled, though. `Runnable` is an interface from the JDK, and while Dog doesn't implement it, a subclass of Dog could, and an object of that subclass would pass the cast. If Dog were `final` ([lesson 17](/learn/oop-java/17-final)), no subclass could exist, and line 7 would be an error too.

## instanceof asks before you cast

The safe way to downcast is to ask first. `pet instanceof Dog` is true when the object `pet` points at is a Dog or a subclass of Dog, and false otherwise. It is also false when `pet` is null, so it never throws.

Before Java 16, the test and the cast were two separate steps, and you named the type twice. Since Java 16, a **type pattern** does both: `pet instanceof Dog dog` tests the object and, if the test passes, declares `dog` as a Dog reference to it. Compare the two:

```code-compare
{
  "title": "Test, then cast, or both in one step",
  "panes": [
    {
      "label": "Before Java 16: two steps",
      "tone": "neutral",
      "code": [
        "Animal pet = new Dog(\"Rex\");",
        "if (pet instanceof Dog) {",
        "    Dog dog = (Dog) pet;",
        "    dog.fetch();",
        "}"
      ],
      "notes": [
        { "line": 2, "text": "Test the object's class." },
        { "line": 3, "text": "Then cast, naming the type again. Nothing stops this line casting to a different type by mistake." }
      ],
      "output": ["Rex fetches the ball"]
    },
    {
      "label": "Since Java 16: one pattern",
      "tone": "good",
      "code": [
        "Animal pet = new Dog(\"Rex\");",
        "if (pet instanceof Dog dog) {",
        "    dog.fetch();",
        "}"
      ],
      "notes": [
        { "line": 2, "text": "Test and cast in one step. dog exists only where the test passed." }
      ],
      "output": ["Rex fetches the ball"]
    }
  ],
  "verdict": "Same behaviour. The pattern names the type once, so the test and the cast can never disagree."
}
```

The new variable is called a pattern variable, and it exists only where Java can prove the test passed. That is usually inside the `if`, but it works the other way round too. After an `if` that returns when the test fails, the variable is in scope for the rest of the method:

```java title="Walk.java"
public class Walk {
    static void walk(Animal pet) {
        if (!(pet instanceof Dog dog)) {
            System.out.println("Not a dog, so no walk");
            return;
        }
        dog.fetch();
    }

    public static void main(String[] args) {
        walk(new Dog("Rex"));
        walk(new Cat("Tom"));
        walk(null);
    }
}

class Animal {
    String name;
    Animal(String name) { this.name = name; }
}

class Dog extends Animal {
    Dog(String name) { super(name); }
    void fetch() { System.out.println(name + " fetches the ball"); }
}

class Cat extends Animal {
    Cat(String name) { super(name); }
}
```

```text title="Output"
Rex fetches the ball
Not a dog, so no walk
Not a dog, so no walk
```

The Cat and the null both fail the test and return early, so only Rex reaches line 7. Java accepts `dog.fetch()` there because the only way to reach that line is through a passed test.

## A switch can match on the type (Java 21)

When there are several types to tell apart, Java 21 lets a `switch` match on type. Each `case` holds a type pattern, the cases are tried from top to bottom, and the first one that matches wins:

```java title="Describe.java"
public class Describe {
    static String describe(Object o) {
        return switch (o) {
            case null -> "nothing at all";
            case Dog d -> "a dog called " + d.name;
            case Cat c -> "a cat called " + c.name;
            case Integer i when i > 100 -> "a big number";
            case Integer i -> "a small number";
            default -> "something else";
        };
    }

    public static void main(String[] args) {
        System.out.println(describe(new Dog("Rex")));
        System.out.println(describe(new Cat("Tom")));
        System.out.println(describe(500));
        System.out.println(describe(7));
        System.out.println(describe("Rex"));
        System.out.println(describe(null));
    }
}

class Animal {
    String name;
    Animal(String name) { this.name = name; }
}

class Dog extends Animal { Dog(String name) { super(name); } }

class Cat extends Animal { Cat(String name) { super(name); } }
```

```text title="Output"
a dog called Rex
a cat called Tom
a big number
a small number
something else
nothing at all
```

Three rules are at work here:

- **Guards.** `case Integer i when i > 100` matches only when the type fits and the condition is true. The plain `case Integer i` below it catches the other numbers.
- **Order.** A case that can never match, because a case above it already catches everything it would, is a compile error. That is why the guarded case comes first: below the plain `case Integer i`, which takes every Integer, it could never match.
- **Exhaustive.** A switch with patterns must handle every possible value, so it always has an answer. An `Object` can be anything, so `default` is required. And `default` does not cover null: without `case null`, a null throws a NullPointerException.

## A chain of instanceof is a missing method

Type tests are handy, and easy to overuse. This shape should worry you in a code review, and interviewers know it well:

```java title="Bad: Asking every object what it is"
class Greeter {
    static void greet(Animal a) {
        if (a instanceof Dog d) {
            System.out.println(d.name + " says Woof");
        } else if (a instanceof Cat c) {
            System.out.println(c.name + " says Meow");
        } else {
            System.out.println(a.name + " makes a sound");
        }
    }
}
```

It works today. But how a Dog greets is now decided outside Dog, and every new animal means finding this method, and every one like it, to add a branch. Forget one and nothing warns you: the code compiles, and a new Cow silently takes the last branch.

Choosing code by the object's class is exactly what an overridden method already does ([lesson 18](/learn/oop-java/18-polymorphism)). Move the behaviour onto the type:

```java title="Good: Each class answers for itself"
class Animal {
    String name;
    Animal(String name) { this.name = name; }
    void speak() { System.out.println(name + " makes a sound"); }
}

class Dog extends Animal {
    Dog(String name) { super(name); }
    @Override void speak() { System.out.println(name + " says Woof"); }
}

class Cat extends Animal {
    Cat(String name) { super(name); }
    @Override void speak() { System.out.println(name + " says Meow"); }
}

class Greeter {
    static void greet(Animal a) {
        a.speak();
    }
}
```

Now `greet` has no tests and no casts, and it never changes: a Cow brings its own `speak()`.

Sometimes the behaviour really doesn't belong on the class, such as formatting for a report, or classes from a library you can't edit. Then a switch on type is the right tool, and a sealed hierarchy, one whose parent lists every subclass it allows ([lesson 31](/learn/oop-java/31-sealed-types)), lets the compiler point out a missing case instead of a `default` hiding it.

> [!INTERVIEW]
> If you write `instanceof` in a design round, say why a polymorphic method doesn't fit. An unexplained type check reads as a missing method.

## Common mistakes

```predict-output
{
  "title": "Casting null",
  "code": [
    "Animal a = null;",
    "Dog d = (Dog) a;",
    "System.out.println(d == null);",
    "System.out.println(a instanceof Dog);"
  ],
  "options": ["true, then false", "true, then true", "NullPointerException", "ClassCastException"],
  "answer": 0,
  "output": ["true", "false"],
  "why": "A cast checks only real objects, so null passes any reference cast. instanceof asks whether there is an object of that type, and null is no object, so it is false."
}
```

```predict-output
{
  "title": "An upcast does not change what runs",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Dog rex = new Dog();",
    "        ((Animal) rex).speak();",
    "    }",
    "}",
    "",
    "class Animal {",
    "    void speak() { System.out.println(\"...\"); }",
    "}",
    "",
    "class Dog extends Animal {",
    "    @Override void speak() { System.out.println(\"Woof\"); }",
    "}"
  ],
  "options": ["...", "Woof", "Compile error"],
  "answer": 1,
  "output": ["Woof"],
  "why": "The cast changes the reference type, so the compiler checks speak() in Animal and finds it. At run time the object is still a Dog, so Dog's override runs."
}
```

```predict-output
{
  "title": "The order of the cases",
  "code": [
    "Object o = new Dog(\"Rex\");",
    "String s = switch (o) {",
    "    case Animal a -> \"an animal\";",
    "    case Dog d -> \"a dog\";",
    "    default -> \"something else\";",
    "};",
    "System.out.println(s);"
  ],
  "options": ["an animal", "a dog", "Compile error"],
  "answer": 2,
  "error": "error: this case label is dominated by a preceding case label",
  "why": "Every Dog is an Animal, so the Animal case catches every Dog before the Dog case is tried. A case that can never match is a compile error. Put the more specific case first."
}
```

```predict-output
{
  "title": "Does default catch null?",
  "code": [
    "Object o = null;",
    "String s = switch (o) {",
    "    case Dog d -> \"a dog\";",
    "    default -> \"something else\";",
    "};",
    "System.out.println(s);"
  ],
  "options": ["something else", "NullPointerException", "Compile error"],
  "answer": 1,
  "error": "java.lang.NullPointerException",
  "why": "default never matches null. A switch without case null throws a NullPointerException when given null, as switch always has. Write case null, default -> to handle both."
}
```

## In the interview

### "What is the difference between upcasting and downcasting?"

Upcasting treats an object as one of its supertypes, such as assigning a Dog to an Animal variable. It can never fail, because every Dog is an Animal, so Java does it implicitly. Downcasting goes back down, from Animal to Dog, and you must write it: `(Dog) animal`. The compiler allows it because the object might be a Dog, and the JVM checks it every time it runs, throwing a ClassCastException if it isn't. Neither changes the object. They change the reference type, which decides what you may call, while the object still decides which override runs.

**Next they ask:** "So does `((Animal) dog).speak()` run Animal's version?" No. The cast only changes what the compiler lets you call. The object is still a Dog, so Dog's override runs.

### "When does a ClassCastException happen?"

At run time, when a downcast meets an object that isn't an instance of the target type, like `(Dog) pet` when the pet is a Cat. It is thrown at the cast itself. The compiler let it through because a Dog was possible; casts that can never succeed, like `(Dog) "Rex"` or a Dog cast to its sibling Cat, don't compile. Casting null never throws. You avoid it by testing first with `pet instanceof Dog dog`, or better, by moving the behaviour into an overridden method so no cast is needed.

**Next they ask:** "Is a chain of `instanceof` checks bad design?" Usually. It is polymorphism written by hand, and every new subclass means editing the chain. Move the behaviour onto the type, or, when it doesn't belong there, switch over a sealed hierarchy so the compiler flags a missing case.

## Key takeaways

- A cast changes the type of the reference, and with it what you may call; it never creates, copies or changes an object.
- An upcast (Dog to Animal) is automatic and always safe. A downcast (Animal to Dog) must be written, and the JVM checks it every time it runs.
- A downcast to the wrong class throws a ClassCastException at run time, while a cast that could never succeed, between unrelated or sibling classes, does not compile.
- `x instanceof Dog d` tests and casts in one step, is false for null, and `d` exists only where the test passed.
- A Java 21 `switch` can match on type, with guards and `case null`, and must cover every possible value.
- A long chain of type checks usually means a method belongs on the type, or the hierarchy should be sealed.

## Test your knowledge

```lesson-check
{
  "id": "oop-21-what-the-cast-did",
  "label": "Quick check",
  "question": "Animal a = new Dog(\"Rex\"); Dog d = (Dog) a; What did the cast do?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "It built a new Dog with the Animal's fields copied in.", "feedback": "No. A cast never creates an object. d and a point at the same one." },
    { "id": "b", "text": "It gave a Dog-typed reference to the same object.", "feedback": "Correct. The object was a Dog all along; the cast only changed the type you look through." },
    { "id": "c", "text": "It turned the Animal object into a Dog object.", "feedback": "No. An object's class is fixed when new builds it, and this one was a Dog from the start." }
  ]
}
```

```lesson-check
{
  "id": "oop-21-cat-as-dog",
  "label": "Quick check",
  "question": "Animal a = new Cat(\"Tom\"); Dog d = (Dog) a; What happens?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "It does not compile.", "feedback": "No. An Animal might be a Dog, so the compiler allows the cast and leaves the check to run time." },
    { "id": "b", "text": "d points at the Cat, and the first Dog-only call on d fails.", "feedback": "No. The JVM checks the cast itself, so it fails on this line, before any call." },
    { "id": "c", "text": "A ClassCastException is thrown at run time.", "feedback": "Correct. The JVM checks the object, finds a Cat, and refuses to hand back a Dog reference." }
  ]
}
```

```lesson-check
{
  "id": "oop-21-sibling-cast",
  "label": "Quick check",
  "question": "Dog and Cat both extend Animal. Which cast does not compile?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "(Cat) dog, where dog is declared as Dog", "feedback": "Correct. A Dog variable can only point at a Dog or a Dog subclass, and nothing is both a Dog and a Cat." },
    { "id": "b", "text": "(Cat) animal, where animal is declared as Animal", "feedback": "No. That compiles, because an Animal might be a Cat. The JVM checks it at run time." },
    { "id": "c", "text": "(Animal) dog, where dog is declared as Dog", "feedback": "No. That is an upcast. It always compiles and always succeeds, and you can leave it out." }
  ]
}
```
