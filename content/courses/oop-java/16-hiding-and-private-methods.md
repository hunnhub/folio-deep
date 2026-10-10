---
title: "What doesn't override: hiding and private methods"
description: "Only instance methods are chosen from the object at run time. Fields and static methods come from the declared type, and a private method can't be overridden at all."
section: "Inheritance"
order: 16
---

Here are three lines that look alike. The object is a Dog, and `Dog` declares its own version of all three members:

```java
Animal a = new Dog();
System.out.println(a.speak());      // Dog's version
System.out.println(a.describe());   // Animal's version
System.out.println(a.name);         // Animal's version
```

Only the first line uses the Dog. [Lesson 15](/learn/oop-java/15-overriding) showed how a subclass replaces a method by overriding it. Some members look as if they could be overridden but can't: fields, static methods and private methods. Redeclare one of those in a subclass and Java quietly keeps both versions, then picks one by rules that ignore the object. Interviewers love these, because the code compiles and the output looks wrong.

> [!IDEA]
> Only instance methods are chosen from the object at run time. Fields and static methods are picked from the declared type when the code compiles, and a private method can't be overridden at all.

## Overriding needs an object and a method the subclass can see

In `Animal a = new Dog();`, the declared type is `Animal`, the type written in front of the variable. The object's class is `Dog`, the class named after `new`. When you call an instance method, the compiler first checks that the declared type has it. Then, when the line runs, the JVM starts at the object's class and walks up the hierarchy until it finds the method. Picking the code from the object at run time is called dynamic dispatch, and it is what makes overriding work.

Dynamic dispatch needs two things: an object to start the search from, and a parent method the subclass can see and replace. Static and private methods each lack one of them, and fields aren't methods at all:

- A static method is called on the class, not on an object ([lesson 08](/learn/oop-java/08-static)), so there is no object to start from.
- A private method is invisible outside its own class, so a subclass can't see it to replace it.
- A field is never searched for at run time. Java only dispatches method calls.

When a subclass declares a static method with the same signature as one in its parent, or a field with the same name, the new one hides the old one. This is called hiding. Both versions exist, and which one you get depends on the type you look through, not on the object.

## One reference, three answers

Here is the puzzle from the top as a whole program. Every member returns whose it is, so the output can't be misread. The last two lines reach Dog's versions on purpose. `(Dog) a` is a cast: it asks the compiler to treat `a` as a Dog reference, and `Dog.describe()` names the class directly.

```java title="Answers.java"
public class Answers {
    public static void main(String[] args) {
        Animal a = new Dog();
        System.out.println(a.speak());
        System.out.println(a.describe());
        System.out.println(a.name);
        System.out.println(((Dog) a).name);
        System.out.println(Dog.describe());
    }
}

class Animal {
    String name = "Animal's name";
    static String describe() { return "Animal's describe()"; }
    String speak() { return "Animal's speak()"; }
}

class Dog extends Animal {
    String name = "Dog's name";
    static String describe() { return "Dog's describe()"; }
    @Override String speak() { return "Dog's speak()"; }
}
```

```text title="Output"
Dog's speak()
Animal's describe()
Animal's name
Dog's name
Dog's describe()
```

One object, and yet `a.name` and `((Dog) a).name` printed different names. The cast changed nothing about the object, only the type the compiler looked through. Step through the five calls and watch which ones get a run-time step at all.

```dispatch-trace
{
  "title": "Animal a = new Dog(): only speak() asks the object",
  "code": [
    "Animal a = new Dog();",
    "a.speak();          // Dog's speak()",
    "a.describe();       // Animal's describe()",
    "a.name;             // Animal's name",
    "((Dog) a).name;     // Dog's name",
    "Dog.describe();     // Dog's describe()"
  ],
  "classes": [
    { "name": "Animal", "members": ["field name", "static describe()", "speak()"] },
    { "name": "Dog", "extends": "Animal", "members": ["field name", "static describe()", "speak()"] }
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
      "caption": "The declared type, Animal, has speak(). It is an instance method, so the final choice waits for run time."
    },
    {
      "stage": "run",
      "at": "Dog",
      "find": "speak()",
      "result": "runs",
      "caption": "The run-time search starts at the object's class. Dog overrides speak(), so Dog's version runs."
    },
    {
      "call": "a.describe()",
      "stage": "compile",
      "at": "Animal",
      "find": "describe()",
      "result": "bound",
      "caption": "describe() is static, so the compiler fixes Animal's version now. No run-time search ever happens."
    },
    {
      "call": "a.name",
      "stage": "compile",
      "at": "Animal",
      "find": "name",
      "result": "bound",
      "caption": "Fields are never searched at run time. a.name means Animal's field, though the Dog holds its own too."
    },
    {
      "call": "((Dog) a).name",
      "declared": "Dog",
      "stage": "compile",
      "at": "Dog",
      "find": "name",
      "result": "bound",
      "caption": "The cast makes the declared type Dog, so the compiler picks Dog's field. Same object, other answer."
    },
    {
      "call": "Dog.describe()",
      "stage": "compile",
      "at": "Dog",
      "find": "describe()",
      "result": "bound",
      "caption": "Naming the class picks the static method directly. This is the honest way to call either version."
    }
  ]
}
```

