---
title: "Inheritance: is-a, with Object at the top"
description: "A subclass object is a superclass object with more added. What a Dog really inherits from Animal, why private fields are there but out of reach, and why every class sits under Object."
section: "Inheritance"
order: 13
---

Say you're modelling an animal shelter. A dog has a name and eats. A cat has a name and eats. Write the two classes separately and you write the same field and the same methods twice, and from then on every fix has to be made twice too.

Java's answer is inheritance: write the shared part once, in an `Animal` class, and let `Dog` and `Cat` build on it. You have also been using inheritance all along without knowing it. Write a class with nothing inside, and its objects still have `toString()`, `equals()` and `hashCode()`. Those methods have to come from somewhere.

> [!IDEA]
> A Dog object is an Animal object with more added: it carries every field Animal declares, can use every member Animal lets it see, and can add new behaviour or replace what it inherits.

## Two classes that repeat each other

Here is the shelter without inheritance. Compare `Cat` with `Dog` line by line:

```java title="Bad: Dog and Cat each keep their own copy of the same code"
class Dog {
    private String name;
    private int tricks;

    Dog(String name) { this.name = name; }
    String name() { return name; }
    void eat() { System.out.println(name + " eats"); }
    void learnTrick() { tricks++; }
}

class Cat {
    private String name;

    Cat(String name) { this.name = name; }
    String name() { return name; }
    void eat() { System.out.println(name + " eats"); }
    void purr() { System.out.println(name + " purrs"); }
}
```

The `name` field, `name()` and `eat()` are written twice, word for word. If the shelter starts logging meals, you edit `eat()` in both classes, and if you forget one, they quietly drift apart. A rabbit would mean a third copy. And because `Dog` and `Cat` are unrelated types, there is no way to write one method that feeds any animal: you'd need a `feed(Dog)` and a `feed(Cat)`.

## `extends` puts the shared code in one place

Move what every animal has into a class of its own, `Animal`. Then `class Dog extends Animal` says: a Dog is an Animal, plus whatever this class adds. Switch tabs to see all four files:

```java title="Animal.java"
public class Animal {
    private String name;

    public Animal(String name) {
        this.name = name;
    }

    public String name() {
        return name;
    }

    public void eat() {
        System.out.println(name + " eats");
    }
}
```

```java title="Dog.java"
public class Dog extends Animal {
    private int tricks;

    public Dog(String name) {
        super(name);
    }

    public int tricks() {
        return tricks;
    }

    public void learnTrick() {
        tricks++;
    }
}
```

```java title="Cat.java"
public class Cat extends Animal {
    public Cat(String name) {
        super(name);
    }

    public void purr() {
        System.out.println(name() + " purrs");
    }
}
```

```java title="Shelter.java"
public class Shelter {
    static void feed(Animal animal) {
        animal.eat();
    }

    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        Cat tom = new Cat("Tom");
        feed(rex);
        feed(tom);
        rex.learnTrick();
        System.out.println(rex.name() + " knows " + rex.tricks() + " trick");
        tom.purr();
    }
}
```

```text title="Output"
Rex eats
Tom eats
Rex knows 1 trick
Tom purrs
```

`Dog` never declares `eat()` or `name()`, yet both work on `rex`, and one `feed` method takes any animal. Here are the words for what happened:

- `Animal` is the **superclass** of `Dog` (also called its parent or base class), and `Dog` is a **subclass** of `Animal` (a child or derived class).
- `Dog` **inherits** Animal's members: it has them without writing them. Public and protected members always come along; package-private ones only when both classes are in the same package ([lesson 10](/learn/oop-java/10-access-modifiers)).
- Each subclass declares only what it **adds**: `Dog` a trick counter, `Cat` a `purr()`.

Logging meals is now one edit in `Animal`, and every subclass picks it up.

