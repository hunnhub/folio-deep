---
title: "Overriding: replacing what you inherit"
description: "How a subclass replaces an inherited method, why the object decides which version runs, what @Override and super are for, and the reason behind every overriding rule."
section: "Inheritance"
order: 15
---

When `Dog extends Animal`, a Dog gets every method Animal has ([lesson 13](/learn/oop-java/13-inheritance)). That's handy for `eat()`, which works the same for every animal. It's wrong for `speak()`: Animal's version prints `...`, and a dog should bark. You can't fix it inside Animal, because Animal is shared by every kind of animal and doesn't know which one it is.

What you need is a way for Dog to say "for me, `speak()` works like this", and for that to hold even in code that only knows it has an Animal. That is overriding. It is also easy to get slightly wrong: miss by one parameter type and Java quietly gives you a second method instead, with no warning at all.

> [!IDEA]
> A subclass overrides a method by declaring it again with the same name and parameter types, and from then on the object's class, not the variable's type, decides which version runs.

## A subclass can replace a method it inherits

To override `speak()`, Dog declares a method with exactly the same name and the same parameter list, here an empty one. The name plus the parameter types is called the method's **signature**. Switch through the tabs: Dog and Cat each replace `speak()`, and neither touches `eat()`.

```java title="Animal.java"
public class Animal {
    void speak() {
        System.out.println("...");
    }

    void eat() {
        System.out.println("Eating");
    }
}
```

```java title="Dog.java"
public class Dog extends Animal {
    @Override
    void speak() {
        System.out.println("Woof");
    }
}
```

```java title="Cat.java"
public class Cat extends Animal {
    @Override
    void speak() {
        System.out.println("Meow");
    }
}
```

```java title="Zoo.java"
public class Zoo {
    public static void main(String[] args) {
        Dog rex = new Dog();
        Cat tom = new Cat();
        rex.speak();
        tom.speak();
        rex.eat();
        new Animal().speak();
    }
}
```

```text title="Output"
Woof
Meow
Eating
...
```

Each class answers `speak()` its own way, and `eat()`, which nobody overrode, still runs Animal's code for a Dog. Animal's own `speak()` hasn't gone anywhere: a plain Animal still prints `...`. The `@Override` line above each override is optional; a later section shows why you should always write it.

## The object decides which version runs

Here is the case that matters. The variable's type is Animal, but the object is a Dog:

```java
Animal a = new Dog();
a.speak();    // which speak()?
```

Java resolves every call like this in two stages, and this guide draws them as a **dispatch trace**. The left lane is compile time: the compiler searches the variable's declared type, Animal, and the classes above it, to check that the call is allowed. The right lane is run time: the JVM starts at the class of the actual object and walks up until it finds an implementation. Step through it and watch where each lane stops.

```dispatch-trace
{
  "title": "Animal a: which speak() runs?",
  "code": [
    "Animal a = new Dog();",
    "a.speak();    // Woof",
    "a.eat();      // Eating",
    "a = new Cat();",
    "a.speak();    // Meow"
  ],
  "classes": [
    { "name": "Object", "members": ["toString()", "equals(Object)"] },
    { "name": "Animal", "extends": "Object", "members": ["speak()", "eat()"] },
    { "name": "Dog", "extends": "Animal", "members": ["speak()"] },
    { "name": "Cat", "extends": "Animal", "members": ["speak()"] }
  ],
  "declared": "Animal",
  "object": "Dog",
  "steps": [
    { "call": "a.speak()", "stage": "compile", "at": "Animal", "find": "speak()", "result": "found", "caption": "The compiler knows only the declared type. Animal has speak(), so the line compiles." },
    { "stage": "run", "at": "Dog", "find": "speak()", "result": "runs", "caption": "At run time the search starts at the object's class. Dog overrides speak(), so the search stops right there: Woof." },
    { "call": "a.eat()", "stage": "compile", "at": "Animal", "find": "eat()", "result": "found", "caption": "Animal has eat() too, so this call compiles as well." },
    { "stage": "run", "at": "Dog", "find": "eat()", "result": "not-here", "caption": "Dog has no eat() of its own, so the search moves up one class." },
    { "stage": "run", "at": "Animal", "find": "eat()", "result": "runs", "caption": "Animal's eat() runs, on the Dog object. Not overriding a method simply means using the inherited one." },
    { "call": "a.speak()", "object": "Cat", "stage": "compile", "at": "Animal", "find": "speak()", "result": "found", "caption": "After a = new Cat(), the compiler's answer is the same, because the declared type is still Animal." },
    { "stage": "run", "at": "Cat", "find": "speak()", "result": "runs", "caption": "Same line of code, different object: the search now starts at Cat, and Cat's version runs." }
  ]
}
```

