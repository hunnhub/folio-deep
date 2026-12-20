---
title: "Overloading: one name, several methods"
description: "Overloads are separate methods that share a name. The compiler picks one from the declared types of the arguments, in three phases, before the program runs."
section: "Polymorphism"
order: 20
---

Here is a puzzle that catches people who already understand overriding:

```java
static void feed(Animal a) { System.out.println("Animal food"); }
static void feed(Dog d)    { System.out.println("Dog food"); }

Animal pet = new Dog();
feed(pet);    // prints Animal food
```

The object is a Dog, and in [lesson 19](/learn/oop-java/19-static-and-dynamic-type) you saw that `pet.speak()` would run Dog's code. So why does this Dog get animal food? Because `feed(Animal)` and `feed(Dog)` are not two versions of one method. They are two different methods that happen to share a name, and the compiler chooses between them before the program ever runs. Interviewers like this puzzle because it separates knowing the word "polymorphism" from knowing how a call is resolved.

> [!IDEA]
> Overloads are different methods that share a name. The compiler picks one from the declared types of the arguments, before the program runs, so the object never gets a say.

## Overloads are separate methods that share a name

Writing several methods with the same name but different parameter lists is called overloading, and each of those methods is an overload. You have used it since your first program: `System.out.println` has ten overloads, for `boolean`, `char`, `int`, `long`, `float`, `double`, `char[]`, `String` and `Object`, plus one that takes nothing and just ends the line.

Why have them? Because callers think in actions, not types. "Print this" is one idea, so it gets one name, and Java finds the version that fits whatever you pass. Without overloading you would be writing `printInt`, `printString` and `printDouble`.

The compiler tells overloads apart by their signature: the method's name plus the types of its parameters, in order. To Java, `print(Object)` and `print(String)` are as different as `print` and `save`. At each call it looks at the declared types of the arguments and binds the call to exactly one signature. Watch what it picks for these four calls:

```java title="Printer.java"
public class Printer {
    static void print(Object o)  { System.out.println("Object: " + o); }
    static void print(String s)  { System.out.println("String: " + s); }
    static void print(Integer i) { System.out.println("Integer: " + i); }

    public static void main(String[] args) {
        print("hi");
        print(42);
        print(3.5);
        Object o = "hi";
        print(o);
    }
}
```

```text title="Output"
String: hi
Integer: 42
Object: 3.5
Object: hi
```

`"hi"` went to the `String` overload and `42` to the `Integer` one. There is no `Double` overload, so `3.5` ended up in `print(Object)`. Both numbers had to be wrapped in an object first, and the three phases below show how the compiler decides when it may do that. The last call is the one to remember: `o` points at the String `"hi"`, but `o` is declared `Object`, so `print(Object)` ran. The compiler chose from the variable's type, not from the object.

## What makes two overloads different

Two methods with the same name must differ in their parameter lists: the number of parameters, their types, or the order of their types. Nothing else counts, because at a call like `area(5)` the compiler sees only a name and the arguments.

- `area(int side)` and `area(int width, int height)` differ in count, so they can live together.
- `add(int a, long b)` and `add(long a, int b)` differ in order, so they can too.
- Parameter names don't count. `area(int side)` and `area(int width)` have the same signature.
- The return type doesn't count either. If `int size()` and `long size()` could both exist, a call like `System.out.println(size())` would give the compiler no way to choose.

The compiler rejects both of the last two pairs with the same message:

```java title="Sizes.java"
public class Sizes {
    static int size() { return 1; }
    static long size() { return 2; }

    static int area(int side) { return side * side; }
    static int area(int width) { return width * width; }

    public static void main(String[] args) {
        System.out.println(size() + area(3));
    }
}
```

```text title="Output"
Sizes.java:3: error: method size() is already defined in class Sizes
    static long size() { return 2; }
                ^
Sizes.java:6: error: method area(int) is already defined in class Sizes
    static int area(int width) { return width * width; }
               ^
2 errors
error: compilation failed
```

Overloads may return different types, as long as their parameters differ too. The same goes for being `static` or not, the access modifier, and the exceptions a method declares: none of them is part of the signature, so none of them is enough on its own.

