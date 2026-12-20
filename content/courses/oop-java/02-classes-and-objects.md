---
title: "Classes and objects"
description: "A class is code and an object is memory. Watch new build two Dogs on the heap, see what they share and what each one owns, and learn why a field starts at 0 or null while an unset local won't compile."
section: "Objects and Memory"
order: 2
---

Here is a small program with one class and two dogs:

```java
Dog rex = new Dog("Rex", 3);
Dog bo = new Dog("Bo", 5);
rex.birthday();
System.out.println(rex.age + " " + bo.age);   // prints 4 5
```

The `Dog` class declares `age` once and writes the `birthday` method once. Yet calling `birthday` on `rex` changed Rex's age and left Bo's alone, so two ages must exist somewhere. Where do they live, and what made them?

The answer is the difference between a class and an object, one of the first things a Java interview checks. It also explains a rule that puzzles people: a field you never set reads as 0 or `null`, but a local variable you never set won't even compile.

> [!IDEA]
> A class is code and an object is memory: each `new` builds a fresh object on the heap, with its own copy of every field, and hands back a way to reach it.

## A class is code that describes a kind of object

A class is a piece of code that describes a kind of thing. The things declared inside it are called its members, and there are three main kinds: fields, the data every object of that kind carries; constructors, the code that runs when an object is built; and methods, the things an object can do.

Here is `Dog` with two fields, one constructor and one method, and a `Kennel` class whose `main` is the program from the top. Switch tabs to see both files.

```java title="Dog.java"
public class Dog {
    String name;
    int age;

    Dog(String name, int age) {
        this.name = name;
        this.age = age;
    }

    void birthday() {
        age = age + 1;
    }
}
```

```java title="Kennel.java"
public class Kennel {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex", 3);
        Dog bo = new Dog("Bo", 5);
        rex.birthday();
        System.out.println(rex.age + " " + bo.age);
        System.out.println(rex.name + " and " + bo.name);
    }
}
```

```text title="Output"
4 5
Rex and Bo
```

Each part of `Dog` has a job:

- `name` and `age` are fields. They are declared inside the class but outside any method, and they are also called instance variables, because every instance (every object) gets its own.
- `Dog(String name, int age)` is the constructor. It has the class's name and no return type, and `new` runs it to set up each new Dog. Inside it, `this.name` means "the `name` field of the Dog being built", while plain `name` is the parameter, so `this.name = name;` copies the argument into the field. [Lesson 05](/learn/oop-java/05-methods-and-this) explains `this` in full.
- `birthday()` is a method. It writes plain `age`, and inside a method a plain field name means that field of the object the method was called on.

Now notice what the class does not contain: a dog. Writing `class Dog` creates no Dog at all. The compiler turns `Dog.java` into `Dog.class`, and the JVM (the Java Virtual Machine, which runs compiled Java) loads that code into memory once, the first time the program needs it. An object is what `new` gives you: an actual block of memory with a name and an age in it. An object is also called an instance of its class, and making one is called instantiating the class.

People often say a class is a blueprint and an object is a house built from it. That picture fits: one blueprint can produce any number of houses, each house has its own rooms, and repainting one house leaves the rest alone. In the code, one `Dog` class produced Rex and Bo, each with its own `age`, and `rex.birthday()` changed only Rex.

## `new` builds a fresh object on the heap

To see what `new Dog("Rex", 3)` does, you need two areas of the JVM's memory:

- The **stack** holds method calls. Each call gets a frame, a small block holding that call's parameters and local variables, which are the variables declared inside a method. When the method returns, its frame is thrown away.
- The **heap** holds objects. Every object `new` builds lives here, for as long as something can still reach it ([lesson 09](/learn/oop-java/09-object-lifetime-and-gc)).

With those two in mind, `new Dog("Rex", 3)` does four things, in this order:

1. It sets aside memory on the heap for one Dog, with room for a `name` and an `age`.
2. It sets every field to its default value: `null` for `name`, 0 for `age`.
3. It runs the constructor, which replaces those defaults with `"Rex"` and 3.
4. It hands back a reference to the new object, an arrow saying where it is, and `Dog rex = ...` stores that arrow in `rex`. [Lesson 03](/learn/oop-java/03-references) is all about that arrow.

The heap view below draws exactly this. On the left is the code, with the line that just ran marked; next to it are the stack frames and the objects on the heap, and gold marks what each step changed. This program builds the same dog twice, with `new Dog("Rex", 3)` both times. While the constructor runs, its frame also holds `this`, an arrow to the Dog it is filling in. Step through it and count the Dogs.

```heap-view
{
  "title": "new Dog(\"Rex\", 3), twice",
  "code": [
    "Dog rex = new Dog(\"Rex\", 3);",
    "Dog twin = new Dog(\"Rex\", 3);",
    "twin.birthday();",
    "System.out.println(rex.age + \" \" + twin.age);"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "new sets aside one Dog on the heap, every field at its default, then calls the constructor with \"Rex\" and 3.",
      "stack": [
        { "frame": "main" },
        { "frame": "Dog(String name, int age)", "vars": { "this": "@rex", "name": "\"Rex\"", "age": 3 } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": null, "age": 0 } }]
    },
    {
      "line": 1,
      "caption": "this.name = name copies the parameter from the constructor's frame into the new Dog's field.",
      "stack": [
        { "frame": "main" },
        { "frame": "Dog(String name, int age)", "vars": { "this": "@rex", "name": "\"Rex\"", "age": 3 } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 0 } }]
    },
    {
      "line": 1,
      "caption": "this.age = age does the same for age. The parameters and the fields share names but live in different places.",
      "stack": [
        { "frame": "main" },
        { "frame": "Dog(String name, int age)", "vars": { "this": "@rex", "name": "\"Rex\"", "age": 3 } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 3 } }]
    },
    {
      "line": 1,
      "caption": "The constructor returns and its frame is gone. new hands back an arrow to the Dog, and rex stores it.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 3 } }]
    },
    {
      "line": 2,
      "caption": "The same steps run again. Same class, same arguments, yet a second object with its own name and age.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "twin": "@twin" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 3 } },
        { "id": "twin", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 3 } }
      ]
    },
    {
      "line": 3,
      "caption": "twin.birthday() follows twin's arrow and runs birthday on that Dog. Only its age goes up.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "twin": "@twin" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 3 } },
        { "id": "twin", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 4 } }
      ]
    },
    {
      "line": 4,
      "caption": "Two objects with equal values are still two objects, so changing one never changes the other.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "twin": "@twin" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 3 } },
        { "id": "twin", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 4 } }
      ],
      "out": ["3 4"]
    }
  ]
}
```

Two calls to `new` made two Dogs, even with identical arguments, because `new` never reuses an object. Look again at step 1, too: the fields already existed, holding `null` and 0, before the constructor ran a single line. A constructor doesn't create fields. It fills in fields that `new` already made ([lesson 07](/learn/oop-java/07-constructors) shows everything that runs in between).

## The class holds the code, each object holds its own fields

Back to the question from the top: where do the two ages live? Each Dog on the heap has its own `age`, because every `new` sets aside room for every field. The code of `birthday`, though, exists once, with the `Dog` class, and every Dog shares it.

When you call `twin.birthday()`, Java runs that one shared method and tells it which object to work on: the one `twin` points at. So `age = age + 1` reads and writes twin's age. `rex.birthday()` runs the very same code on Rex's memory instead.

| What | Where it lives | How many copies |
| --- | --- | --- |
| the class's code: its constructors and methods | with the class, loaded once | one, shared by every Dog |
| a field such as `age` | inside each object, on the heap | one per object |
| a local variable or parameter | in a call's frame, on the stack | one per call, gone when it returns |

