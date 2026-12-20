---
title: "Access modifiers: two walls, four levels"
description: "private, package-private, protected and public, explained as two walls: the class and the package. Why protected reaches a whole package, and why a subclass elsewhere is sometimes refused."
section: "Encapsulation"
order: 10
---

Most people learn `protected` as "only subclasses can use this". Then they meet code like this, and it compiles:

```java
class Animal {
    protected int energy = 5;
}

class Vet {                  // not a subclass of Animal
    void drain(Animal a) {
        a.energy = -100;     // compiles
    }
}
```

The opposite surprise exists too. A `Dog` that really does extend `Animal`, written in another package, gets a compile error when it touches the `energy` of an `Animal` it was handed. Both surprises come from the same two rules, and once you see them, Java's four access levels fit in one small table.

This matters because access levels are how a class keeps its rules. In [lesson 01](/learn/oop-java/01-why-objects), a `private` balance meant no other class could set it to -500. Pick the wrong level and that protection quietly disappears, which is why "default vs protected" is one of the most asked Java interview questions.

> [!IDEA]
> Four levels decide who can use a member: `private` allows only its own class, no keyword adds its package, `protected` adds subclasses in other packages, and `public` allows everyone.

## Access depends on where the code is written

An access modifier is a keyword in front of a field, method, constructor or class that says which other code may use it by name. The compiler checks every use, so a forbidden one never runs: the program doesn't compile.

The check asks one question: where is the code that is trying? Not which object it is working on, but which class the code is written in, and which package that class belongs to.

A package is a named group of classes. The first line of a file, such as `package zoo;`, puts its classes in the package `zoo`, and the file normally sits in a folder called `zoo`. Code in another package writes `import zoo.Animal;` and can then say `Animal`. A file with no `package` line belongs to the unnamed package, which is where every program in this guide has lived so far.

So a member has two walls around it, its class and its package, and the four levels say which walls it can be seen through:

- **`private`**: only code inside the same class.
- **package-private**, written as no keyword at all: also every class in the same package. People often call it default access, which has nothing to do with the `default` keyword on interface methods.
- **`protected`**: everything package-private allows, plus subclasses in other packages.
- **`public`**: any code, anywhere.

Here is the whole rule as one table. Each column is a place the code might be written:

| Level | Same class | Same package | Subclass in another package | Anywhere else |
| --- | --- | --- | --- | --- |
| `private` | yes | no | no | no |
| package-private (no keyword) | yes | yes | no | no |
| `protected` | yes | yes | yes, through its own type | no |
| `public` | yes | yes | yes | yes |

Read it from the top and each level opens one more column than the level above. That is why `protected` is wider than package-private, not narrower: it keeps the whole package and adds subclasses on top. "Through its own type" is the second surprise from the opening, and it gets its own section below.

> [!NOTE]
> Package names look like folders, but `zoo` and `zoo.tours` are two unrelated packages to the compiler. A class in `zoo.tours` gets no package-private access to `zoo`.

## Probing each level from three places

The table is easy to state and easy to misremember, so here it is as code. `Animal`, in the package `zoo`, has one field at each level. Three classes try to read them: `Vet` in the same package, `Dog`, a subclass in the package `pets`, and `Main`, which is in neither. Every line the compiler refuses is commented out, with javac's exact message beside it. Click through the tabs:

```java title="Animal.java"
package zoo;

public class Animal {
    private String chip = "chip 17";
    String pen = "pen 3";
    protected int energy = 5;
    public String name = "Rex";

    public String seenByAnimal() {
        return chip + ", " + pen + ", energy " + energy + ", " + name;
    }
}
```

```java title="Vet.java"
package zoo;

public class Vet {
    public static String seenByVet(Animal a) {
        // a.chip    error: chip has private access in Animal
        return a.pen + ", energy " + a.energy + ", " + a.name;
    }
}
```

```java title="Dog.java"
package pets;

import zoo.Animal;

public class Dog extends Animal {
    public String seenByDog() {
        // chip      error: chip has private access in Animal
        // pen       error: pen is not public in Animal; cannot be accessed
        //                  from outside package
        return "energy " + energy + ", " + name;
    }
}
```

```java title="Main.java"
import pets.Dog;
import zoo.Vet;

public class Main {
    public static void main(String[] args) {
        Dog rex = new Dog();
        System.out.println("Animal sees: " + rex.seenByAnimal());
        System.out.println("Vet sees:    " + Vet.seenByVet(rex));
        System.out.println("Dog sees:    " + rex.seenByDog());
        // rex.energy  error: energy has protected access in Animal
        // rex.pen     error: pen is not public in Animal; cannot be accessed
        //                    from outside package
        System.out.println("Main sees:   " + rex.name);
    }
}
```