Because `main` is an ordinary static method, it can be overloaded like any other. The JVM starts the program at `public static void main(String[] args)`, and any other `main` runs only when your code calls it:

```java title="Launch.java"
public class Launch {
    public static void main(String[] args) {
        System.out.println("main(String[]) starts the program");
        main(3);
    }

    static void main(int times) {
        System.out.println("main(int) called with " + times);
    }
}
```

```text title="Output"
main(String[]) starts the program
main(int) called with 3
```

## The compiler searches in three phases

When more than one overload could take the arguments, the compiler doesn't just look for the closest one. It searches in up to three phases, and the first phase that finds any match ends the search:

1. **Exact match or widening.** Each argument is passed as it is, or widened to a bigger type: an `int` to `long` or `double`, a `Dog` to `Animal` or `Object`.
2. **Boxing.** If phase 1 found nothing, the compiler may also box an `int` into an `Integer`, or unbox an `Integer` into an `int`. Boxing means wrapping a primitive value in its wrapper object.
3. **Varargs.** If that found nothing too, methods with a `...` parameter, which accept any number of arguments, are tried last.

Why such a strict order? Boxing and varargs arrived in Java 5, in 2004. If the compiler had simply started considering them everywhere, some old calls would have silently switched to a different method. Trying the old rules first guaranteed that code written before Java 5 kept calling the same methods.

Here is one class with four overloads of `m`, and three calls that are each settled in a different phase. Step through it and watch which overloads are allowed to apply at each point.

```dispatch-trace
{
  "title": "Three calls to m, settled in three different phases",
  "classes": [
    {
      "name": "Phases",
      "members": ["static m(long x)", "static m(Integer x)", "static m(Object x)", "static m(int... xs)"]
    }
  ],
  "declared": "Phases",
  "object": "Phases",
  "steps": [
    {
      "call": "m(5)",
      "stage": "compile",
      "at": "Phases",
      "candidates": ["m(long x)"],
      "result": "found",
      "caption": "Phase 1 allows only exact matches and widening. An int widens to long, so m(long) applies. Boxing isn't allowed yet."
    },
    {
      "stage": "compile",
      "at": "Phases",
      "find": "m(long x)",
      "result": "bound",
      "caption": "Phase 1 found a match, so the search ends there. m(Integer) would need boxing, so it never even competes."
    },
    {
      "call": "m(5.0)",
      "stage": "compile",
      "at": "Phases",
      "candidates": ["m(Object x)"],
      "result": "found",
      "caption": "Phase 1 finds nothing, because a double can't shrink to long. Phase 2 allows boxing, and a boxed Double is an Object."
    },
    {
      "stage": "compile",
      "at": "Phases",
      "find": "m(Object x)",
      "result": "bound",
      "caption": "m(Object) is bound. m(Integer) never applied, because a Double is not an Integer."
    },
    {
      "call": "m(1, 2)",
      "stage": "compile",
      "at": "Phases",
      "candidates": ["m(int... xs)"],
      "result": "found",
      "caption": "No overload takes two arguments, so phases 1 and 2 find nothing. Phase 3 tries varargs, which take any count."
    },
    {
      "stage": "compile",
      "at": "Phases",
      "find": "m(int... xs)",
      "result": "bound",
      "caption": "m(int...) is bound. Varargs is the last resort: it wins only when nothing else fits."
    }
  ]
}
```

Here are the same calls as a program, plus one more that passes a real `Integer`:

```java title="Phases.java"
public class Phases {
    static void m(long x)    { System.out.println("long"); }
    static void m(Integer x) { System.out.println("Integer"); }
    static void m(Object x)  { System.out.println("Object"); }
    static void m(int... xs) { System.out.println("varargs"); }

    public static void main(String[] args) {
        m(5);
        m(5.0);
        m(1, 2);
        Integer boxed = 5;
        m(boxed);
    }
}
```

```text title="Output"
long
Object
varargs
Integer
```

