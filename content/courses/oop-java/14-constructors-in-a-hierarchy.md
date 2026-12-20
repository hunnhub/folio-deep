---
title: "Constructors in a hierarchy: built from the top down"
description: "Why every constructor calls its parent's first, what super(...) is for, the exact order of static blocks, instance blocks and constructor bodies, and the trap of an override called too early."
section: "Inheritance"
order: 14
---

Here are two tiny classes, each with a constructor that prints:

```java
class Animal {
    Animal() { System.out.println("Animal()"); }
}

class Dog extends Animal {
    Dog() { System.out.println("Dog()"); }
}

new Dog();   // prints Animal(), then Dog()
```

You asked for a Dog and never mentioned Animal, yet Animal's constructor ran, and it ran first. Now give Animal a constructor that needs a name, `Animal(String name)`, and `Dog` stops compiling, even though nobody touched `Dog`.

Both surprises come from one rule about how Java builds an object whose class has a parent. Interviewers test it with a page of print statements and ask for the output, and the same rule explains a real bug: a method that sees `null` in a field you were sure you had set.

> [!IDEA]
> Every constructor calls a constructor of its superclass before anything else, so an object is built from the top of the hierarchy down: Object's part first, your class's part last.

## Every constructor starts by calling its parent's

A Dog object isn't only a Dog. As [lesson 13](/learn/oop-java/13-inheritance) showed, it has an Animal part inside it, holding every field Animal declares, private ones included. Constructors are not inherited, so Dog's constructor can't set up that part itself, and it shouldn't try: Animal's fields may be private, and Animal's constructor is where Animal's own rules are checked. Only Animal's constructor knows how to make a valid Animal.

So Java makes every constructor call a constructor of its superclass, the parent class it extends, before anything else. You write that call as `super(...)`, the constructor's first statement. If you write nothing, the compiler puts in `super();`, a call to the parent's no-argument constructor. The intro's `Dog()` really compiles to this:

```java
Dog() {
    super();                       // added by the compiler
    System.out.println("Dog()");
}
```

Animal's constructor gets the same treatment, and Animal's parent is `Object`, the class at the top of every hierarchy. So `new Dog()` climbs the whole chain before any body runs: `Dog()` calls `Animal()`, which calls `Object()`. Then the bodies run on the way back down: Object's, which does nothing, then Animal's, then Dog's. That's why Animal's line printed first.

The order isn't arbitrary. Dog's constructor may use anything Dog inherited, so the inherited part has to be ready before Dog's code runs. This program reads `name`, which Animal sets, from inside Dog's constructor:

```java title="Layers.java"
public class Layers {
    public static void main(String[] args) {
        Dog d = new Dog();
        System.out.println(d.name + " knows " + d.tricks + " trick");
    }
}

class Animal {
    String name;

    Animal() {
        System.out.println("Animal(): setting up the Animal part");
        name = "Rex";
    }
}

class Dog extends Animal {
    int tricks;

    Dog() {
        System.out.println("Dog(): name is already " + name);
        tricks = 1;
    }
}
```

```text title="Output"
Animal(): setting up the Animal part
Dog(): name is already Rex
Rex knows 1 trick
```

When Dog's body ran, `name` already held `Rex`, because Animal's constructor had finished. That holds in every hierarchy: a subclass constructor always finds its parent's part complete. Keep the reverse in mind for later, because it causes a real bug: a parent's constructor never finds its subclass's part complete.

## super(...) passes arguments up to the parent

A real Animal needs a name, so give Animal a constructor that takes one, and no other. Dog's constructor is unchanged, so the compiler still adds `super();` to it, and that call now has nothing to match:

```java title="Broken.java"
public class Broken {
    public static void main(String[] args) {
        System.out.println(new Dog().name);
    }
}

class Animal {
    String name;

    Animal(String name) {
        this.name = name;
    }
}

class Dog extends Animal {
    Dog() {
        System.out.println("A new dog");
    }
}
```

```text title="Output"
Broken.java:16: error: constructor Animal in class Animal cannot be applied to given types;
    Dog() {
          ^
  required: String
  found:    no arguments
  reason: actual and formal argument lists differ in length
1 error
error: compilation failed
```

The error points at `Dog()`, where the hidden `super()` sits: Animal's only constructor requires a `String`, and the call passed nothing. Declaring `Animal(String name)` removed the free no-argument constructor ([lesson 07](/learn/oop-java/07-constructors)), so Dog has to pass a name up itself, with `super(name)`.