The variable's type only decides whether you may write the call. Which code runs is decided by the object, every time the line runs. Choosing the code from the object at run time is called **dynamic dispatch**; [lesson 19](/learn/oop-java/19-static-and-dynamic-type) looks at both stages in depth.

This is what makes overriding useful. A method written only against Animal, years before anyone wrote Dog, still gets each object's own behaviour:

```java title="Greet.java"
public class Greet {
    static void greet(Animal animal) {
        animal.speak();
        animal.eat();
    }

    public static void main(String[] args) {
        greet(new Dog());
        greet(new Cat());
    }
}

class Animal {
    void speak() { System.out.println("..."); }
    void eat() { System.out.println("Eating"); }
}

class Dog extends Animal {
    @Override void speak() { System.out.println("Woof"); }
}

class Cat extends Animal {
    @Override void speak() { System.out.println("Meow"); }
}
```

```text title="Output"
Woof
Eating
Meow
Eating
```

`greet()` was compiled once and never mentions Dog or Cat, yet it barks for one and meows for the other. One call that behaves differently for each object is polymorphism, the subject of [Part 4](/learn/oop-java/18-polymorphism).

## A near miss adds a method instead of replacing one

An override only counts when the signature matches exactly. If the name or a parameter type differs, Java doesn't complain. It decides you are adding a brand-new method, and the inherited one stays as it was.

The classic victim is `equals`. Every class inherits `equals(Object other)` from Object, and Object's version asks "same object?" ([lesson 04](/learn/oop-java/04-identity-and-equality)). Here a Dog tries to compare dogs by name, but its parameter is a Dog, not an Object:

```java title="Twins.java"
import java.util.List;

public class Twins {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        Dog twin = new Dog("Rex");
        System.out.println(rex.equals(twin));

        List<Dog> dogs = List.of(rex);
        System.out.println(dogs.contains(twin));
    }
}

class Dog {
    private final String name;

    Dog(String name) { this.name = name; }

    public boolean equals(Dog other) {
        return name.equals(other.name);
    }
}
```

```text title="Output"
true
false
```

The first line works because the argument is declared as a Dog, so the compiler picks `equals(Dog)`. The list disagrees, because Dog now has two methods called `equals`: the inherited `equals(Object)` and the new `equals(Dog)`. Two methods with one name and different parameters are called **overloads** ([lesson 20](/learn/oop-java/20-overloading)), and an overload never replaces anything. Step through what happens inside `contains()`:

```dispatch-trace
{
  "title": "Inside contains(): o.equals(e)",
  "code": [
    "// contains(Object o) knows o only as an Object,",
    "// and checks each element e roughly like this:",
    "if (o.equals(e)) return true;"
  ],
  "classes": [
    { "name": "Object", "members": ["equals(Object)", "hashCode()", "toString()"] },
    { "name": "Dog", "extends": "Object", "members": ["equals(Dog)"] }
  ],
  "declared": "Object",
  "object": "Dog",
  "steps": [
    { "call": "o.equals(e)", "stage": "compile", "at": "Object", "find": "equals(Object)", "result": "found", "caption": "contains() was compiled against Object, so the call is fixed to the signature equals(Object)." },
    { "stage": "run", "at": "Dog", "find": "equals(Object)", "result": "not-here", "caption": "The search starts at Dog. equals(Dog) has a different signature, so it is not a match. Keep walking." },
    { "stage": "run", "at": "Object", "find": "equals(Object)", "result": "runs", "caption": "Object's equals runs and compares identity. rex and twin are two objects, so contains() says false." }
  ]
}
```

Library code like `contains()`, `HashSet` and `HashMap` only ever calls `equals(Object)`, so Dog's `equals(Dog)` is invisible to all of it.

## @Override turns a near miss into a compile error

`@Override` is an annotation, a label in the code that the compiler reads. It means "I intend this to replace an inherited method". If nothing above the class has a method with this signature, compilation stops. Add it to the broken Dog:

```java title="Twins.java"
import java.util.List;

public class Twins {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        Dog twin = new Dog("Rex");
        System.out.println(rex.equals(twin));

        List<Dog> dogs = List.of(rex);
        System.out.println(dogs.contains(twin));
    }
}

class Dog {
    private final String name;

    Dog(String name) { this.name = name; }

    @Override
    public boolean equals(Dog other) {
        return name.equals(other.name);
    }
}
```