Java agrees with the trace: `m(5)` printed `long`, even though `m(Integer)` looks like the obvious home for a 5. The last call is different: `boxed` is declared `Integer`, so `m(Integer)` is an exact match in phase 1, and no boxing is needed at all.

## When several overloads fit, the most specific one wins

A phase can find more than one match. In `Printer.java`, `print("hi")` fit both `print(String)` and `print(Object)`, since every String is an Object, and the String one ran. The rule is that the compiler picks the most specific overload: the one whose parameters could be passed on to every other candidate. Any String can go to `print(Object)`, but not every Object can go to `print(String)`, so `print(String)` is more specific. The same rule picked `m(Integer)` over `m(Object)` for `boxed` above.

When no candidate is more specific than all the others, the call is ambiguous, and it doesn't compile. The two declarations below are legal, since their parameter order differs. The call is the problem:

```java title="Add.java"
public class Add {
    static long add(int a, long b) { return a + b; }
    static long add(long a, int b) { return a + b; }

    public static void main(String[] args) {
        System.out.println(add(1, 2));
    }
}
```

```text title="Output"
Add.java:6: error: reference to add is ambiguous
        System.out.println(add(1, 2));
                           ^
  both method add(int,long) in Add and method add(long,int) in Add match
1 error
error: compilation failed
```

`add(int, long)` is the better fit for the first argument and `add(long, int)` for the second, so neither wins overall, and the compiler refuses to guess. You settle it at the call: `add(1, 2L)` passes a long second, so only `add(int, long)` applies.

## Overloads never look at the object

Now the puzzle from the top makes sense. Here it is as a complete program, with an override next to it for contrast:

```java title="Feeding.java"
public class Feeding {
    static void feed(Animal a) { System.out.println("Animal food"); }
    static void feed(Dog d)    { System.out.println("Dog food"); }

    public static void main(String[] args) {
        Dog rex = new Dog();
        Animal pet = rex;
        feed(rex);
        feed(pet);
        pet.speak();
        if (pet instanceof Dog dog) {
            feed(dog);
        }
    }
}

class Animal {
    void speak() { System.out.println("..."); }
}

class Dog extends Animal {
    @Override void speak() { System.out.println("Woof"); }
}
```

```text title="Output"
Dog food
Animal food
Woof
Dog food
```

`feed(rex)` and `feed(pet)` passed the very same object and got different food, because `rex` is declared `Dog` and `pet` is declared `Animal`. One line later, `pet.speak()` printed `Woof`, so for that call the object's class did matter. Those are two different mechanisms. The overload was fixed when the code compiled, from the declared type of the argument. The override was chosen when the line ran, from the object. To get Dog food through an Animal reference, you change the declared type, which is what `instanceof Dog dog` does.

When a call is both overloaded and overridden, both decisions happen, one after the other: the compiler picks the signature, then the JVM picks whose version of that signature runs. Step through `a.meet(b)`, where `a` and `b` are both declared `Animal` and both hold a Dog:

```dispatch-trace
{
  "title": "a.meet(b): the compiler picks the overload, the JVM picks the class",
  "code": ["Animal a = new Dog();", "Animal b = new Dog();", "a.meet(b);"],
  "classes": [
    { "name": "Animal", "members": ["meet(Animal other)", "meet(Dog other)"] },
    { "name": "Dog", "extends": "Animal", "members": ["meet(Animal other)", "meet(Dog other)"] }
  ],
  "declared": "Animal",
  "object": "Dog",
  "steps": [
    {
      "call": "a.meet(b)",
      "stage": "compile",
      "at": "Animal",
      "candidates": ["meet(Animal other)"],
      "result": "found",
      "caption": "b is declared Animal, so only meet(Animal) accepts it. The Dog inside b is invisible to the compiler."
    },
    {
      "stage": "compile",
      "at": "Animal",
      "find": "meet(Animal other)",
      "result": "found",
      "caption": "The signature meet(Animal) is now fixed. It can be overridden, so whose version runs is left to run time."
    },
    {
      "stage": "run",
      "at": "Dog",
      "find": "meet(Animal other)",
      "result": "runs",
      "caption": "The JVM starts at a's object, a Dog, and runs Dog's meet(Animal). meet(Dog) is never reconsidered."
    }
  ]
}
```