Here is the fixed version, one class per file. Animal keeps `name` private and checks it, and Dog has two constructors, the short one chaining to the full one with `this(...)`:

```java title="Animal.java"
public class Animal {
    private final String name;

    public Animal(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("name is required");
        }
        this.name = name;
        System.out.println("Animal(" + name + ")");
    }

    public String name() { return name; }
}
```

```java title="Dog.java"
public class Dog extends Animal {
    private final int tricks;

    public Dog(String name) {
        this(name, 0);
        System.out.println("Dog(String)");
    }

    public Dog(String name, int tricks) {
        super(name);
        this.tricks = tricks;
        System.out.println("Dog(String, int)");
    }

    public int tricks() { return tricks; }
}
```

```java title="Kennel.java"
public class Kennel {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        System.out.println(rex.name() + " knows " + rex.tricks() + " tricks");
        new Dog(" ");
    }
}
```

```text title="Output"
Animal(Rex)
Dog(String, int)
Dog(String)
Rex knows 0 tricks
Exception in thread "main" java.lang.IllegalArgumentException: name is required
	at Animal.<init>(Animal.java:6)
	at Dog.<init>(Dog.java:10)
	at Dog.<init>(Dog.java:5)
	at Kennel.main(Kennel.java:5)
```

`new Dog("Rex")` entered `Dog(String)`, which handed off to `Dog(String, int)`, which called `super(name)`. So Animal printed first, and the constructor you called finished last. Animal printed once, because `Dog(String)` starts with `this(...)` and has no `super(...)` of its own: the parent part is built by the constructor at the end of the chain, exactly once.