So the class is code, loaded once, and an object is one set of field values in memory, which `new` makes as many times as you ask.

> [!NOTE]
> A field marked `static` is the exception: it lives once, with the class, and every object shares it. That is [lesson 08](/learn/oop-java/08-static).

## Fields get default values, local variables don't

Step 1 of the heap view showed fields holding values before anything set them. That is guaranteed: when `new` sets aside memory for an object, Java fills every field with a default before the constructor runs. This `Account` never sets its fields at all:

```java title="Defaults.java"
public class Defaults {
    public static void main(String[] args) {
        Account account = new Account();
        System.out.println(account.balance);
        System.out.println(account.frozen);
        System.out.println(account.owner);
    }
}

class Account {
    long balance;
    boolean frozen;
    String owner;
}
```

```text title="Output"
0
false
null
```

Nothing ever assigned those three fields. `Account` doesn't even declare a constructor, so Java supplies an empty one that takes no arguments, and the fields still print 0, `false` and `null`. Every field type has a default:

| Field type | Default |
| --- | --- |
| `byte`, `short`, `int`, `long` | `0` |
| `float`, `double` | `0.0` |
| `boolean` | `false` |
| `char` | `'\u0000'`, the character with code 0 |
| any class or array type, such as `String` or `Dog` | `null` |

> [!WARNING]
> A default is safe, not correct. A constructor that forgets a field leaves it `null`, and the bug shows up much later as a NullPointerException, far from its cause. Set every field in the constructor.

Local variables get no default. A local lives in a method's frame, and Java insists you assign it before you read it. Reading one that might not be assigned yet isn't a surprise at run time: the program doesn't compile.

```java title="Treats.java"
public class Treats {
    public static void main(String[] args) {
        int treats;
        System.out.println("Treats: " + treats);
    }
}
```

```text title="Output"
Treats.java:4: error: variable treats might not have been initialized
        System.out.println("Treats: " + treats);
                                        ^
1 error
error: compilation failed
```

The compiler names the variable and marks the exact read with `^`. Why the two rules? A field can be set by any method, on any object, at any time, so the compiler can't prove it was set before some other method reads it. Java makes that safe by filling every new object's memory with defaults, so a field never holds leftover garbage. A local is used only inside one method, so the compiler can follow every path through that method and check that each read comes after an assignment. That check is called definite assignment, and since a forgotten assignment in a method is almost always a bug, Java rejects the code rather than quietly handing you 0.

The fix is to give the local a value before you read it, ideally right where you declare it, so it never exists without one:

```java title="Good: The local gets its value where it is declared"
int treats = 0;
System.out.println("Treats: " + treats);
```

## Common mistakes

Each of these looks like it should print something. Decide what happens before you reveal the answer.

```predict-output
{
  "title": "Assigned on one path only",
  "code": [
    "int age;",
    "if (args.length > 0) {",
    "    age = 5;",
    "}",
    "System.out.println(age);"
  ],
  "options": ["5", "0", "Compile error"],
  "answer": 2,
  "error": "error: variable age might not have been initialized",
  "why": "The compiler checks every path. When args is empty, nothing assigns age, so the read could see no value. One unsafe path is enough to reject the code."
}
```

```predict-output
{
  "title": "A local array",
  "code": [
    "int[] scores = new int[3];",
    "scores[0] = 7;",
    "System.out.println(scores[0] + scores[2]);"
  ],
  "options": ["7", "Compile error: scores[2] was never assigned", "NullPointerException"],
  "answer": 0,
  "output": ["7"],
  "why": "scores is a local, and it is assigned: it holds an arrow to an array. The array itself is an object on the heap, so its slots start at 0, like fields."
}
```