Here it is running, with one more call that passes an argument declared `Dog`:

```java title="Meet.java"
public class Meet {
    public static void main(String[] args) {
        Animal a = new Dog();
        Animal b = new Dog();
        a.meet(b);
        a.meet(new Dog());
    }
}

class Animal {
    void meet(Animal other) { System.out.println("Animal meets Animal"); }
    void meet(Dog other)    { System.out.println("Animal meets Dog"); }
}

class Dog extends Animal {
    @Override void meet(Animal other) { System.out.println("Dog meets Animal"); }
    @Override void meet(Dog other)    { System.out.println("Dog meets Dog"); }
}
```

```text title="Output"
Dog meets Animal
Dog meets Dog
```

Both lines start with `Dog`, because `a` holds a Dog and the override is chosen at run time. Only the second ends with `Dog`, because only there was the argument declared `Dog` when the code compiled. Here is the whole comparison in one place:

| | Overloading | Overriding |
| --- | --- | --- |
| What it is | several methods with one name and different parameters | a subclass replacing a method it inherited |
| Parameters | must differ | must be the same |
| Return type | anything | the same type or a subtype |
| Chosen by | the compiler, at compile time | the JVM, at run time |
| Based on | the declared types of the arguments | the class of the object it is called on |
| Static, private and final methods | can be overloaded | can't be overridden |
| Also called | compile-time polymorphism | run-time polymorphism |

> [!TIP]
> If the right behaviour depends on what an object really is, don't write overloads that take it. Give the object a method and override it, such as `pet.favouriteFood()`, so the run-time choice does the work.

## Common mistakes

```predict-output
{
  "title": "null and two overloads",
  "code": [
    "static void print(Object o) { System.out.println(\"Object\"); }",
    "static void print(String s) { System.out.println(\"String\"); }",
    "",
    "print(null);"
  ],
  "options": ["Object", "String", "Compile error: ambiguous"],
  "answer": 1,
  "output": ["String"],
  "why": "null fits any reference type, so both overloads apply in phase 1. Every String is an Object, so print(String) is more specific and wins."
}
```

```predict-output
{
  "title": "The same, with an Integer overload added",
  "code": [
    "static void print(Object o) { System.out.println(\"Object\"); }",
    "static void print(String s) { System.out.println(\"String\"); }",
    "static void print(Integer i) { System.out.println(\"Integer\"); }",
    "",
    "print(null);"
  ],
  "options": ["Object", "String", "Integer", "Compile error"],
  "answer": 3,
  "error": "error: reference to print is ambiguous",
  "why": "null fits String and Integer, and neither is a subtype of the other, so neither is more specific. A cast settles it: print((String) null) prints String."
}
```

```predict-output
{
  "title": "Removing from a list of numbers",
  "code": [
    "List<Integer> nums = new ArrayList<>(List.of(1, 2, 3));",
    "nums.remove(1);",
    "System.out.println(nums);"
  ],
  "options": ["[2, 3]", "[1, 3]", "Compile error: ambiguous"],
  "answer": 1,
  "output": ["[1, 3]"],
  "why": "List has remove(int index) and remove(Object o). The int 1 matches remove(int) in phase 1, so index 1 goes. To remove the value, call nums.remove(Integer.valueOf(1))."
}
```

```predict-output
{
  "title": "An equals that takes a Dog",
  "code": [
    "import java.util.List;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        List<Dog> dogs = List.of(new Dog(\"Rex\"));",
    "        System.out.println(dogs.contains(new Dog(\"Rex\")));",
    "    }",
    "}",
    "",
    "class Dog {",
    "    String name;",
    "    Dog(String name) { this.name = name; }",
    "    public boolean equals(Dog other) {",
    "        return name.equals(other.name);",
    "    }",
    "}"
  ],
  "options": ["true", "false", "Compile error"],
  "answer": 1,
  "output": ["false"],
  "why": "equals(Dog) is a new overload, not an override of equals(Object). contains calls equals(Object), which Dog never overrode, so references are compared. Adding @Override would have flagged the mistake."
}
```