The blank name shows why this matters. The check lives only in Animal, yet no Dog can skip it, because every Dog constructor must pass through Animal's. The stack trace shows that chain from the inside out: Animal's constructor, called by `Dog(String, int)`, called by `Dog(String)`, called by `main` (`<init>` is the JVM's name for a constructor).

Two rules come with `super(...)`. It must be the first statement, so no Dog code runs before the Animal part is set up (Java 25 loosens this a little, as you'll see below). And a constructor can start with `this(...)` or with `super(...)`, never both: both claim the first line, and the chain already reaches the parent once.

## The full order: statics first, then each layer from the top

Static code joins the picture too. A static block runs once, when its class is first used ([lesson 08](/learn/oop-java/08-static)), and running that static code is called initializing the class. Java always initializes a parent class before its child. Putting it together, `new Dog("Rex")` in a fresh program runs:

1. Animal's static field initializers and static blocks, then Dog's. Once per program, not once per object.
2. `new` reserves one object with room for every field of every layer, all at their defaults.
3. The constructor chain climbs: `Dog(String)` calls `Animal(String)`, which calls `Object()`.
4. On the way down, each layer runs its field initializers and instance blocks in source order, then its constructor body: Object's, then Animal's, then Dog's.

Step 4 is lesson 07's sequence, run once for each class in the chain. Step through it below and watch the two fields: `name` belongs to Animal's layer and `tricks` to Dog's. The code imports `System.out` statically to keep each print on one line: `out.println` means `System.out.println`.

```heap-view
{
  "title": "new Dog(\"Rex\"): statics, then each layer from the top",
  "code": [
    "import static java.lang.System.out;",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Dog d = new Dog(\"Rex\");",
    "    }",
    "}",
    "class Animal {",
    "    String name;",
    "    static { out.println(\"Animal static\"); }",
    "    { out.println(\"Animal block\"); }",
    "    Animal(String name) {",
    "        this.name = name;",
    "        out.println(\"Animal body\");",
    "    }",
    "}",
    "class Dog extends Animal {",
    "    int tricks;",
    "    static { out.println(\"Dog static\"); }",
    "    { out.println(\"Dog block\"); }",
    "    Dog(String name) {",
    "        super(name);",
    "        tricks = 1;",
    "        out.println(\"Dog body\");",
    "    }",
    "}"
  ],
  "steps": [
    {
      "line": 9,
      "caption": "Before the first Dog, Java initializes its classes, parent first. Animal's static block runs, once for the whole program.",
      "stack": [{ "frame": "main" }],
      "out": ["Animal static"]
    },
    {
      "line": 18,
      "caption": "Then Dog's static block. Static code belongs to the class, so still no object exists.",
      "stack": [{ "frame": "main" }],
      "out": ["Dog static"]
    },
    {
      "line": 4,
      "caption": "new reserves one Dog with room for both layers, every field at its default, and calls Dog(String).",
      "stack": [
        { "frame": "main" },
        { "frame": "Dog(String)", "vars": { "this": "@rex", "name": "\"Rex\"" } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": null, "tricks": 0 } }]
    },
    {
      "line": 21,
      "caption": "super(name) runs Animal(String) on the same object. Its hidden super() runs Object() first, which has no fields to fill.",
      "stack": [
        { "frame": "main" },
        { "frame": "Dog(String)", "vars": { "this": "@rex", "name": "\"Rex\"" } },
        { "frame": "Animal(String)", "vars": { "this": "@rex", "name": "\"Rex\"" } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": null, "tricks": 0 } }]
    },
    {
      "line": 10,
      "caption": "Object's part is done, so Animal's layer is next. Its instance block runs before its body, so name is still null.",
      "stack": [
        { "frame": "main" },
        { "frame": "Dog(String)", "vars": { "this": "@rex", "name": "\"Rex\"" } },
        { "frame": "Animal(String)", "vars": { "this": "@rex", "name": "\"Rex\"" } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": null, "tricks": 0 } }],
      "out": ["Animal block"]
    },
    {
      "line": 13,
      "caption": "Animal's body fills its layer: name becomes Rex. The Animal part is complete before Dog's block or body runs.",
      "stack": [
        { "frame": "main" },
        { "frame": "Dog(String)", "vars": { "this": "@rex", "name": "\"Rex\"" } },
        { "frame": "Animal(String)", "vars": { "this": "@rex", "name": "\"Rex\"" } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "tricks": 0 } }],
      "out": ["Animal body"]
    },
    {
      "line": 19,
      "caption": "Animal(String) returns. Back in Dog(String), right after super(name), Dog's instance block runs.",
      "stack": [
        { "frame": "main" },
        { "frame": "Dog(String)", "vars": { "this": "@rex", "name": "\"Rex\"" } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "tricks": 0 } }],
      "out": ["Dog block"]
    },
    {
      "line": 23,
      "caption": "Dog's body fills the last layer: tricks becomes 1. When it returns, new hands the finished Dog to d.",
      "stack": [
        { "frame": "main" },
        { "frame": "Dog(String)", "vars": { "this": "@rex", "name": "\"Rex\"" } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "tricks": 1 } }],
      "out": ["Dog body"]
    }
  ]
}
```

The Dog existed from step 3, with room for both layers, but each layer was filled only on its own class's turn: `name` at step 6, `tricks` at step 8. Read the console top to bottom and you have the classic answer: parent static, child static, parent instance block, parent constructor, child instance block, child constructor. A second `new Dog` in the same program would print only the last four lines.

## An override called from a constructor sees an unfinished object

Here is the reverse guarantee from the first section turning into a bug. Animal's constructor below calls `describe()`, and Dog overrides `describe()` to print its own fields:

```java title="Trap.java"
public class Trap {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        rex.describe();
    }
}

class Animal {
    String name;

    Animal(String name) {
        this.name = name;
        describe();
    }

    void describe() { System.out.println(name + " is an animal"); }
}

class Dog extends Animal {
    String sound = "Woof";
    int tricks = 3;

    Dog(String name) { super(name); }

    @Override
    void describe() {
        System.out.println(name + " says " + sound + ", tricks " + tricks);
    }
}
```

```text title="Output"
Rex says null, tricks 0
Rex says Woof, tricks 3
```

The same call printed two different things. When Animal's constructor calls `describe()`, Java picks the method from the object's class, as it does for every overridable call ([lesson 15](/learn/oop-java/15-overriding)), and the object is a Dog from the moment `new` reserves it. So Dog's `describe()` runs. But Dog's layer hasn't been filled yet: its field initializers run only after `super(name)` returns. So `sound` still holds `null` and `tricks` holds `0`, even though both have initializers right there in the code.

> [!WARNING]
> If the override had called a method on the field, such as `sound.toUpperCase()`, the constructor would throw a NullPointerException. The broken code is in Dog, but the stack trace runs through Animal's constructor, which makes the bug hard to find.

On Java 21, the fix is to call only methods a subclass can't replace. A private, final or static method is never overridden, so the constructor knows exactly which code it runs:

```java title="Good: The constructor calls only a method no subclass can override"
class Animal {
    String name;

    Animal(String name) {
        this.name = name;
        announce();
    }

    private void announce() { System.out.println("New animal: " + name); }

    void describe() { System.out.println(name + " is an animal"); }
}
```

If Dog needs setup of its own, it goes in Dog's constructor after `super(...)`, where Dog's fields are already set.

Java 25 fixes the problem at the root. A constructor may now run statements before `super(...)`, as long as they don't use the object being built, with one exception: they may assign fields the class itself declares without an initializer. So Dog can check its argument and set `sound` before Animal's constructor ever runs:

```java title="Early.java" java25
public class Early {
    public static void main(String[] args) {
        new Dog("Rex", "Woof");
    }
}

class Animal {
    String name;

    Animal(String name) {
        this.name = name;
        describe();
    }

    void describe() { System.out.println(name + " is an animal"); }
}

class Dog extends Animal {
    private final String sound;

    Dog(String name, String sound) {
        if (sound == null || sound.isBlank()) {
            throw new IllegalArgumentException("sound is required");
        }
        this.sound = sound;
        super(name);
    }

    @Override void describe() { System.out.println(name + " says " + sound); }
}
```

```text title="Output"
Rex says Woof
```

> [!NOTE]
> This program needs Java 25. On Java 21, any statement before `super(...)` is a compile error.

A bad `sound` is rejected before any Animal code runs, and by the time Animal's constructor calls `describe()`, Dog's field is already set. Reading a field or calling a method before `super(...)` is still forbidden, because the object isn't set up yet.

## Common mistakes

Four traps interviewers use. Try each one before you reveal the answer.

```predict-output
{
  "title": "A subclass with no constructor at all",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new Dog().name);",
    "    }",
    "}",
    "",
    "class Animal {",
    "    String name;",
    "    Animal(String name) { this.name = name; }",
    "}",
    "",
    "class Dog extends Animal {",
    "}"
  ],
  "options": ["null", "Compile error", "NullPointerException"],
  "answer": 1,
  "error": "error: constructor Animal in class Animal cannot be applied to given types",
  "why": "Dog declares no constructor, so the compiler gives it Dog() { super(); }. Animal has no no-argument constructor for that super() to call."
}
```

```predict-output
{
  "title": "Two Dogs, six prints",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        new Dog();",
    "        new Dog();",
    "    }",
    "}",
    "",
    "class Animal {",
    "    static { System.out.print(\"As \"); }",
    "    { System.out.print(\"Ab \"); }",
    "    Animal() { System.out.print(\"Ac \"); }",
    "}",
    "",
    "class Dog extends Animal {",
    "    static { System.out.print(\"Ds \"); }",
    "    { System.out.print(\"Db \"); }",
    "    Dog() { System.out.print(\"Dc \"); }",
    "}"
  ],
  "options": [
    "As Ab Ac Ds Db Dc Ab Ac Db Dc",
    "As Ds Ab Ac Db Dc As Ds Ab Ac Db Dc",
    "As Ds Ab Ac Db Dc Ab Ac Db Dc"
  ],
  "answer": 2,
  "output": ["As Ds Ab Ac Db Dc Ab Ac Db Dc"],
  "why": "Both classes are initialized once, parent first, before the first Dog exists. Each new then runs Animal's block and constructor, then Dog's block and constructor."
}
```

```predict-output
{
  "title": "An override that uses its field",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Dog rex = new Dog();",
    "        rex.speak();",
    "    }",
    "}",
    "",
    "class Animal {",
    "    Animal() { speak(); }",
    "    void speak() { System.out.println(\"...\"); }",
    "}",
    "",
    "class Dog extends Animal {",
    "    private String sound = \"Woof\";",
    "",
    "    @Override",
    "    void speak() { System.out.println(sound.toUpperCase()); }",
    "}"
  ],
  "options": ["WOOF, then WOOF", "..., then WOOF", "NullPointerException"],
  "answer": 2,
  "error": "NullPointerException: Cannot invoke \"String.toUpperCase()\" because \"this.sound\" is null",
  "why": "Animal's constructor calls speak() on a Dog, so Dog's override runs. Dog's field initializer hasn't run yet, so sound is null, and calling a method on it throws."
}
```

```predict-output
{
  "title": "this() and super() in one constructor",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(new Dog(\"Rex\").name);",
    "    }",
    "}",
    "",
    "class Animal {",
    "    String name;",
    "    Animal(String name) { this.name = name; }",
    "}",
    "",
    "class Dog extends Animal {",
    "    Dog() { super(\"unnamed\"); }",
    "    Dog(String name) {",
    "        this();",
    "        super(name);",
    "    }",
    "}"
  ],
  "options": ["Rex", "unnamed", "Compile error"],
  "answer": 2,
  "error": "error: redundant explicit constructor invocation",
  "why": "A constructor makes at most one explicit constructor call. this() already leads to super(\"unnamed\"), so a second call would build the Animal part twice. JDK 21 words it as: the call must be first."
}
```

## In the interview

### "In what order do constructors and initializer blocks run?"

Static initialization comes first, once per class, parent before child: Animal's static fields and blocks, then Dog's. Then for each `new Dog()`, the whole object is reserved with every field at its default, and the constructors chain upward: Dog's calls Animal's through `super(...)`, which calls Object's. Construction then finishes top down: for each class, its field initializers and instance blocks in source order, then its constructor body. So: parent static, child static, parent block, parent constructor, child block, child constructor. A second `new Dog()` repeats only the last four.

**Next they ask:** "Why does the parent go first?" Because the child's constructor may use inherited fields and methods, so the parent's part must already be valid, and only the parent's constructor can enforce the parent's rules.

### "Can you call `super()` and `this()` in the same constructor?"

No. A constructor makes at most one explicit constructor call, and before Java 25 it must be the first statement. It isn't needed either. A constructor that starts with `this(...)` hands its work to another constructor of the same class, and the chain always ends at one that calls `super(...)`, so the parent part is built exactly once. A constructor that starts with neither gets `super()` from the compiler, which is why a parent without a no-argument constructor forces every child constructor to call `super(args)`.

**Next they ask:** "Why shouldn't a constructor call an overridable method?" Because the call is dispatched on the object's class, the subclass's override runs before the subclass's fields are set, so it sees `null` and `0` or throws. Call only private or final methods from a constructor; on Java 25 the subclass can also assign its fields before `super(...)`.

## Key takeaways

- Every constructor starts by calling a superclass constructor: the one you name with `super(...)`, or the `super()` the compiler adds.
- An object is built from the top down: Object's part, then Animal's, then Dog's, each running its initializers and instance blocks before its constructor body.
- Static initializers run once per class, parent first, before the first object; everything else repeats for every `new`.
- If the parent has no no-argument constructor, every subclass constructor must call `super(args)` explicitly, or the subclass won't compile.
- A constructor can start with `this(...)` or `super(...)`, never both, and the chain still reaches the parent exactly once.
- Never call an overridable method from a constructor: the override runs before the subclass's fields are set.

## Test your knowledge

```lesson-check
{
  "id": "oop-14-hidden-super",
  "label": "Quick check",
  "question": "Dog() { System.out.println(\"Dog\"); } has no super(...) written. What does the compiler do with it?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Nothing. Only the print runs.", "feedback": "No. Every constructor must call a parent constructor first, so the compiler adds one when you don't." },
    { "id": "b", "text": "It inserts super(); before the print.", "feedback": "Correct. The parent's no-argument constructor runs first, then Dog's body." },
    { "id": "c", "text": "It calls Animal's constructor after Dog's body.", "feedback": "No. The parent always runs first, so its part is ready before Dog's code uses it." }
  ]
}
```

```lesson-check
{
  "id": "oop-14-which-dog-compiles",
  "label": "Quick check",
  "question": "Animal declares only Animal(String name). Which Dog compiles?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "class Dog extends Animal { }", "feedback": "No. Its default constructor calls super(), and Animal has no constructor without arguments." },
    { "id": "b", "text": "Dog() { name = \"Rex\"; }", "feedback": "No. The compiler still adds super() before your line, and there is no Animal() for it to call." },
    { "id": "c", "text": "Dog(String n) { super(n); }", "feedback": "Correct. super(n) passes the name to the only constructor Animal has." }
  ]
}
```

```lesson-check
{
  "id": "oop-14-override-sees-null",
  "label": "Quick check",
  "question": "Animal's constructor calls describe(), and Dog's override prints its field sound = \"Woof\". Why does it print null?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Dog's field initializers run only after super(...) returns.", "feedback": "Correct. During Animal's constructor, Dog's layer still holds its defaults." },
    { "id": "b", "text": "Animal's constructor runs Animal's own describe().", "feedback": "No. The call is dispatched on the object's class, which is Dog, so Dog's override runs." },
    { "id": "c", "text": "Animal's code can't see a field that Dog declares.", "feedback": "No. Dog's own method reads the field. The value just hasn't been assigned yet." }
  ]
}
```