Only `a.speak()` reached the run-time lane. The other four were settled by the compiler from the type it could see, which is called static binding.

## A static method is hidden, not overridden

A static method belongs to the class. When you write `a.describe()`, the compiler looks up `a`'s declared type and compiles the call exactly as if you had written `Animal.describe()`. The object is never consulted, and you can prove it: point `a` at `null` and call it anyway.

```java title="Hidden.java"
public class Hidden {
    public static void main(String[] args) {
        Animal a = new Dog();
        Dog d = (Dog) a;
        System.out.println(a.describe() + " / " + d.describe());
        a = null;
        System.out.println(a.describe());
    }
}

class Animal {
    static String describe() { return "Animal's describe()"; }
}

class Dog extends Animal {
    static String describe() { return "Dog's describe()"; }
}
```

```text title="Output"
Animal's describe() / Dog's describe()
Animal's describe()
```

`a` and `d` point at the same object, yet they gave different answers, because each call was compiled against its variable's type. The last line calls a method through `null` without a NullPointerException, since no object was ever needed.

Java allows a static call through a variable, but it misleads whoever reads it, because it looks as if the object chooses. Call static methods through the class name instead:

```java title="Bad: Looks as if the object chooses, but it never does"
Animal a = new Dog();
a.describe();
```

```java title="Good: The class name says exactly which version runs"
Animal.describe();
Dog.describe();
```

> [!TIP]
> IDEs flag a static call through a variable, and `javac -Xlint:static` warns: "static method should be qualified by type name". Treat that warning as a bug report.

## A redeclared field splits into two fields

Fields are hidden the same way, and here hiding causes real bugs. Suppose whoever wrote `Dog` didn't notice that `Animal` already has a `name`, and declared another one:

```java title="Intro.java"
public class Intro {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        System.out.println(rex.intro());
    }
}

class Animal {
    String name;
    String intro() { return "I am " + name; }
}

class Dog extends Animal {
    String name;
    Dog(String name) { this.name = name; }
}
```

```text title="Output"
I am null
```

The program passed `"Rex"`, and `intro()` says `null`. Step through it to see where Rex went. Watch the Dog object: it has two `name` slots.

```heap-view
{
  "title": "One Dog, two name fields",
  "code": [
    "Dog rex = new Dog(\"Rex\");",
    "Animal a = rex;",
    "System.out.println(rex.intro());",
    "System.out.println(rex.name);",
    "System.out.println(a.name);"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "The object gets a slot for every field in its hierarchy, so Animal's name and Dog's name are separate. The constructor filled only Dog's.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "Animal.name": null, "Dog.name": "\"Rex\"" } }]
    },
    {
      "line": 2,
      "caption": "a is an Animal reference to the same object. Nothing is copied.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "a": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "Animal.name": null, "Dog.name": "\"Rex\"" } }]
    },
    {
      "line": 3,
      "caption": "intro() is Animal's code, and Animal only knows its own name, so it reads the empty slot.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "a": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "Animal.name": null, "Dog.name": "\"Rex\"" } }],
      "out": ["I am null"]
    },
    {
      "line": 4,
      "caption": "Through a Dog reference, name means Dog's slot.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "a": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "Animal.name": null, "Dog.name": "\"Rex\"" } }],
      "out": ["Rex"]
    },
    {
      "line": 5,
      "caption": "Through an Animal reference, the same object gives Animal's slot. The declared type picked the field.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "a": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "Animal.name": null, "Dog.name": "\"Rex\"" } }],
      "out": ["null"]
    }
  ]
}
```

So the Dog carries two names, and which one you get depends on whose code is reading and through which type. The fix is to keep one field and let the class that declares it set it, by passing the name up with `super(name)` ([lesson 14](/learn/oop-java/14-constructors-in-a-hierarchy)):

```java title="Fixed.java"
public class Fixed {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        System.out.println(rex.intro());
    }
}

class Animal {
    private final String name;
    Animal(String name) { this.name = name; }
    String intro() { return "I am " + name; }
}

class Dog extends Animal {
    Dog(String name) { super(name); }
}
```

```text title="Output"
I am Rex
```

Now there is one `name` slot, Animal's constructor fills it, and every piece of code reads the same one. Making it `private` also means no other class can read the field directly. They call methods instead, and methods are what override.

> [!WARNING]
> Polymorphism applies to methods, not fields. If a subclass needs different data, give the parent a method such as `name()` and override that. A redeclared field never overrides anything.