```text title="Output"
Twins.java:19: error: method does not override or implement a method from a supertype
    @Override
    ^
1 error
error: compilation failed
```

A bug that printed a quiet `false` at run time is now a compile error that points at the line. The fix is to take an Object, exactly as Object's method does, and check what it really is:

```java title="Twins.java"
import java.util.List;

public class Twins {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        Dog twin = new Dog("Rex");
        System.out.println(rex.equals(twin));

        List<Dog> dogs = List.of(rex);
        System.out.println(dogs.contains(twin));
    }
}

class Dog {
    private final String name;

    Dog(String name) { this.name = name; }

    @Override
    public boolean equals(Object other) {
        return other instanceof Dog dog && name.equals(dog.name);
    }

    @Override
    public int hashCode() {
        return name.hashCode();
    }
}
```

```text title="Output"
true
true
```

Now the signature matches, `@Override` is satisfied, and `contains()` runs Dog's version. `other instanceof Dog dog` checks that the argument really is a Dog and, if it is, gives you a Dog variable for it ([lesson 21](/learn/oop-java/21-casting-and-pattern-matching)). A class that overrides `equals` must override `hashCode` too, for reasons [lesson 25](/learn/oop-java/25-equals-and-hashcode) explains.

> [!TIP]
> Put `@Override` on every override, including `toString`, `equals` and `hashCode`. It costs one line and catches typos, wrong parameter types and parent methods that were later renamed.

## super runs the version you replaced

Sometimes a subclass wants to add to the parent's behaviour rather than throw it away. Inside an override, `super.describe()` calls the parent's version of `describe()`. Here Animal describes the part it owns, and Dog adds its breed:

```java title="Animal.java"
public class Animal {
    private final String name;
    private final int age;

    Animal(String name, int age) {
        this.name = name;
        this.age = age;
    }

    String describe() {
        return name + ", age " + age;
    }
}
```

```java title="Dog.java"
public class Dog extends Animal {
    private final String breed;

    Dog(String name, int age, String breed) {
        super(name, age);
        this.breed = breed;
    }

    @Override
    String describe() {
        return super.describe() + ", " + breed;
    }
}
```

```java title="Show.java"
public class Show {
    public static void main(String[] args) {
        Animal a = new Dog("Rex", 3, "Beagle");
        System.out.println(a.describe());
        System.out.println(new Animal("Bella", 5).describe());
    }
}
```

```text title="Output"
Rex, age 3, Beagle
Bella, age 5
```

Dog couldn't build that text itself, because `name` and `age` are private to Animal. Calling `super.describe()` lets Animal do its own part, so if Animal's description grows later, Dog's grows with it. A `super` call is never dispatched: it always runs the parent's version, chosen when the code compiles.

## An override may return a more specific type

The return type of an override may be a subclass of the original one. This is called a **covariant return type**. Below, Animal's `baby()` returns an Animal, and Dog's override promises more: a Dog.

```java title="Litter.java"
public class Litter {
    public static void main(String[] args) {
        Dog rex = new Dog();
        Dog pup = rex.baby();
        pup.fetch();

        Animal a = rex;
        Animal other = a.baby();
        System.out.println(other.getClass().getSimpleName());
    }
}

class Animal {
    Animal baby() { return new Animal(); }
}

class Dog extends Animal {
    @Override
    Dog baby() { return new Dog(); }

    void fetch() { System.out.println("Fetching"); }
}
```

```text title="Output"
Fetching
Dog
```

Through a Dog reference, the compiler knows `baby()` returns a Dog, so `pup.fetch()` needs no cast. Through an Animal reference the caller expects an Animal and gets a Dog, which is an Animal, so nothing it relies on breaks. This works only for object types: a primitive return type such as `int` must stay exactly `int`.

## Every rule keeps the parent's promise

Every overriding rule follows from what you saw in the first trace. Code like `greet()` is checked against the parent's method, and then the override runs in its place. So the override has to keep every promise the parent's method made to its callers. Here is a Dog that tries to break each promise. The methods have the same signatures as Animal's, so Java treats them as overrides and checks them, even without `@Override`.

```java title="Animal.java"
import java.io.IOException;

public class Animal {
    public void speak() { System.out.println("..."); }
    void load() throws IOException { }
    void save() throws IOException { }
    void walk() { }
    final void breathe() { }
    static void info() { }
    int legs() { return 4; }
}
```