```text title="Output"
Animal sees: chip 17, pen 3, energy 5, Rex
Vet sees:    pen 3, energy 5, Rex
Dog sees:    energy 5, Rex
Main sees:   Rex
```

All four lines look at the same `Dog` object, yet each one sees less than the line before. Only the place the reading code lives changes from line to line, so the output is the table's columns, read off real code. The fields are public and protected here only to probe the rules; the same four levels apply to methods and constructors.

> [!TIP]
> To run this yourself, put the files in folders `zoo/` and `pets/`, then run `javac -d out zoo/*.java pets/*.java Main.java` and `java -cp out Main`. `-d out` keeps the class files in a folder of their own, laid out by package.

## Who can reach a protected member

In a class diagram, the four levels have symbols: `-` private, `~` package-private, `#` protected and `+` public. Step through this one and watch which classes can reach the protected `energy`, and which can't:

```class-diagram
{
  "title": "Who can reach the protected energy",
  "types": [
    { "name": "Vet", "at": [0, 0] },
    { "name": "Animal", "at": [1, 0], "members": ["- chip : String", "~ pen : String", "# energy : int", "+ name : String"] },
    { "name": "Main", "at": [0, 1], "members": ["+ static main(String[] args) : void"] },
    { "name": "Dog", "at": [1, 1], "members": ["+ playWith(Dog friend) : void", "+ tire(Animal any) : void"] },
    { "name": "Cat", "at": [2, 1] }
  ],
  "relations": [
    { "from": "Vet", "to": "Animal", "type": "dependency", "label": "uses" },
    { "from": "Dog", "to": "Animal", "type": "extends" },
    { "from": "Cat", "to": "Animal", "type": "extends" },
    { "from": "Main", "to": "Dog", "type": "dependency", "label": "uses" }
  ],
  "packages": [
    { "name": "zoo", "types": ["Vet", "Animal"] },
    { "name": "pets", "types": ["Dog", "Cat"] }
  ],
  "steps": [
    {
      "focus": ["Animal"],
      "caption": "energy is protected, marked #. Animal's own code can always use it, as with every level."
    },
    {
      "focus": ["Vet", "Vet->Animal"],
      "caption": "Vet extends nothing, but it sits in Animal's package. Protected includes the whole package, so Vet reaches energy on any Animal."
    },
    {
      "focus": ["Dog", "Dog->Animal"],
      "caption": "Dog is in another package, but it extends Animal. It reaches energy on itself and on other Dogs."
    },
    {
      "focus": ["Dog", "Cat"],
      "caption": "Dog cannot reach a Cat's energy, or energy through any Animal reference, which might be a Cat."
    },
    {
      "focus": ["Main", "Main->Dog"],
      "caption": "Main is outside zoo and extends nothing, so energy is closed to it. Only + name is open."
    }
  ]
}
```

The fourth step is the rule people miss. Outside the package, a subclass may use a protected field or method of an object only through a reference of its own type: `this`, another `Dog`, or a subclass of `Dog`. Sharing the package `pets` with `Cat` doesn't help, because the package that counts is the one that declares `energy`, and that is `zoo`.

Here is the refusal in code. `Dog` gets two methods, one for another `Dog` and one for any `Animal`:

```java title="Animal.java"
package zoo;

public class Animal {
    protected int energy = 5;
}
```

```java title="Cat.java"
package pets;

import zoo.Animal;

public class Cat extends Animal {
}
```

```java title="Dog.java"
package pets;

import zoo.Animal;

public class Dog extends Animal {
    public void playWith(Dog friend) {
        energy -= 1;
        friend.energy -= 1;
    }

    public void tire(Animal any) {
        any.energy -= 1;
    }
}
```

```java title="Main.java"
import pets.Cat;
import pets.Dog;

public class Main {
    public static void main(String[] args) {
        Dog rex = new Dog();
        rex.playWith(new Dog());
        rex.tire(new Cat());
    }
}
```

```text title="Output"
Dog.java:12: error: energy has protected access in Animal
        any.energy -= 1;
           ^
1 error
```

Lines 7 and 8 compile, because `this` and `friend` are both Dogs. Line 12 is refused, even though `any` is declared as the very class that owns `energy`, and `Main` shows why: it passes a `Cat`. Protected access lets `Dog` look after the `Animal` part of its own objects, not reach into objects of a sibling class it knows nothing about. If outside code really needs to change any animal's energy, that is a job for a public method on `Animal`, which can check the change.

