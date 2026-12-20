---
title: "Static type vs dynamic type: how a call is resolved"
description: "Every method call is answered twice: the compiler checks the declared type to decide what you may call, and the JVM checks the object's class to decide which code runs."
section: "Polymorphism"
order: 19
---

This question confuses almost everyone the first time. The variable below holds a real Dog:

```java
Animal a = new Dog();
a.speak();    // Woof: Dog's version runs
a.fetch();    // does not compile
```

Java clearly knows the object is a Dog, because Dog's `speak()` is the one that runs. So why won't it let you call `fetch()`, which every Dog has? Because Java answers two different questions about every method call, at two different times, and each question looks at something different. Once you can tell the two apart, most polymorphism questions in an interview answer themselves.

> [!IDEA]
> The declared type of a variable decides what you may call, when the code compiles. The class of the object decides which code runs, when the program runs.

## Every reference has two types

In `Animal a = new Dog();` there are two types in play:

- The **static type** (or declared type) is the type written in the declaration, here `Animal`. It never changes, and the compiler can always see it.
- The **dynamic type** (or run-time type) is the class of the object the variable points at right now, here `Dog`. It is only known when the program runs, and it can change: after `a = new Cat();` the same variable points at a Cat.

Why can't the compiler just look at the object? Because in general it can't know what the object will be. It might depend on user input, a file, or a method in some library:

```java
Animal pet = userLikesDogs ? new Dog() : new Cat();
pet.speak();    // Dog or Cat? Only the running program knows.
```

So the compiler works only with what it can be sure of, the declared type, and leaves the rest to run time.

## Question 1, at compile time: may I call this?

When the compiler sees `a.speak()`, it looks up `speak()` in the declared type, `Animal`, and in the classes above it. If it finds the method, the call compiles. If it doesn't, the call is a compile error, even when the object would have had that method. That is the whole reason `a.fetch()` fails: `Animal` has no `fetch()`, and the compiler never looks at the object, because at compile time there is no object yet.

## Question 2, at run time: which code runs?

When the program runs and reaches `a.speak()`, the JVM looks at the actual object. It starts at the object's class, `Dog`. If `Dog` defines `speak()`, which here means it overrides `Animal`'s version, that code runs. If not, the JVM walks up to `Animal`, then to `Object`, and runs the first `speak()` it finds. Choosing the code from the object at run time is called dynamic dispatch, or dynamic binding.

## Watch both questions being answered

Here are four calls on the same `Animal a = new Dog()`. The left lane is the compiler searching the declared type. The right lane is the JVM searching from the object's class. Step through them with Next.

```dispatch-trace
{
  "title": "Animal a = new Dog(): what compiles, and what runs",
  "code": [
    "Animal a = new Dog();",
    "a.speak();          // Woof",
    "a.eat();            // Animal eats",
    "a.fetch();          // does not compile",
    "((Dog) a).fetch();  // Fetching"
  ],
  "classes": [
    { "name": "Object", "members": ["toString()", "hashCode()"] },
    { "name": "Animal", "extends": "Object", "members": ["speak()", "eat()"] },
    { "name": "Dog", "extends": "Animal", "members": ["speak()", "fetch()"] }
  ],
  "declared": "Animal",
  "object": "Dog",
  "steps": [
    {
      "call": "a.speak()",
      "stage": "compile",
      "at": "Animal",
      "find": "speak()",
      "result": "found",
      "caption": "The compiler knows only the declared type, Animal. Animal declares speak(), so the call compiles."
    },
    {
      "stage": "run",
      "at": "Dog",
      "find": "speak()",
      "result": "runs",
      "caption": "At run time the search starts at the object's class. Dog overrides speak(), so Dog's version runs."
    },
    {
      "call": "a.eat()",
      "stage": "compile",
      "at": "Animal",
      "find": "eat()",
      "result": "found",
      "caption": "Animal declares eat(), so this call compiles too."
    },
    {
      "stage": "run",
      "at": "Dog",
      "find": "eat()",
      "result": "not-here",
      "caption": "Dog does not override eat(), so the run-time search moves up one class."
    },
    {
      "stage": "run",
      "at": "Animal",
      "find": "eat()",
      "result": "runs",
      "caption": "Animal's eat() runs, and this inside it is still the Dog."
    },
    {
      "call": "a.fetch()",
      "stage": "compile",
      "at": "Animal",
      "find": "fetch()",
      "result": "not-here",
      "caption": "Animal has no fetch(). The compiler keeps walking up the declared type's chain."
    },
    {
      "stage": "compile",
      "at": "Object",
      "find": "fetch()",
      "result": "missing",
      "caption": "Nothing up to Object declares fetch(), so the call does not compile. The compiler never looks at the object."
    },
    {
      "call": "((Dog) a).fetch()",
      "declared": "Dog",
      "stage": "compile",
      "at": "Dog",
      "find": "fetch()",
      "result": "found",
      "caption": "A cast changes the type you look through, not the object. Through a Dog reference, fetch() compiles."
    }
  ]
}
```