```java title="Dog.java"
import java.io.FileNotFoundException;

public class Dog extends Animal {
    void speak() { }                              // public becomes package-private
    void load() throws Exception { }              // a broader checked exception
    void save() throws FileNotFoundException { }  // a narrower one
    void walk() throws IllegalStateException { }  // an unchecked one
    void breathe() { }                            // breathe() is final
    void info() { }                               // info() is static
    long legs() { return 4; }                     // int becomes long
}
```

```java title="Kennel.java"
public class Kennel {
    public static void main(String[] args) {
        Animal a = new Dog();
        a.speak();
    }
}
```

```text title="Output"
Dog.java:4: error: speak() in Dog cannot override speak() in Animal
    void speak() { }                              // public becomes package-private
         ^
  attempting to assign weaker access privileges; was public
Dog.java:5: error: load() in Dog cannot override load() in Animal
    void load() throws Exception { }              // a broader checked exception
         ^
  overridden method does not throw Exception
Dog.java:8: error: breathe() in Dog cannot override breathe() in Animal
    void breathe() { }                            // breathe() is final
         ^
  overridden method is final
Dog.java:9: error: info() in Dog cannot override info() in Animal
    void info() { }                               // info() is static
         ^
  overridden method is static
Dog.java:10: error: legs() in Dog cannot override legs() in Animal
    long legs() { return 4; }                     // int becomes long
         ^
  return type long is not compatible with int
5 errors
```

Five errors, and two lines with none: `save()` and `walk()` are fine. A **checked exception** is one the compiler makes callers catch or declare, such as `IOException`; unchecked ones extend `RuntimeException`, and the compiler never tracks them ([lesson 28](/learn/oop-java/28-exceptions)). Here is the reason behind each rule:

| Rule | Allowed | Why |
| --- | --- | --- |
| Name and parameter types | exactly the same | anything else is a new method, an overload |
| Return type | the same, or a subtype; primitives exactly the same | the caller stores the result as the parent's type |
| Access | the same or wider (package-private, `protected`, `public`) | `Kennel` may call `a.speak()`, so Dog's version must be callable too |
| Checked exceptions | the same, narrower, fewer or none | the caller only handles what the parent's method declares |
| Unchecked exceptions | anything | the compiler never asks callers to handle them |
| `final` methods | can't be overridden | `final` means "no override" ([lesson 17](/learn/oop-java/17-final)) |
| `static` methods | can't be overridden | they belong to the class, not the object; a same-named static in the child hides the parent's ([lesson 16](/learn/oop-java/16-hiding-and-private-methods)) |
| `private` methods | can't be overridden | the child can't see them, so a same-named method is a new one |

Look at `Kennel` once more: `a.speak()` compiles with no `try`, because Animal's `speak()` throws nothing checked. If Dog's version could throw `IOException`, it would escape from code that was never told to expect it. Each rule closes a hole like that one.

## Common mistakes

Four traps that interviewers like. Predict each one before you reveal it.

```predict-output
{
  "title": "Cast it back to Animal",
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
  "why": "A cast changes the type you look through, not the object. The run-time search still starts at Dog. No cast reaches Animal's version on a Dog; only super.speak() inside Dog can."
}
```

```predict-output
{
  "title": "Calling the parent without super",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new Dog().describe());",
    "    }",
    "}",
    "",
    "class Animal {",
    "    String describe() { return \"an animal\"; }",
    "}",
    "",
    "class Dog extends Animal {",
    "    @Override",
    "    String describe() { return describe() + \" that barks\"; }",
    "}"
  ],
  "options": ["an animal that barks", "Compile error", "StackOverflowError"],
  "answer": 2,
  "error": "java.lang.StackOverflowError",
  "why": "Without super., describe() means this.describe(), which is Dog's own version. It calls itself forever until the stack runs out. super.describe() is the way to reach Animal's."
}
```

```predict-output
{
  "title": "equals(Dog) through an Object reference",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Dog rex = new Dog(\"Rex\");",
    "        Object twin = new Dog(\"Rex\");",
    "        System.out.println(rex.equals(twin));",
    "    }",
    "}",
    "",
    "class Dog {",
    "    private final String name;",
    "    Dog(String name) { this.name = name; }",
    "    public boolean equals(Dog other) {",
    "        return name.equals(other.name);",
    "    }",
    "}"
  ],
  "options": ["true", "false", "Compile error"],
  "answer": 1,
  "output": ["false"],
  "why": "twin is declared as Object, so only equals(Object) fits, and Dog never overrode it. Object's identity check runs, and these are two objects."
}
```