## Top-level classes get only two choices

Access modifiers go on classes too. A top-level class, one that isn't inside another class, may be `public` or package-private, and nothing else:

```java title="Shelter.java"
public class Shelter {
    public static void main(String[] args) {
        System.out.println(new Kennel().size());
    }
}

private class Kennel {
    int size() { return 4; }
}
```

```text title="Output"
Shelter.java:7: error: modifier private not allowed here
private class Kennel {
        ^
1 error
error: compilation failed
```

On a member, `private` means "only inside the class around me". A top-level class has no class around it, so `private` would mean "usable by nobody", and the compiler refuses it. `protected` is refused too, because it opens a member to subclasses of the class around it, and here there is no such class. Move `Kennel` inside `Shelter` and it becomes a nested class, which may use all four levels:

```java title="Shelter.java"
public class Shelter {
    public static void main(String[] args) {
        System.out.println(new Kennel().size());
    }

    private static class Kennel {
        int size() { return 4; }
    }
}
```

```text title="Output"
4
```

Now `Kennel` is a private helper that only `Shelter` can use. Nested classes have more to them, and [lesson 32](/learn/oop-java/32-nested-and-inner-classes) covers them.

## Choose the tightest level that works

With four levels to choose from, one habit serves you best: start every member at `private`, and widen it only when code outside really needs it, and only as far as that code needs.

The reason is that anything visible outside a class becomes a promise. Once other classes call a public method, you can't rename it, remove it or change what it accepts without changing them too. A private member is a promise to nobody, so you can change it whenever you like.

`protected` needs extra care. A protected field can be changed by every class in its package and every subclass anywhere, so the class that declares it can no longer guard its value. That is how the `Vet` at the top set `energy` to -100:

```java title="Bad: A protected field, open to the package and every subclass"
class Animal {
    protected int energy = 5;
}
```

When subclasses need to change state, keep the field private and give them a protected method that checks the change:

```java title="Good: The field stays private, subclasses get a method that checks"
class Animal {
    private int energy = 5;

    protected void spend(int amount) {
        if (amount <= 0 || amount > energy) {
            throw new IllegalArgumentException("cannot spend " + amount);
        }
        energy -= amount;
    }
}
```

Now no class can push `energy` below zero, not even a subclass in the same package, because every change passes through `spend`. Turning that habit into classes that can never be put into an invalid state is [lesson 11](/learn/oop-java/11-encapsulation-and-invariants).

| Level | Use it for |
| --- | --- |
| `private` | fields, and helpers only this class calls |
| package-private | classes and methods shared within one package and hidden from the rest |
| `protected` | methods designed for subclasses to call or override |
| `public` | the operations the class offers everyone and promises to keep |

> [!NOTE]
> Since Java 9, modules add one more wall above packages: a module can keep its public classes from other modules by not exporting their package. Most interview code never meets modules, but strictly, `public` means everyone who can see the package.

## Common mistakes

Each card is a single file, so every class in it shares one package. Try each before you reveal the answer.

```predict-output
{
  "title": "Protected, but not a subclass",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Animal rex = new Animal();",
    "        Vet.drain(rex);",
    "        System.out.println(rex.energy);",
    "    }",
    "}",
    "",
    "class Animal {",
    "    protected int energy = 5;",
    "}",
    "",
    "class Vet {",
    "    static void drain(Animal a) {",
    "        a.energy = -100;",
    "    }",
    "}"
  ],
  "options": ["5", "-100", "Compile error: energy has protected access"],
  "answer": 1,
  "output": ["-100"],
  "why": "Vet extends nothing, but it shares Animal's package, and protected includes the whole package. Protected is wider than package-private, never narrower."
}
```

```predict-output
{
  "title": "A subclass and a private field",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new Dog().tag());",
    "    }",
    "}",
    "",
    "class Animal {",
    "    private String chip = \"chip 17\";",
    "}",
    "",
    "class Dog extends Animal {",
    "    String tag() {",
    "        return \"Dog with \" + chip;",
    "    }",
    "}"
  ],
  "options": ["Dog with chip 17", "Dog with null", "Compile error"],
  "answer": 2,
  "error": "error: chip has private access in Animal",
  "why": "Every Dog object holds a chip, inherited as storage. But private means Animal's code only, and Dog is a different class, even in the same package and even as a subclass."
}
```