## A private method can't be overridden, because nobody else can see it

Private methods trip people up in a different way. Here `Animal.greet()` calls two methods, one private and one not, and `Dog` redeclares both:

```java title="Greeting.java"
public class Greeting {
    public static void main(String[] args) {
        Dog rex = new Dog();
        System.out.println(rex.greet());
        System.out.println(rex.secret());
    }
}

class Animal {
    private String secret() { return "Animal's secret()"; }
    String speak() { return "Animal's speak()"; }
    String greet() { return secret() + " and " + speak(); }
}

class Dog extends Animal {
    String secret() { return "Dog's secret()"; }
    @Override String speak() { return "Dog's speak()"; }
}
```

```text title="Output"
Animal's secret() and Dog's speak()
Dog's secret()
```

`greet()` ran on a Dog. Its call to `speak()` found Dog's override, as usual, but its call to `secret()` stayed in Animal. A private method is visible only inside the class that declares it, so Dog can't see Animal's `secret()`, doesn't inherit it, and has nothing to replace. Dog's `secret()` is a brand-new method that happens to share the name. It works when you call it on a Dog, as the second line shows, but inside Animal, `secret()` can only mean Animal's own, so the compiler binds that call directly.

## `@Override` tells you whether you really overrode

You don't have to work all this out by hand. Put `@Override` on every method you mean as an override, and the compiler checks the claim. Here it is on all three of Dog's methods:

```java title="Check.java"
public class Check {
    public static void main(String[] args) {
        System.out.println(new Dog().speak());
    }
}

class Animal {
    private String secret() { return "Animal's secret()"; }
    static String describe() { return "Animal's describe()"; }
    String speak() { return "Animal's speak()"; }
}

class Dog extends Animal {
    @Override String secret() { return "Dog's secret()"; }
    @Override static String describe() { return "Dog's describe()"; }
    @Override String speak() { return "Dog's speak()"; }
}
```

```text title="Output"
Check.java:14: error: method does not override or implement a method from a supertype
    @Override String secret() { return "Dog's secret()"; }
    ^
Check.java:15: error: static methods cannot be annotated with @Override
    @Override static String describe() { return "Dog's describe()"; }
    ^
2 errors
error: compilation failed
```

Two errors, one for each method that only looked like an override. For the private one the compiler found nothing to override. For the static one it is even blunter: a static method can never carry `@Override`. The annotation on `speak()` is accepted, because that is the one real override. Here is the whole lesson as one table:

| The parent has | Redeclaring it in the subclass | Which version a call uses |
| --- | --- | --- |
| an instance method | overrides it | the object's class, at run time |
| a static method | hides it | the declared type, at compile time |
| a field | hides it | the declared type, at compile time |
| a private method | adds an unrelated method | the one the caller can see: inside Animal, Animal's |

## Common mistakes

```predict-output
{
  "title": "A field and a getter with the same name",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Animal a = new Dog();",
    "        System.out.println(a.name + \" \" + a.getName());",
    "    }",
    "}",
    "",
    "class Animal {",
    "    String name = \"animal\";",
    "    String getName() { return name; }",
    "}",
    "",
    "class Dog extends Animal {",
    "    String name = \"dog\";",
    "    @Override String getName() { return name; }",
    "}"
  ],
  "options": ["animal animal", "animal dog", "dog dog"],
  "answer": 1,
  "output": ["animal dog"],
  "why": "a.name is a field, so the declared type Animal picks it. getName() is an instance method, so Dog's override runs, and inside Dog, name means Dog's field."
}
```

```predict-output
{
  "title": "A static call inside the parent's method",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new Dog().label());",
    "    }",
    "}",
    "",
    "class Animal {",
    "    static String kind() { return \"animal\"; }",
    "    String label() { return \"kind: \" + kind(); }",
    "}",
    "",
    "class Dog extends Animal {",
    "    static String kind() { return \"dog\"; }",
    "}"
  ],
  "options": ["kind: animal", "kind: dog", "Compile error"],
  "answer": 0,
  "output": ["kind: animal"],
  "why": "Inside Animal, kind() compiles to Animal.kind(). The call is fixed before the program runs, so the Dog object can't swap in its own static kind()."
}
```

```predict-output
{
  "title": "A static method with an instance method's signature",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        new Dog().speak();",
    "    }",
    "}",
    "",
    "class Animal {",
    "    void speak() { System.out.println(\"...\"); }",
    "}",
    "",
    "class Dog extends Animal {",
    "    static void speak() { System.out.println(\"Woof\"); }",
    "}"
  ],
  "options": ["...", "Woof", "Compile error"],
  "answer": 2,
  "error": "overriding method is static",
  "why": "A static method can't hide an instance method, and an instance method can't override a static one. Java refuses to compile rather than guess which rule you meant."
}
```