```predict-output
{
  "title": "Overriding a private method",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        new Dog().greet();",
    "    }",
    "}",
    "",
    "class Animal {",
    "    private void speak() { System.out.println(\"...\"); }",
    "    void greet() { speak(); }",
    "}",
    "",
    "class Dog extends Animal {",
    "    @Override",
    "    void speak() { System.out.println(\"Woof\"); }",
    "}"
  ],
  "options": ["...", "Woof", "Compile error"],
  "answer": 2,
  "error": "error: method does not override or implement a method from a supertype",
  "why": "Dog can't see Animal's private speak(), so its speak() is a new method, and @Override says so. Without @Override it compiles, and greet() prints ... from Animal's own method."
}
```

## In the interview

### "What are the rules of method overriding?"

Overriding means a subclass redeclares an inherited instance method with the same name and parameter types, and the JVM picks the version from the object's class at run time. The override may return the same type or a subtype, and may keep or widen access but never narrow it. It may throw the same checked exceptions, narrower ones or none, but never new or broader ones; unchecked exceptions are free. Static, private and final methods can't be overridden. I mark every override with `@Override`, so a near miss like `equals(Dog)` fails to compile instead of becoming an overload.

**Next they ask:** "Can an overriding method throw a new checked exception?" No. Callers are compiled against the parent's method and only handle what it declares, so a new checked exception would escape code that was never told to catch it. Narrower, fewer or unchecked exceptions are fine.

**And then:** "Overriding versus overloading?" Overriding replaces an inherited method with the same signature and is chosen at run time from the object. Overloading adds a method with the same name and different parameters, chosen at compile time from the argument types.

> [!INTERVIEW]
> Give the reason, not just the list: "the override must keep every promise the parent's method made, because callers were compiled against the parent". That one sentence is the Liskov Substitution Principle in small ([lesson 41](/learn/oop-java/41-liskov-substitution)).

## Key takeaways

- To override, a subclass declares an inherited instance method again with the same name and parameter types.
- The compiler checks a call against the declared type, and the JVM runs the first version it finds walking up from the object's class.
- A method with the same name but different parameters is an overload, not an override, and `@Override` turns that mistake into a compile error.
- `super.method()` runs the parent's version, so an override can extend the parent's behaviour instead of copying it.
- An override must keep the parent's promises: a return type that is the same or a subtype, access the same or wider, and no new or broader checked exceptions.
- Static, private and final methods can't be overridden.

## Test your knowledge

```lesson-check
{
  "id": "oop-15-which-version",
  "label": "Quick check",
  "question": "Dog overrides speak(). Animal a = new Dog(); a.speak(); runs which version?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Animal's, because a is declared as an Animal.", "feedback": "No. The declared type only decides whether the call compiles. The object decides which code runs." },
    { "id": "b", "text": "Dog's, because the object is a Dog.", "feedback": "Correct. The run-time search starts at the object's class, and Dog has its own speak()." },
    { "id": "c", "text": "Both, Animal's first and then Dog's.", "feedback": "No. An override replaces the parent's version. Animal's runs only if Dog calls super.speak()." }
  ]
}
```

```lesson-check
{
  "id": "oop-15-legal-override",
  "label": "Quick check",
  "question": "Animal declares void load() throws IOException. Which override in Dog compiles?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "void load() throws Exception", "feedback": "No. Exception is broader than IOException, so it could escape callers who only catch IOException." },
    { "id": "b", "text": "private void load() throws IOException", "feedback": "No. private narrows the access, and callers of Animal's load() must still be able to call it." },
    { "id": "c", "text": "public void load() throws FileNotFoundException", "feedback": "Correct. Wider access and a narrower checked exception both keep the parent's promise." }
  ]
}
```

```lesson-check
{
  "id": "oop-15-override-annotation",
  "label": "Quick check",
  "question": "What does @Override do?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Makes the compiler check that the method really overrides an inherited one.", "feedback": "Correct. If no parent has that signature, compilation stops, so near misses are caught." },
    { "id": "b", "text": "Makes the method an override; without it, the parent's version runs.", "feedback": "No. A matching signature overrides with or without the annotation. @Override only asks the compiler to check." },
    { "id": "c", "text": "Stops subclasses from overriding the method again.", "feedback": "No. That is what final does. @Override is a check on this method, not a lock on later ones." }
  ]
}
```