```predict-output
{
  "title": "A parent reference, inside one package",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Animal other = new Animal();",
    "        new Dog().tire(other);",
    "        System.out.println(other.energy);",
    "    }",
    "}",
    "",
    "class Animal {",
    "    protected int energy = 5;",
    "}",
    "",
    "class Dog extends Animal {",
    "    void tire(Animal any) {",
    "        any.energy -= 1;",
    "    }",
    "}"
  ],
  "options": ["Compile error: energy has protected access", "4", "5"],
  "answer": 1,
  "output": ["4"],
  "why": "The own-type rule only limits subclasses in other packages. This Dog shares Animal's package, and the package wall alone already lets it in."
}
```

## In the interview

### "What is the difference between default and protected access?"

Default access, also called package-private, is what you get with no modifier: the member is visible to every class in its package and nowhere else. Protected is strictly wider. It keeps the whole package and adds subclasses in other packages, so a `Vet` in `Animal`'s package can change a protected `energy` without extending anything. There is one catch: a subclass in another package can use a protected member only through its own type, such as `this` or another `Dog`, never through a plain `Animal` reference.

**Next they ask:** "Why does Java have that own-type rule?" An `Animal` reference might point at a `Cat`. Protected access lets `Dog` manage the inherited state of its own objects, not reach into the objects of a sibling class.

### "Can a top-level class be private?"

No. A top-level class can only be public or package-private. On a member, `private` means "only inside the enclosing class", and a top-level class has no enclosing class, so a private one could be used by nobody. `protected` opens a member to subclasses of its enclosing class, so it is refused too. The compiler says "modifier private not allowed here". Nested classes live inside another class, so they can use all four levels, and a private nested class is the usual way to hide a helper that only one class needs.

**Next they ask:** "How many public classes can one file hold?" At most one. A public top-level class must sit in a file named after it, `Animal` in `Animal.java`, which lets the compiler find any public class from its name alone; package-private classes have no such rule.

> [!INTERVIEW]
> In a design round, give a reason for each modifier as you write it: "balance is private, because only Account may change it." Interviewers listen for the reason, not the keyword.

## Key takeaways

- Java checks access at compile time by asking where the code is written: in which class, and in which package.
- `private` allows only the declaring class, no keyword adds its package, `protected` adds subclasses in other packages, and `public` allows everyone.
- `protected` is wider than package-private: every class in the package can use a protected member, subclass or not.
- In another package, a subclass can use a protected member only through its own type, never through a reference to the parent.
- A top-level class can only be `public` or package-private; nested classes can use all four levels.
- Start every member at `private` and widen it only as far as a real caller needs.

## Test your knowledge

```lesson-check
{
  "id": "oop-10-package-private",
  "label": "Quick check",
  "question": "A method in zoo.Animal has no access modifier. Which class can call it?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "pets.Dog, because it extends Animal", "feedback": "No. No keyword means package-private, which never reaches subclasses in other packages. Only protected does." },
    { "id": "b", "text": "zoo.Vet, which extends nothing", "feedback": "Correct. Package-private opens the member to every class in zoo, whether it is a subclass or not." },
    { "id": "c", "text": "zoo.tours.Guide, because zoo.tours is inside zoo", "feedback": "No. zoo.tours is a separate package to the compiler. Package names nest, access does not." }
  ]
}
```

```lesson-check
{
  "id": "oop-10-own-type",
  "label": "Quick check",
  "question": "pets.Dog extends zoo.Animal, which has a protected field energy. Inside Dog, which line compiles?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "any.energy = 0; where any is an Animal parameter", "feedback": "No. In another package, a subclass may use protected members only through its own type, and an Animal might be a Cat." },
    { "id": "b", "text": "cat.energy = 0; where cat is a pets.Cat", "feedback": "No. Cat is not a Dog, and sharing the package pets doesn't help, because energy is declared in zoo." },
    { "id": "c", "text": "friend.energy = 0; where friend is a Dog", "feedback": "Correct. A Dog reference is Dog's own type, so the protected field is open to it." }
  ]
}
```

```lesson-check
{
  "id": "oop-10-top-level",
  "label": "Quick check",
  "question": "Which access levels can a top-level class have?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "public, or no keyword for package-private", "feedback": "Correct. private and protected only make sense for a class nested inside another one." },
    { "id": "b", "text": "Any of the four", "feedback": "No. The compiler refuses private and protected on a top-level class, because there is no enclosing class for them to refer to." },
    { "id": "c", "text": "Only public", "feedback": "No. A class with no keyword is package-private, a common choice for helpers inside one package." }
  ]
}
```
