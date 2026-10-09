---
title: "Static type vs dynamic type: how a call is resolved"
description: "Every method call is resolved twice: the compiler checks the declared type to decide what you may call, and the JVM checks the object's class to decide which code runs."
section: "Polymorphism"
order: 19
---

`Animal a = new Dog();` holds a real Dog. `a.speak()` barks like a Dog, yet `a.fetch()` does not compile. One line seems to know the object is a Dog and the next seems to forget it. Both are correct, because two different questions are answered at two different times.

> **The idea:** every call answers two questions: the declared type decides what you may call, at compile time, and the object's class decides which code runs, at run time.

## See it

Four calls on one reference. The left lane is the compiler searching the declared type; the right lane is the JVM searching from the object's class.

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

Stage one never looks at objects, because at compile time there are none. Stage two never revisits what stage one allowed; it only picks the implementation. Every polymorphism question in an interview is about one of these two stages.

### How the JVM finds the method fast

The compiler writes its stage-one answer into the bytecode. Here is part of `main` from `Views.java` below, as `javap -c Views` prints it:

```text title="javap -c Views"
      16: aload_2
      17: invokevirtual #13                 // Method Animal.speak:()V
      20: aload_2
      21: invokevirtual #18                 // Method Animal.eat:()V
```

The instruction names `Animal.speak`, because the declared type is all the compiler knew. `invokevirtual` tells the JVM to choose the implementation from the object at run time. HotSpot, the standard JVM, makes that cheap with a method table per class: a copy of the parent's table, with overridden slots replaced and new methods added at the end.

| Slot | Animal's table | Dog's table |
| --- | --- | --- |
| `toString()` | Object's | Object's |
| `speak()` | Animal's | Dog's (overridden) |
| `eat()` | Animal's | Animal's (inherited) |
| `fetch()` | | Dog's (new) |

`speak()` sits in the same slot in both tables, so a call is one lookup however deep the hierarchy: read the object's class, read the slot, jump. Static methods compile to `invokestatic`, and constructors and `super` calls to `invokespecial`, so none of them consult the table.

## Code it

One Dog behind three references of different types:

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

`getClass()` reports the object's class, which never changed: one Dog, three arrows. What each reference lets you write is a different list:

| Reference | You may call | `speak()` runs |
| --- | --- | --- |
| `Dog dog` | `fetch()`, `speak()`, `eat()`, Object's methods | Dog's |
| `Animal animal` | `speak()`, `eat()`, Object's methods | Dog's |
| `Object object` | Object's methods only | can't be called |

The compiler's error message says outright where it looked:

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

"Variable animal of type Animal": the declared type, not the Dog it holds.

## Rules

| Call | Bound | Decided by |
| --- | --- | --- |
| an instance method that can be overridden | at run time | the object's class |
| a static method | at compile time | the declared type ([lesson 16](/learn/oop-java/16-hiding-and-private-methods)) |
| a private method | at compile time | the class that declares it; nothing can override it |
| a final method | at compile time, in effect | nothing can override it, so the JVM can call it directly |
| a constructor, `new Dog()` | at compile time | the class named after `new` |
| `super.speak()` | at compile time | the parent class |
| the choice between overloads | at compile time | the declared types of the arguments ([lesson 20](/learn/oop-java/20-overloading)) |
| a field, `animal.name` | at compile time | the declared type; fields are never overridden |

## Traps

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

Static binding is decided by the compiler from declared types. Dynamic binding is decided by the JVM at run time from the object's actual class. In Java, instance methods that can be overridden are bound dynamically: `animal.speak()` runs Dog's version when the object is a Dog. Static, private and final methods, constructors, `super` calls, the choice between overloads and field access are all bound statically.

**Next they ask:** "If the object is a Dog, why can't I call `fetch()` through an Animal reference?" The check happens at compile time, and the compiler only knows the declared type, under which not every object has `fetch()`. Test and cast first: `if (animal instanceof Dog d) d.fetch();` ([lesson 21](/learn/oop-java/21-casting-and-pattern-matching)).

**And then:** "How does the JVM make dynamic dispatch fast?" Each class has a method table, and an override takes its parent's slot, so a call is one indexed lookup on the object's class.

## Check yourself

```lesson-check
{
  "id": "oop-19-object-reference",
  "label": "Quick check",
  "question": "Object o = new Dog(); o.speak(); What happens?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Woof is printed.", "feedback": "No. That would be stage two, but the call never gets past stage one." },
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
    { "id": "c", "text": "It does not compile.", "feedback": "No. The declared type, Animal, declares eat(), so stage one passes." }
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