The last step shows the way out: a cast. `(Dog) a` doesn't change the object at all. It gives you a `Dog`-typed view of it, so the compiler searches `Dog` and finds `fetch()`. If the object turned out not to be a Dog, the cast would fail at run time with a `ClassCastException`, which is why you normally check first.

## One object, three ways to look at it

The same Dog can sit behind references of three different types. The object never changes, but what you're allowed to write does:

```java title="Views.java"
public class Views {
    public static void main(String[] args) {
        Dog dog = new Dog();
        Animal animal = dog;
        Object object = dog;

        dog.fetch();
        animal.speak();
        animal.eat();
        System.out.println(object.getClass().getSimpleName());
        System.out.println(object == animal);
    }
}

class Animal {
    void speak() { System.out.println("..."); }
    void eat() { System.out.println("Animal eats"); }
}

class Dog extends Animal {
    @Override void speak() { System.out.println("Woof"); }
    void fetch() { System.out.println("Fetching"); }
}
```

```text title="Output"
Fetching
Woof
Animal eats
Dog
true
```

`animal.speak()` printed `Woof`, so Dog's code ran even through an `Animal` reference. `getClass()` reports the object's real class, `Dog`, and `==` confirms all three variables point at one object.

| Reference | What you may call | Which `speak()` runs |
| --- | --- | --- |
| `Dog dog` | `fetch()`, `speak()`, `eat()`, Object's methods | Dog's |
| `Animal animal` | `speak()`, `eat()`, Object's methods | Dog's |
| `Object object` | Object's methods only | can't be called |

The compiler's own error message tells you it looked at the declared type. Try calling a Dog method through the other two references:

```java title="Broken.java"
public class Broken {
    public static void main(String[] args) {
        Animal animal = new Dog();
        Object object = animal;
        animal.fetch();
        object.speak();
    }
}

class Animal {
    void speak() { System.out.println("..."); }
    void eat() { System.out.println("Animal eats"); }
}

class Dog extends Animal {
    @Override void speak() { System.out.println("Woof"); }
    void fetch() { System.out.println("Fetching"); }
}
```

```text title="Output"
Broken.java:5: error: cannot find symbol
        animal.fetch();
              ^
  symbol:   method fetch()
  location: variable animal of type Animal
Broken.java:6: error: cannot find symbol
        object.speak();
              ^
  symbol:   method speak()
  location: variable object of type Object
2 errors
error: compilation failed
```

Read the last line of each error: "variable animal of type Animal". The compiler is telling you exactly which type it searched. When you really need Dog behaviour, check the object first and let Java cast it for you:

```java title="Good: Check the object, then use it as a Dog"
if (animal instanceof Dog dog) {
    dog.fetch();
}
```

`instanceof Dog dog` tests the dynamic type at run time and, if it matches, gives you a `Dog` variable to use ([lesson 21](/learn/oop-java/21-casting-and-pattern-matching)).