One thing does not come along: constructors are never inherited. If `Dog` inherited `Animal(String)`, then `new Dog("Rex")` could skip whatever setup Dog's own fields need. So `Dog` writes its own constructor, and `super(name)` inside it calls Animal's constructor to fill in the name. The exact order an object is built in is [lesson 14](/learn/oop-java/14-constructors-in-a-hierarchy).

The relationship `extends` sets up is called **is-a**: every Dog is an Animal. That is why `feed(rex)` compiles. Anywhere an `Animal` is expected, a Dog will do.

> [!TIP]
> Before you write `extends`, say the sentence out loud: "every Dog is an Animal". If it's false, or only true some of the time, give the class a field instead of a parent ([lesson 35](/learn/oop-java/35-composition-over-inheritance)).

## A Dog object has an Animal part inside

So what does `new Dog("Rex")` put on the heap: an Animal, a Dog, or both? Step through to find out. Each field is labelled with the class that declared it, so `Animal.name` is the field from `Animal`.

```heap-view
{
  "title": "One Dog, with an Animal part inside",
  "code": [
    "Dog rex = new Dog(\"Rex\");",
    "rex.learnTrick();",
    "rex.eat();",
    "Animal pet = rex;",
    "System.out.println(pet.name());"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "new Dog builds one object with room for both classes' fields. super(name) filled in Animal's; tricks starts at 0.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "Animal.name": "\"Rex\"", "Dog.tricks": 0 } }]
    },
    {
      "line": 2,
      "caption": "learnTrick() is Dog's code, and it changes Dog's own field.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "Animal.name": "\"Rex\"", "Dog.tricks": 1 } }]
    },
    {
      "line": 3,
      "caption": "eat() is Animal's code, running on this Dog. It reads name from the Animal part of the same object.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "Animal.name": "\"Rex\"", "Dog.tricks": 1 } }],
      "out": ["Rex eats"]
    },
    {
      "line": 4,
      "caption": "Every Dog is an Animal, so an Animal variable may point at it. Nothing is copied or converted: still one object.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "pet": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "Animal.name": "\"Rex\"", "Dog.tricks": 1 } }]
    },
    {
      "line": 5,
      "caption": "name() is Animal's public method, the only way code outside Animal can read the private name.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "pet": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "Animal.name": "\"Rex\"", "Dog.tricks": 1 } }],
      "out": ["Rex"]
    }
  ]
}
```

`new Dog` never built a separate Animal. It built one object with room for the fields of every class above it, which is what is-a means in memory: everything an Animal has, the Dog has too.

## Private fields come along, but Dog can't touch them

The Dog carries `Animal.name` inside it. So can `Dog`'s own code use `name`? Here is a Dog that tries to rename itself:

```java title="Rename.java"
public class Rename {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        rex.rename("Max");
        System.out.println(rex.name());
    }
}

class Animal {
    private String name;
    Animal(String name) { this.name = name; }
    String name() { return name; }
}

class Dog extends Animal {
    Dog(String name) { super(name); }
    void rename(String newName) { name = newName; }
}
```

```text title="Output"
Rename.java:17: error: name has private access in Animal
    void rename(String newName) { name = newName; }
                                  ^
1 error
error: compilation failed
```

The compiler refuses. `private` means private to the class that declares it, and `Dog` is a different class, even though the field sits inside every Dog object. So private fields are inherited as storage, not as access: the field is in the object because Animal's own methods, like `eat()`, need it, but only Animal's code can name it.

There is a good reason for the wall. Anyone can write `class Hack extends Animal`. If subclasses could reach private fields, `private` would protect nothing, and any subclass could skip Animal's rules about names. Instead, Animal decides what subclasses may do by offering methods:

```java title="Good: Animal offers the change, with its own rule"
class Animal {
    private String name;

    Animal(String name) { this.name = name; }
    String name() { return name; }

    void rename(String newName) {
        if (newName == null || newName.isBlank()) {
            throw new IllegalArgumentException("a name is required");
        }
        name = newName;
    }
}
```