## In the interview

### "What is the difference between overloading and overriding?"

Overloading is several methods with the same name and different parameter lists, like `println(int)` and `println(String)`. The compiler picks one at compile time from the declared types of the arguments, which is why it's called compile-time polymorphism. Overriding is a subclass replacing an inherited method with the same signature, and the JVM picks it at run time from the object's class. So with `Animal a = new Dog()`, `feed(a)` calls `feed(Animal)`, while `a.speak()` runs Dog's `speak()`.

**Next they ask:** "How does the compiler choose between overloads?" In three phases: exact match or widening, then boxing, then varargs. The first phase with a match wins, within it the most specific overload wins, and if none is most specific the call doesn't compile.

### "Can you overload by return type? Can you overload `main`?"

Not by return type alone. A call such as `size()` doesn't say which return type it wants, so two methods that differ only in return type are a compile error: "method size() is already defined". Overloads may return different types as long as their parameters differ. `main` can be overloaded like any static method, but the JVM starts the program at `public static void main(String[] args)`. The other overloads run only when your code calls them.

**Next they ask:** "Does Java have operator overloading?" Not for your own classes. The language overloads a few operators itself, such as `+` for both numbers and String concatenation, but you can't define what `+` means for an `Account`.

> [!INTERVIEW]
> When you explain a tricky call, say which phase found the match and why the other overloads didn't qualify. "An int widens to long in phase 1, so boxing to Integer is never tried" shows you know the rule, not just the answer.

## Key takeaways

- Overloads are separate methods that share a name, and they must differ in the number, types or order of their parameters.
- The return type, parameter names, modifiers and declared exceptions are not part of the signature, so they can't tell two overloads apart.
- The compiler picks an overload from the declared types of the arguments, at compile time, and never looks at the objects.
- Resolution runs in three phases: exact match or widening, then boxing, then varargs. The first phase with a match wins.
- Within a phase the most specific overload wins, and if none is most specific, the call is ambiguous and doesn't compile.
- In a call that is both overloaded and overridden, the compiler fixes the signature and the JVM picks whose version of it runs.

## Test your knowledge

```lesson-check
{
  "id": "oop-20-widening",
  "label": "Quick check",
  "question": "A class has static void m(long x) and static void m(Integer x). Which one does m(7) call?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "m(long), because widening is tried before boxing", "feedback": "Correct. Widening an int to long is a phase 1 match, so the search ends before boxing is allowed." },
    { "id": "b", "text": "m(Integer), because 7 boxes into an Integer", "feedback": "No. Boxing belongs to phase 2, and phase 1 already found m(long) by widening." },
    { "id": "c", "text": "Neither, because the call is ambiguous", "feedback": "No. The two match in different phases, so they never compete. Phase 1 settles it." }
  ]
}
```

```lesson-check
{
  "id": "oop-20-declared-type",
  "label": "Quick check",
  "question": "With feed(Animal a) and feed(Dog d), and Animal pet = new Dog(), what decides which overload feed(pet) calls?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "The class of the object, Dog", "feedback": "No. That is how overrides are chosen. Overloads are chosen before any object exists." },
    { "id": "b", "text": "The declared type of pet, Animal", "feedback": "Correct. The compiler binds the call from the argument's declared type, so feed(Animal) runs." },
    { "id": "c", "text": "Whichever overload is written first in the class", "feedback": "No. The order in the file never matters. The parameter types and the argument's declared type do." }
  ]
}
```

```lesson-check
{
  "id": "oop-20-signature",
  "label": "Quick check",
  "question": "Which pair of methods can be declared in the same class?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "int size() and long size()", "feedback": "No. Only the return type differs, so the signatures are the same and the second is already defined." },
    { "id": "b", "text": "void area(int side) and void area(int width)", "feedback": "No. Parameter names are not part of the signature, so both are area(int)." },
    { "id": "c", "text": "void area(int side) and void area(long side)", "feedback": "Correct. The parameter types differ, so these are two overloads." }
  ]
}
```