```predict-output
{
  "title": "A private method, redeclared with another return type",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Dog d = new Dog();",
    "        System.out.println(d.greet() + \" \" + d.sound());",
    "    }",
    "}",
    "",
    "class Animal {",
    "    private String sound() { return \"...\"; }",
    "    String greet() { return \"Hi \" + sound(); }",
    "}",
    "",
    "class Dog extends Animal {",
    "    int sound() { return 42; }",
    "}"
  ],
  "options": ["Compile error: sound() must return String", "Hi ... 42", "Hi 42 42"],
  "answer": 1,
  "output": ["Hi ... 42"],
  "why": "An override must keep a compatible return type, but this is no override. Animal's sound() is private, so Dog's is a separate method and may return anything."
}
```

## In the interview

### "Can static methods be overridden?"

No. Overriding means the JVM picks the method from the object's class at run time, and a static method is called without an object. If a subclass declares a static method with the same signature, it hides the parent's: the compiler picks a version from the declared type of the reference, or from the class name you wrote. So with `Animal a = new Dog()`, `a.describe()` runs Animal's version, and it still runs when `a` is null. Putting `@Override` on the subclass's static method does not compile.

**Next they ask:** "Can a subclass redeclare a parent's instance method as static?" No. Java rejects both directions, a static method over an instance method and an instance method over a static one, as compile errors.

### "What is method hiding?"

Hiding is what happens when a subclass redeclares a parent's static method, with the same signature, or a field, with the same name. Both versions exist, and the compiler picks one from the declared type, at compile time. Overriding is the opposite: the object picks, at run time. With `Animal a = new Dog()`, `a.name` reads Animal's field even though the Dog object holds both. To reach the other version you change the type you look through: a cast, the class name, or `super.name` inside Dog.

**Next they ask:** "Can you override a private method?" No. A private method is invisible outside its class, so a subclass method with the same signature is a new, unrelated method, and the parent's own calls still run the parent's version. `@Override` on it does not compile.

**And then:** "Are fields polymorphic?" No. Only instance methods are dispatched at run time. Code that needs different data per subclass should call an overridden method, not read a redeclared field.

> [!INTERVIEW]
> Say "hidden, not overridden", then give the reason: a static call has no object to dispatch on. The reason is what shows you understand it rather than remember it.

## Key takeaways

- Overriding needs an object to dispatch on and a parent method the subclass can see. Static methods have no object, and private methods can't be seen.
- A static method or field redeclared in a subclass hides the parent's: both exist, and the declared type picks one at compile time.
- A static call through a variable ignores the object, even when it is null, so call static methods through the class name.
- Redeclaring a field gives every object two of them, so the parent's code and the subclass's code read different values. Keep one private field and override methods instead.
- A private method can't be overridden. A subclass method with the same signature is unrelated, and `@Override` on it does not compile.

## Test your knowledge

```lesson-check
{
  "id": "oop-16-static-null",
  "label": "Quick check",
  "question": "describe() is a static method of Animal. Animal a = null; a.describe(); What happens?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "A NullPointerException is thrown.", "feedback": "No. The compiler turned the call into Animal.describe(), so no object is needed and nothing is followed." },
    { "id": "b", "text": "Animal's describe() runs normally.", "feedback": "Correct. A static call is bound to the declared type at compile time and never looks at the reference's value." },
    { "id": "c", "text": "It does not compile.", "feedback": "No. Java allows a static call through a variable. It is misleading, and lint warns about it, but it compiles." }
  ]
}
```

```lesson-check
{
  "id": "oop-16-field-pick",
  "label": "Quick check",
  "question": "Animal and Dog both declare a field name. Animal a = new Dog(); Which name does a.name read?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Dog's, because the object is a Dog.", "feedback": "No. That is how overridden methods work. Fields are never chosen from the object." },
    { "id": "b", "text": "Whichever field was assigned last.", "feedback": "No. They are two separate slots in the object, and assigning one never touches the other." },
    { "id": "c", "text": "Animal's, because the declared type picks fields.", "feedback": "Correct. Fields are bound at compile time from the reference's declared type, here Animal." }
  ]
}
```

```lesson-check
{
  "id": "oop-16-private-redeclared",
  "label": "Quick check",
  "question": "Animal has private String sound(), and Dog declares String sound(). What is Dog's method?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "A new method, unrelated to Animal's.", "feedback": "Correct. Dog can't see a private method, so there is nothing to override. Animal's own calls still run Animal's version." },
    { "id": "b", "text": "An override that Animal's code will call.", "feedback": "No. Inside Animal, sound() is bound to Animal's private method, whatever the object is." },
    { "id": "c", "text": "A compile error, because the signature clashes.", "feedback": "No. It compiles fine. Only adding @Override to it would fail, because it overrides nothing." }
  ]
}
```