Every subclass inherits `rename`, check included, and none of them can get around it. Marking the field `protected` would also compile, but then every subclass could skip the check.

> [!NOTE]
> The Java Language Specification says private members are not inherited. It is talking about the name, which `Dog` can't use. The storage is still in every Dog.

## Every class extends Object

`Animal` names no parent. When a class doesn't say `extends`, the compiler makes it extend `java.lang.Object`. So every class has exactly one superclass, except `Object`, which has none, and every object in Java is an Object.

Here is the shelter's family tree as a class diagram. Each box is a class with its fields, then its methods (`-` private, `+` public, `#` protected), and a hollow triangle points from a subclass to its parent. Step through it:

```class-diagram
{
  "title": "The shelter's family tree, with Object at the top",
  "types": [
    { "name": "Object", "at": [1, 0], "members": ["+ toString() : String", "+ equals(Object o) : boolean", "+ hashCode() : int", "+ getClass() : Class<?>", "# clone() : Object", "# finalize() : void", "+ wait(), notify(), notifyAll()"] },
    { "name": "Animal", "at": [1, 1], "members": ["- name : String", "+ Animal(String name)", "+ name() : String", "+ eat() : void"] },
    { "name": "Dog", "at": [0, 2], "members": ["- tricks : int", "+ Dog(String name)", "+ tricks() : int", "+ learnTrick() : void"] },
    { "name": "Cat", "at": [2, 2], "members": ["+ Cat(String name)", "+ purr() : void"] }
  ],
  "relations": [
    { "from": "Animal", "to": "Object", "type": "extends" },
    { "from": "Dog", "to": "Animal", "type": "extends" },
    { "from": "Cat", "to": "Animal", "type": "extends" }
  ],
  "steps": [
    {
      "show": ["Animal", "Dog", "Cat"],
      "caption": "The classes you wrote. Dog and Cat list only what they add; each triangle points at the parent they inherit the rest from."
    },
    {
      "show": ["Object", "Animal", "Dog", "Cat"],
      "focus": ["Object", "Animal->Object"],
      "caption": "Object sits above Animal, though no file mentions it. Every method in its box is inherited by every class below."
    },
    {
      "focus": ["Dog->Animal", "Animal->Object"],
      "caption": "Inheritance chains upward. A Dog is an Animal and an Object, so it has every accessible member on the way up."
    }
  ]
}
```

You can ask Java for the chain yourself. `Dog.class` is an object that describes the Dog class, and its `getSuperclass()` returns the one describing the parent (`Class<?>` just means a Class of some type):

```java title="Chain.java"
public class Chain {
    public static void main(String[] args) {
        Class<?> c = Dog.class;
        while (c != null) {
            System.out.println(c.getSimpleName());
            c = c.getSuperclass();
        }

        Dog rex = new Dog("Rex");
        System.out.println(rex.equals(rex));
        String expected = "Dog@" + Integer.toHexString(rex.hashCode());
        System.out.println(rex.toString().equals(expected));
    }
}

class Animal {
    private String name;
    Animal(String name) { this.name = name; }
}

class Dog extends Animal {
    Dog(String name) { super(name); }
}
```

```text title="Output"
Dog
Animal
Object
true
true
```

The loop climbs from Dog to Animal to Object, then stops, because Object's parent is `null`. The last lines use `equals`, `hashCode` and `toString`, which neither Dog nor Animal wrote: all three came from Object. The final `true` confirms what Object's `toString()` returns: the class name, an `@` and the hash code in hex, the `Dog@6d06d69c` kind of text you get when you print an object whose class never replaced it.

Here is everything every object inherits:

| Method | What Object's version does | Can you override it? |
| --- | --- | --- |
| `toString()` | class name, `@`, hash code in hex | yes, and you usually should |
| `equals(Object o)` | true only for the same object, like `==` | yes, together with `hashCode` ([lesson 25](/learn/oop-java/25-equals-and-hashcode)) |
| `hashCode()` | a number for the object, used by hash tables | yes, together with `equals` |
| `getClass()` | the class the object was created from | no, it's `final` |
| `clone()` | a field-by-field copy, if the class implements `Cloneable`; `protected` | yes, rarely wise ([lesson 27](/learn/oop-java/27-shallow-and-deep-copy)) |
| `finalize()` | nothing; deprecated for removal since Java 18 | don't ([lesson 09](/learn/oop-java/09-object-lifetime-and-gc)) |
| `wait()` (three forms), `notify()`, `notifyAll()` | coordinate threads that share the object | no, they're `final` |

## Replacing an inherited method, and reaching the original with `super`

A subclass can also replace a method it inherits by declaring one with the same name and parameters. That is called **overriding**, and `@Override` asks the compiler to confirm you really are replacing something ([lesson 15](/learn/oop-java/15-overriding)). Below, `Animal` replaces Object's `toString()`, and `Dog` replaces Animal's. Inside Dog's version, `super.toString()` runs the version Dog replaced, so Dog builds on Animal's text instead of copying it. The classes are trimmed to what matters here:

```java title="Animal.java"
public class Animal {
    private String name;

    public Animal(String name) {
        this.name = name;
    }

    @Override
    public String toString() {
        return getClass().getSimpleName() + " " + name;
    }
}
```

```java title="Dog.java"
public class Dog extends Animal {
    private int tricks;

    public Dog(String name) {
        super(name);
    }

    public void learnTrick() {
        tricks++;
    }

    @Override
    public String toString() {
        return super.toString() + ", " + tricks + " tricks";
    }
}
```

```java title="Cat.java"
public class Cat extends Animal {
    public Cat(String name) {
        super(name);
    }
}
```

```java title="Shelter.java"
public class Shelter {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        rex.learnTrick();
        rex.learnTrick();
        System.out.println(rex);
        System.out.println(new Cat("Tom"));
    }
}
```

```text title="Output"
Dog Rex, 2 tricks
Cat Tom
```

Follow the two lines of output:

1. `println(rex)` calls `rex.toString()`. Dog has its own, so Dog's runs.
2. Dog's version calls `super.toString()`, which runs Animal's on the same object. Animal's uses `getClass()`, another method from Object, which reports the class the object was created from, so it says `Dog`, not `Animal`.
3. `Cat` declares no `toString()`, so it inherits Animal's and prints `Cat Tom`.

Object's version, the one with the `@`, never runs for an animal now: each object uses the `toString()` nearest its own class.

## One parent only: why Java refuses two

If every class has one parent, could a class have two? A dog can be a pet and a working animal at once. Java says no: its grammar allows exactly one class after `extends`.

```java title="Two.java"
public class Two {
    public static void main(String[] args) {
        System.out.println(new Dog());
    }
}

class Animal {}
class Pet extends Animal {}
class WorkingAnimal extends Animal {}
class Dog extends Pet, WorkingAnimal {}
```

```text title="Output"
Two.java:10: error: '{' expected
class Dog extends Pet, WorkingAnimal {}
                     ^
1 error
error: compilation failed
```

To see why, picture the classes as if it were allowed. Step through the shape they make, which is called the diamond:

```class-diagram
{
  "title": "The diamond: what two parents would mean",
  "types": [
    { "name": "Animal", "at": [1, 0], "members": ["- age : int", "+ eat() : void"] },
    { "name": "Pet", "at": [0, 1], "members": ["+ eat() : void"] },
    { "name": "WorkingAnimal", "at": [2, 1], "members": ["+ eat() : void"] },
    { "name": "Dog", "at": [1, 2] }
  ],
  "relations": [
    { "from": "Pet", "to": "Animal", "type": "extends" },
    { "from": "WorkingAnimal", "to": "Animal", "type": "extends" },
    { "from": "Dog", "to": "Pet", "type": "extends" },
    { "from": "Dog", "to": "WorkingAnimal", "type": "extends" }
  ],
  "steps": [
    {
      "show": ["Animal", "Pet", "WorkingAnimal"],
      "caption": "Legal so far: Pet and WorkingAnimal both extend Animal, and each overrides eat() in its own way."
    },
    {
      "show": ["Animal", "Pet", "WorkingAnimal", "Dog"],
      "focus": ["Dog->Pet", "Dog->WorkingAnimal"],
      "caption": "Now give Dog both parents, which Java forbids. A Dog's eat() has two equally good candidates, and nothing says which runs."
    },
    {
      "focus": ["Animal"],
      "caption": "Animal's age reaches Dog along two paths. Does a Dog hold one age or two? Either answer surprises someone."
    }
  ]
}
```