```predict-output
{
  "title": "Asking the class for an age",
  "code": [
    "Dog rex = new Dog(\"Rex\", 3);",
    "System.out.println(Dog.age);"
  ],
  "options": ["3", "0", "Compile error"],
  "answer": 2,
  "error": "error: non-static variable age cannot be referenced from a static context",
  "why": "Each Dog object has an age, but the class itself has none. ClassName.field is how you reach a static field, and age isn't static, so the compiler refuses. Write rex.age."
}
```

## In the interview

### "What is the difference between a class and an object?"

A class is code: a type that declares the fields each object will have, and the constructors and methods that work on them. It is loaded once. An object is an instance of that class, a block of memory on the heap holding its own values for those fields. `new Dog("Rex", 3)` sets aside a Dog, sets its fields to their defaults, runs the constructor to fill them and returns a reference to it. Every Dog shares the class's method code, but each has its own name and age, so changing one never changes another.

**Next they ask:** "Where do objects and local variables live?" Objects live on the heap, and local variables and parameters live in their method call's frame on the stack. A local of a class type, like `rex`, holds only a reference to the object, never the object itself.

### "Why do fields get default values but local variables don't?"

Because the compiler can check one and not the other. Any method can set a field at any time, so the compiler can't prove a field is set before it's read; instead, `new` fills every field with 0, `false` or `null`, so a field never holds garbage. A local is visible only inside its method, so the compiler checks every path through that method and refuses to compile a read that might come before an assignment. That rule is called definite assignment, and it turns a likely bug into a compile error.

**Next they ask:** "What about a `final` field?" A `final` field without an initializer is checked like a local: by the end of every constructor it must be assigned exactly once, or the class doesn't compile.

## Key takeaways

- A class is code: the fields, constructors and methods that describe a kind of object, loaded once.
- An object is memory: one set of its class's fields on the heap, and each `new` makes a fresh one, even with the same arguments.
- `new` sets aside the object, sets every field to its default, runs the constructor and hands back a reference.
- Methods exist once, with the class, and run on whichever object you call them on, while every object has its own fields.
- Fields start at 0, `false` or `null`, but a local variable must be assigned before it's read, or the code doesn't compile.

## Test your knowledge

```lesson-check
{
  "id": "oop-02-how-many-dogs",
  "label": "Quick check",
  "question": "After Dog a = new Dog(\"Rex\", 3); Dog b = new Dog(\"Rex\", 3); how many Dog objects exist?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "One, because both have the same name and age", "feedback": "No. new never reuses an object. Equal values don't make two objects into one." },
    { "id": "b", "text": "Two", "feedback": "Correct. Each new sets aside a fresh Dog with its own fields, whatever the arguments are." },
    { "id": "c", "text": "None until a method is called on them", "feedback": "No. The objects exist as soon as new runs. Calling a method only uses them." }
  ]
}
```

```lesson-check
{
  "id": "oop-02-field-default",
  "label": "Quick check",
  "question": "A class declares int age; and its constructor never sets it. What does age hold in a new object?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Nothing: reading it is a compile error", "feedback": "No. That is the rule for local variables. Fields always get a default." },
    { "id": "b", "text": "Whatever was in that memory before", "feedback": "No. Java fills a new object's fields with defaults, so leftover garbage never shows through." },
    { "id": "c", "text": "0", "feedback": "Correct. new sets every field to its default before the constructor runs, and an int's default is 0." }
  ]
}
```

```lesson-check
{
  "id": "oop-02-where-methods-live",
  "label": "Quick check",
  "question": "A program creates 1,000 Dogs. How many copies of the birthday() method's code exist?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "One, with the Dog class", "feedback": "Correct. Methods belong to the class and are shared. Each call is told which Dog to work on." },
    { "id": "b", "text": "1,000, one inside each Dog", "feedback": "No. Each object holds only its fields. The code lives once, with the class." },
    { "id": "c", "text": "None until birthday() is first called", "feedback": "No. The code is loaded with the class, before any Dog is even built." }
  ]
}
```