> [!TIP]
> If you find yourself casting a lot, the method you keep reaching for probably belongs on the declared type. Asking "what is this object?" all over the code is usually a sign of missing polymorphism.

## What is decided early, and what late

Not every call waits until run time. Only methods that can be overridden are chosen from the object. Everything else is fixed by the compiler from the declared type, which is called static binding:

| Call | Decided | By |
| --- | --- | --- |
| an instance method that can be overridden | at run time | the object's class |
| a static method | at compile time | the declared type ([lesson 16](/learn/oop-java/16-hiding-and-private-methods)) |
| a private method | at compile time | the class that declares it; nothing can override it |
| a final method | at compile time, in effect | nothing can override it, so the JVM can call it directly |
| a constructor, `new Dog()` | at compile time | the class named after `new` |
| `super.speak()` | at compile time | the parent class |
| the choice between overloads | at compile time | the declared types of the arguments ([lesson 20](/learn/oop-java/20-overloading)) |
| a field, `animal.name` | at compile time | the declared type; fields are never overridden |

## How the JVM finds the method so quickly

You can see the compiler's answer to question 1 in the bytecode. Here is part of `main` from `Views.java`, as `javap -c Views` prints it:

```text title="javap -c Views"
      16: aload_2
      17: invokevirtual #13                 // Method Animal.speak:()V
      20: aload_2
      21: invokevirtual #18                 // Method Animal.eat:()V
```

The instruction names `Animal.speak`, because the declared type was all the compiler knew. The word `invokevirtual` tells the JVM to pick the real implementation from the object when the line runs. HotSpot, the standard JVM, makes that cheap with a method table for each class: a copy of the parent's table, with overridden entries replaced and new methods added at the end.

| Slot | Animal's table | Dog's table |
| --- | --- | --- |
| `toString()` | Object's | Object's |
| `speak()` | Animal's | Dog's (overridden) |
| `eat()` | Animal's | Animal's (inherited) |
| `fetch()` | | Dog's (new) |

Because `speak()` sits in the same slot in both tables, a call costs one lookup no matter how deep the hierarchy: find the object's class, read the slot, jump. Static methods compile to `invokestatic`, and constructors and `super` calls to `invokespecial`, so none of them need the table.

## Common mistakes

```predict-output
{
  "title": "It really is a Dog",
  "code": [
    "Animal a = new Dog();",
    "Dog d = a;",
    "d.fetch();"
  ],
  "options": ["Fetching", "Compile error", "ClassCastException at run time"],
  "answer": 1,
  "error": "error: incompatible types: Animal cannot be converted to Dog",
  "why": "Assignment is checked against declared types. Not every Animal is a Dog, so the compiler refuses, even though this one is. Dog d = (Dog) a; compiles."
}
```

```predict-output
{
  "title": "A call from inside the parent",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Animal a = new Dog();",
    "        a.greet();",
    "    }",
    "}",
    "",
    "class Animal {",
    "    void speak() { System.out.println(\"...\"); }",
    "    void greet() { speak(); }",
    "}",
    "",
    "class Dog extends Animal {",
    "    @Override void speak() { System.out.println(\"Woof\"); }",
    "}"
  ],
  "options": ["...", "Woof", "Compile error"],
  "answer": 1,
  "output": ["Woof"],
  "why": "Inside greet(), speak() means this.speak(), and this is the Dog. Calls inside a class are dispatched like any other, so Dog's override runs."
}
```

```predict-output
{
  "title": "The same, with speak() private",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Animal a = new Dog();",
    "        a.greet();",
    "    }",
    "}",
    "",
    "class Animal {",
    "    private void speak() { System.out.println(\"...\"); }",
    "    void greet() { speak(); }",
    "}",
    "",
    "class Dog extends Animal {",
    "    void speak() { System.out.println(\"Woof\"); }",
    "}"
  ],
  "options": ["...", "Woof", "Compile error"],
  "answer": 0,
  "output": ["..."],
  "why": "A private method is invisible to Dog, so Dog's speak() is a new method, not an override. Adding @Override would not compile. greet() calls Animal's own speak()."
}
```