C++ allows this and needs extra rules to answer those questions. Java removes the questions instead: one superclass per class, so every inherited field and method has exactly one path up. A class may still implement many interfaces ([lesson 23](/learn/oop-java/23-interfaces)). Interfaces hold no instance fields, so there is no state to duplicate, and if two of them supply the same default method (an interface method with a body), the compiler makes the class choose ([lesson 24](/learn/oop-java/24-abstract-class-vs-interface)).

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "A constructor Dog never wrote",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Dog d = new Dog(\"Rex\");",
    "        System.out.println(d.name());",
    "    }",
    "}",
    "",
    "class Animal {",
    "    private String name = \"nobody\";",
    "    Animal() {}",
    "    Animal(String name) { this.name = name; }",
    "    String name() { return name; }",
    "}",
    "",
    "class Dog extends Animal {}"
  ],
  "options": ["Rex", "nobody", "Compile error"],
  "answer": 2,
  "error": "error: constructor Dog in class Dog cannot be applied to given types",
  "why": "Constructors are not inherited. Dog declares none, so it gets only the free no-argument one, which calls super(). To accept a name, Dog must declare Dog(String name) { super(name); }."
}
```

```predict-output
{
  "title": "Forgetting super.",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new Dog(\"Rex\"));",
    "    }",
    "}",
    "",
    "class Animal {",
    "    private String name;",
    "    Animal(String name) { this.name = name; }",
    "    @Override",
    "    public String toString() { return \"Animal \" + name; }",
    "}",
    "",
    "class Dog extends Animal {",
    "    Dog(String name) { super(name); }",
    "    @Override",
    "    public String toString() { return toString() + \" the dog\"; }",
    "}"
  ],
  "options": ["Animal Rex the dog", "Rex the dog", "StackOverflowError"],
  "answer": 2,
  "error": "StackOverflowError",
  "why": "Without super., toString() means this.toString(), which is Dog's own method. It calls itself until the stack runs out. super.toString() is how you ask for Animal's version."
}
```

```predict-output
{
  "title": "Two dogs called Rex",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Dog a = new Dog(\"Rex\");",
    "        Dog b = new Dog(\"Rex\");",
    "        System.out.println(a.name().equals(b.name()));",
    "        System.out.println(a.equals(b));",
    "    }",
    "}",
    "",
    "class Animal {",
    "    private String name;",
    "    Animal(String name) { this.name = name; }",
    "    String name() { return name; }",
    "}",
    "",
    "class Dog extends Animal {",
    "    Dog(String name) { super(name); }",
    "}"
  ],
  "options": ["true, then true", "true, then false", "false, then false"],
  "answer": 1,
  "output": ["true", "false"],
  "why": "String overrides equals to compare text, so the names match. Dog inherits Object's equals, which only asks whether both references reach the same object, and these are two objects."
}
```

## In the interview

### "Why doesn't Java support multiple inheritance of classes?"

Because of the diamond problem. If `Dog` could extend both `Pet` and `WorkingAnimal`, and each overrides `eat()`, nothing decides which `eat()` a Dog runs. If both also extend `Animal`, Animal's fields reach Dog along two paths: does a Dog hold one copy or two? Java avoids both questions by allowing exactly one superclass, so every field and method has one path up. You still get multiple inheritance of type through interfaces, which carry no instance state, and a clash between two default methods must be resolved by the class itself.

**Next they ask:** "Then how do you reuse code from two classes?" Extend at most one of them. For the other, keep an instance in a field and pass calls on to it, which is called composition.

### "What methods does the Object class have?"

`toString`, `equals` and `hashCode`, which classes often override; `getClass`, which is final and returns the object's run-time class; `clone`, a protected field-by-field copy for classes that implement `Cloneable`; `finalize`, deprecated for removal since Java 18; and `wait`, `notify` and `notifyAll`, final methods for coordinating threads. The defaults are about identity: `equals` means `==`, and `toString` prints the class name, `@` and the hash code in hex. Override `equals` and `hashCode` together, or hash-based collections break.

**Next they ask:** "Are private fields inherited?" The storage is, the access isn't. Every Dog holds Animal's private fields because Animal's methods need them, but Dog's code can't name them, which is why the language specification says private members are not inherited.

> [!INTERVIEW]
> Draw the object when you answer inheritance questions: one Dog box with Animal's fields inside it. It settles "how many objects?" and "are private fields inherited?" in a single picture.

## Key takeaways

- `class Dog extends Animal` makes Dog a subclass: it inherits Animal's accessible fields and methods, and declares only what it adds or replaces.
- `new Dog(...)` builds one object holding the fields of every class above it, and an `Animal` variable can point at it because every Dog is an Animal.
- Private fields are inherited as storage, not as access: they live in every Dog, but only Animal's code can use them.
- Constructors are never inherited. A subclass writes its own and calls its parent's with `super(...)`.
- A class that names no parent extends `Object`, so every object has `toString`, `equals`, `hashCode` and the rest.
- A class has exactly one superclass, which keeps the diamond problem out of Java; interfaces give multiple inheritance of type.

## Test your knowledge

```lesson-check
{
  "id": "oop-13-how-many-objects",
  "label": "Quick check",
  "question": "Dog extends Animal. How many objects does new Dog(\"Rex\") create?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Two: an Animal, and a Dog that points at it", "feedback": "No. There is no hidden Animal object. Animal's fields live inside the one Dog." },
    { "id": "b", "text": "Three: an Object, an Animal and a Dog", "feedback": "No. Object, Animal and Dog describe parts of one object, not separate objects." },
    { "id": "c", "text": "One Dog, which holds Animal's fields too", "feedback": "Correct. new makes one object with room for the fields of every class above it." }
  ]
}
```

```lesson-check
{
  "id": "oop-13-private-storage",
  "label": "Quick check",
  "question": "Animal declares private String name, and Dog extends Animal. Which is true of a Dog object?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "It holds a name field, but Dog's code can't refer to it.", "feedback": "Correct. The storage is inherited, the access is not. Animal's methods use the field on Dog's behalf." },
    { "id": "b", "text": "It has no name field, because private fields aren't inherited.", "feedback": "No. The field is there: Animal's eat() reads it on every Dog. Only the access is missing." },
    { "id": "c", "text": "Dog's code can read name but not assign it.", "feedback": "No. private blocks both. Dog has to go through a method Animal offers, such as name()." }
  ]
}
```

```lesson-check
{
  "id": "oop-13-implicit-object",
  "label": "Quick check",
  "question": "Dog extends Animal, and Animal names no parent. Which is true?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Dog extends both Animal and Object, so it has two parents.", "feedback": "No. A class has exactly one superclass. Dog's is Animal, and Object is Animal's." },
    { "id": "b", "text": "Dog's superclass is Animal, Animal's is Object, so a Dog is also an Object.", "feedback": "Correct. The compiler gives Animal the parent Object, and is-a carries up the chain." },
    { "id": "c", "text": "Animal has no superclass, so a Dog is not an Object.", "feedback": "No. A class that names no parent extends Object. Only Object itself has no parent." }
  ]
}
```