```predict-output
{
  "title": "A static method through an Animal reference",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Animal a = new Dog();",
    "        System.out.println(a.kind());",
    "    }",
    "}",
    "",
    "class Animal {",
    "    static String kind() { return \"animal\"; }",
    "}",
    "",
    "class Dog extends Animal {",
    "    static String kind() { return \"dog\"; }",
    "}"
  ],
  "options": ["animal", "dog", "Compile error"],
  "answer": 0,
  "output": ["animal"],
  "why": "Static methods belong to the class, not the object. a.kind() compiles to Animal.kind() from the declared type, and the object is never consulted. Dog's kind() hides Animal's; it does not override it."
}
```

## In the interview

### "What is the difference between static and dynamic binding?"

Static binding is decided by the compiler, from declared types. Dynamic binding is decided by the JVM at run time, from the object's actual class. In Java, instance methods that can be overridden are bound dynamically: `animal.speak()` runs Dog's version when the object is a Dog. Static, private and final methods, constructors, `super` calls, the choice between overloads, and field access are all bound statically.

**Next they ask:** "If the object is a Dog, why can't I call `fetch()` through an Animal reference?" Because that check happens at compile time, and the compiler only knows the declared type, under which not every object has `fetch()`. Check and cast first: `if (animal instanceof Dog d) d.fetch();`.

**And then:** "How does the JVM make dynamic dispatch fast?" Each class has a method table, and an override takes its parent's slot, so a call is one indexed lookup on the object's class.

> [!INTERVIEW]
> Draw the two lanes when you answer. "Compile time looks at the variable's type, run time looks at the object" is the sentence interviewers want to hear, and the picture proves you understand it.

## Key takeaways

- Every reference has a static type (what it was declared as) and a dynamic type (the class of the object it points at).
- The compiler checks calls against the static type, so a method missing there does not compile, whatever the object is.
- At run time the JVM starts at the object's class and runs the first matching method it finds walking up.
- Only overridable instance methods are chosen at run time; static, private and final methods, constructors, overloads and fields are fixed at compile time.
- A cast or `instanceof` changes the type you look through, never the object.

## Test your knowledge

```lesson-check
{
  "id": "oop-19-object-reference",
  "label": "Quick check",
  "question": "Object o = new Dog(); o.speak(); What happens?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Woof is printed.", "feedback": "No. That would be the run-time question, but the call never gets past the compiler." },
    { "id": "b", "text": "It does not compile.", "feedback": "Correct. The compiler searches the declared type, Object, and Object has no speak()." },
    { "id": "c", "text": "ClassCastException at run time.", "feedback": "No. There is no cast here, and the problem is caught before the program runs." }
  ]
}
```

```lesson-check
{
  "id": "oop-19-inherited",
  "label": "Quick check",
  "question": "Dog does not override eat(). Animal a = new Dog(); a.eat(); runs which code?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Animal's eat(), on the Dog object.", "feedback": "Correct. The run-time search starts at Dog, finds nothing, and moves up to Animal." },
    { "id": "b", "text": "Nothing, because Dog has no eat().", "feedback": "No. Dog inherits eat(). The search walks up until it finds an implementation." },
    { "id": "c", "text": "It does not compile.", "feedback": "No. The declared type, Animal, declares eat(), so the compiler is happy." }
  ]
}
```

```lesson-check
{
  "id": "oop-19-run-time",
  "label": "Quick check",
  "question": "Which of these is decided at run time?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Which overload of print() is chosen", "feedback": "No. Overloads are chosen by the compiler from the declared argument types." },
    { "id": "b", "text": "Which override of speak() runs", "feedback": "Correct. Overrides are chosen from the object's class, at run time." },
    { "id": "c", "text": "Which static describe() runs", "feedback": "No. Static methods are bound to the declared type at compile time." }
  ]
}
```
