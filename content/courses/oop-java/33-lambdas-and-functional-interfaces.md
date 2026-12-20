---
title: "Lambdas: a whole object in one line"
description: "A lambda is a short way to create an object that implements an interface with one abstract method. Functional interfaces, method references, what a lambda captures, and what this means inside one."
section: "Java's Special Class Forms"
order: 33
---

Here is a line you have probably seen many times:

```java
List<String> names = new ArrayList<>(List.of("max", "Rex", "bo"));
names.sort((a, b) -> a.compareToIgnoreCase(b));
System.out.println(names);   // [bo, max, Rex]
```

`sort` asks for a `Comparator<String>`, and `Comparator` is an interface. A method can't be handed an interface on its own: it needs an object whose class implements it. Yet this line names no class and never says `new`. So what did `sort` actually receive?

It received an object, built by the arrow expression in the middle. Once you see a lambda as an object, the rules that confuse people (which interfaces it works with, which variables it may use, what `this` means inside it) all follow from that one fact.

> [!IDEA]
> A lambda is a short way to create an object that implements an interface with one abstract method.

## To pass code, Java passes an object

Java methods take values and references to objects, never a loose piece of code. So when `sort` needs your rule for ordering two names, the rule has to live inside an object, in a method `sort` knows how to call. `Comparator` is the contract for that. It promises one method, `compare(a, b)`, which returns a negative number when `a` comes first, zero for a tie, and a positive number when `b` comes first.

Before Java 8, that meant writing a class. Watch the two lines of output: the first sort uses the natural order of strings, the second uses the class.

```java title="SortNames.java"
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

public class SortNames {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>(List.of("max", "Rex", "bo"));
        Collections.sort(names);
        System.out.println(names);
        names.sort(new IgnoreCase());
        System.out.println(names);
    }
}

class IgnoreCase implements Comparator<String> {
    @Override
    public int compare(String a, String b) {
        return a.compareToIgnoreCase(b);
    }
}
```

```text title="Output"
[Rex, bo, max]
[bo, max, Rex]
```

Natural order puts `Rex` first, because capital letters sort before lowercase ones. `IgnoreCase` fixes that, but it took a whole class to carry one line of real work, `return a.compareToIgnoreCase(b);`. `sort` calls `compare` every time it needs to order two names, and never cares which class it was given.

## A lambda builds the same object in one line

An anonymous class ([lesson 32](/learn/oop-java/32-nested-and-inner-classes)) is a class with no name, written right where its one object is created. It drops the class name but keeps most of the ceremony. A lambda drops the rest. Here is the same comparator written three ways. Each tab runs and prints the same list, so look at what each one leaves out:

```code-compare
{
  "title": "One comparator, three spellings",
  "panes": [
    {
      "label": "Anonymous class",
      "tone": "neutral",
      "code": [
        "List<String> names = new ArrayList<>(List.of(\"max\", \"Rex\", \"bo\"));",
        "Comparator<String> ignoreCase = new Comparator<String>() {",
        "    @Override",
        "    public int compare(String a, String b) {",
        "        return a.compareToIgnoreCase(b);",
        "    }",
        "};",
        "names.sort(ignoreCase);",
        "System.out.println(names);"
      ],
      "notes": [
        { "line": 2, "text": "new plus the interface name: an object of a class that has no name." },
        { "line": 5, "text": "The only line that does real work." }
      ],
      "output": ["[bo, max, Rex]"]
    },
    {
      "label": "Lambda",
      "tone": "neutral",
      "code": [
        "List<String> names = new ArrayList<>(List.of(\"max\", \"Rex\", \"bo\"));",
        "Comparator<String> ignoreCase = (a, b) -> a.compareToIgnoreCase(b);",
        "names.sort(ignoreCase);",
        "System.out.println(names);"
      ],
      "notes": [
        { "line": 2, "text": "Parameters, an arrow, a body. The types and the return come from compare, the one method Comparator asks for." }
      ],
      "output": ["[bo, max, Rex]"]
    },
    {
      "label": "Method reference",
      "tone": "neutral",
      "code": [
        "List<String> names = new ArrayList<>(List.of(\"max\", \"Rex\", \"bo\"));",
        "Comparator<String> ignoreCase = String::compareToIgnoreCase;",
        "names.sort(ignoreCase);",
        "System.out.println(names);"
      ],
      "notes": [
        { "line": 2, "text": "Names the method to call. The first parameter becomes the object it runs on: a.compareToIgnoreCase(b)." }
      ],
      "output": ["[bo, max, Rex]"]
    }
  ],
  "verdict": "Three spellings, one result: an object whose compare method holds the rule. The shorter forms let the compiler fill in what the type already says."
}
```

A lambda has three parts: the parameters `(a, b)`, an arrow, and a body. What you don't write is the interface name, the method name, the parameter types and `return`. The compiler takes all of them from the lambda's target type, the type it is assigned or passed to. Here that is `Comparator<String>`, whose one abstract method is `int compare(String a, String b)`, so `a` and `b` are Strings and the body's value is what `compare` returns.

The syntax bends to fit the method it implements:

```java
Runnable hello = () -> System.out.println("Hi");   // no parameters
Predicate<Dog> old = d -> d.age > 8;                // one parameter, no parentheses
Comparator<Dog> byAge = (a, b) -> {                 // a block body needs return
    return Integer.compare(a.age, b.age);
};
```

The third pane is a method reference, written with `::`. When a lambda does nothing but call one method that already exists, you can name that method instead. There are four kinds, and each is shorthand for a lambda:

| Kind | Method reference | The lambda it stands for |
| --- | --- | --- |
| a static method | `Integer::parseInt` | `s -> Integer.parseInt(s)` |
| a method of one particular object | `System.out::println` | `x -> System.out.println(x)` |
| a method of the first parameter | `String::compareToIgnoreCase` | `(a, b) -> a.compareToIgnoreCase(b)` |
| a constructor | `ArrayList::new` | `() -> new ArrayList<>()` |

## A functional interface has exactly one abstract method

A lambda hands the compiler one method body with no name attached. That only works if the target interface has exactly one method left to write, so there is no question which method the body is for. An interface like that is called a functional interface. `Runnable`, `Comparator` and every interface in `java.util.function` are functional interfaces.

"One abstract method" counts only what a class would still have to write. Default and static methods already have bodies, so they don't count, and `Comparator` has many defaults, such as `reversed()`. Methods that `Object` already provides don't count either, which is why `Comparator` can redeclare `equals` and still qualify.

You can declare your own. Here a checkout charges a fee, and the fee rule is the part that varies, so it becomes an interface with one method. Click through both files and watch three checkouts get three different rules, each one a lambda:

```java title="FeeRule.java"
@FunctionalInterface
public interface FeeRule {
    long fee(long amount);
}
```

```java title="Checkout.java"
public class Checkout {
    private final FeeRule rule;

    Checkout(FeeRule rule) {
        this.rule = rule;
    }

    long total(long amount) {
        return amount + rule.fee(amount);
    }

    public static void main(String[] args) {
        Checkout card = new Checkout(amount -> amount * 2 / 100);
        Checkout upi = new Checkout(amount -> 0);
        Checkout sale = new Checkout(amount -> Math.min(amount / 100, 500));
        System.out.println("Card: " + card.total(10_000));
        System.out.println("UPI: " + upi.total(10_000));
        System.out.println("Sale: " + sale.total(100_000));
    }
}
```

```text title="Output"
Card: 10200
UPI: 10000
Sale: 100500
```

`Checkout` never asks which rule it holds. It calls `rule.fee(amount)`, and the object it was given answers. That is the Strategy pattern ([lesson 54](/learn/oop-java/54-strategy)): put the part that varies behind an interface, and plug in one object per variant. Before lambdas every variant was a class; now a one-line rule is a one-line lambda.

`@FunctionalInterface` is optional, but it asks the compiler to guard the promise. Say someone later adds a second abstract method to `FeeRule`, and a lambda still uses it:

```java title="Rules.java"
public class Rules {
    public static void main(String[] args) {
        FeeRule upi = amount -> 0;
        System.out.println(upi.fee(10_000));
    }
}

@FunctionalInterface
interface FeeRule {
    long fee(long amount);

    String label();
}
```

```text title="Output"
Rules.java:3: error: incompatible types: FeeRule is not a functional interface
        FeeRule upi = amount -> 0;
                      ^
    multiple non-overriding abstract methods found in interface FeeRule
Rules.java:8: error: Unexpected @FunctionalInterface annotation
@FunctionalInterface
^
  FeeRule is not a functional interface
    multiple non-overriding abstract methods found in interface FeeRule
2 errors
error: compilation failed
```

The lambda breaks, because there are now two methods it could be for. The second error is the annotation's: it points at the interface, where the mistake was made. Without it you would get only the first kind, once for every lambda that uses `FeeRule`, in files far from the edit that broke them.

## Four interfaces cover most lambdas

You rarely need to declare your own, because `java.util.function` already has an interface for each common shape of method. Four of them do most of the work:

| Interface | Its one method | Takes | Gives back | For example |
| --- | --- | --- | --- | --- |
| `Function<T, R>` | `R apply(T t)` | a value | another value | a Dog's name |
| `Predicate<T>` | `boolean test(T t)` | a value | true or false | is this Dog a senior? |
| `Supplier<T>` | `T get()` | nothing | a value | a new puppy |
| `Consumer<T>` | `void accept(T t)` | a value | nothing | print a Dog |

Here are all four on the same Dogs. Each lambda is stored in a variable first and called later through its interface's method:

```java title="Kennel.java"
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.function.Supplier;

public class Kennel {
    public static void main(String[] args) {
        Supplier<Dog> puppy = () -> new Dog("Bo", 1);
        Function<Dog, String> nameOf = d -> d.name;
        Predicate<Dog> senior = d -> d.age >= 8;
        Consumer<Dog> show = d -> System.out.println(d.name + " is " + d.age);

        Dog bo = puppy.get();
        Dog rex = new Dog("Rex", 9);
        show.accept(bo);
        System.out.println(nameOf.apply(rex) + " is senior: " + senior.test(rex));

        Predicate<Dog> young = senior.negate();
        System.out.println("Bo is young: " + young.test(bo));
    }
}
```

```java title="Dog.java"
public class Dog {
    String name;
    int age;

    Dog(String name, int age) {
        this.name = name;
        this.age = age;
    }
}
```

```text title="Output"
Bo is 1
Rex is senior: true
Bo is young: true
```

`senior.negate()` is a default method on `Predicate` that returns a new predicate with the opposite answer. Because lambdas are objects, their interfaces can give them methods like this for combining them. The rest of `java.util.function` is mostly variations on these four: `BiFunction` takes two arguments, and `IntPredicate` and its relatives take primitives, so no `int` gets boxed.

## A lambda keeps a copy of each local it uses

A lambda can use the local variables of the method around it, which is called capturing them. Step through to see where a captured value lives, and when the lambda's body actually runs:

```heap-view
{
  "title": "A lambda is an object holding what it captured",
  "code": [
    "int minAge = 3;",
    "Predicate<Dog> grownUp = d -> d.age >= minAge;",
    "Dog bo = new Dog(\"Bo\", 2);",
    "System.out.println(grownUp.test(bo));"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "minAge is a plain local: the number 3, in main's frame.",
      "stack": [{ "frame": "main", "vars": { "minAge": 3 } }]
    },
    {
      "line": 2,
      "caption": "This line builds one object that implements Predicate and copies minAge into it. The body has not run.",
      "stack": [{ "frame": "main", "vars": { "minAge": 3, "grownUp": "@lam" } }],
      "heap": [{ "id": "lam", "class": "lambda (Predicate)", "fields": { "minAge": 3 } }]
    },
    {
      "line": 3,
      "caption": "A Dog to test. The lambda object is not involved yet.",
      "stack": [{ "frame": "main", "vars": { "minAge": 3, "grownUp": "@lam", "bo": "@bo" } }],
      "heap": [
        { "id": "lam", "class": "lambda (Predicate)", "fields": { "minAge": 3 } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"", "age": 2 } }
      ]
    },
    {
      "line": 2,
      "caption": "grownUp.test(bo) runs the body in a frame of its own. It reads minAge from the lambda's copy, not from main.",
      "stack": [
        { "frame": "main", "vars": { "minAge": 3, "grownUp": "@lam", "bo": "@bo" } },
        { "frame": "test(Dog d)", "vars": { "d": "@bo" } }
      ],
      "heap": [
        { "id": "lam", "class": "lambda (Predicate)", "fields": { "minAge": 3 } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"", "age": 2 } }
      ]
    },
    {
      "line": 4,
      "caption": "Bo is 2, below the copied 3, so test returns false and main prints it.",
      "stack": [{ "frame": "main", "vars": { "minAge": 3, "grownUp": "@lam", "bo": "@bo" } }],
      "heap": [
        { "id": "lam", "class": "lambda (Predicate)", "fields": { "minAge": 3 } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"", "age": 2 } }
      ],
      "out": ["false"]
    }
  ]
}
```

So a lambda is created in one place and run in another, and when it runs it reads its own copy of `minAge`.

The copy is the reason for the rule from [lesson 17](/learn/oop-java/17-final): a local variable used in a lambda must be effectively final, meaning nothing assigns it after its first value. If `minAge` could change after line 2, the lambda's copy would silently go stale, so Java refuses to compile the change instead.

Fields work differently. A lambda that uses a field reaches it through `this`, so what it captures is an arrow to the enclosing object, not a copy of the field. The field may change, and the lambda sees the new value.

> [!WARNING]
> A lambda that uses `this`, a field or an instance method holds an arrow to the enclosing object, so that object stays alive as long as the lambda does. Think twice before storing one somewhere long-lived, such as a list of listeners.

## Inside a lambda, `this` is the object around it

So which object is `this` inside a lambda? A lambda's body belongs to the method it's written in, so every name in it, `this` included, means what it means just outside the lambda. An anonymous class is a class of its own, so inside it `this` is the anonymous object. Watch both print `this` from inside the same `Dog`:

```java title="Scopes.java"
public class Scopes {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        rex.lambda().run();
        rex.anonymous().run();
    }
}

class Dog {
    private final String name;

    Dog(String name) { this.name = name; }

    Runnable lambda() {
        return () -> System.out.println("lambda: this is " + this);
    }

    Runnable anonymous() {
        return new Runnable() {
            public void run() { System.out.println("anonymous: this is " + this); }

            public String toString() { return "the Runnable"; }
        };
    }

    public String toString() { return "Dog " + name; }
}
```

```text title="Output"
lambda: this is Dog Rex
anonymous: this is the Runnable
```

The lambda printed the Dog, because `this` inside it is the Dog whose method created it. The anonymous class printed its own `toString`, because there `this` is the `Runnable` object. Only the anonymous class could have a `toString` of its own at all: a lambda supplies exactly one method and nothing more. Here is the full comparison interviewers expect:

| | Lambda | Anonymous class |
| --- | --- | --- |
| What it can implement | an interface with one abstract method | any interface, or it can extend a class |
| Fields and extra methods | none you can declare | as many as it needs |
| `this` inside it | the enclosing object | the anonymous object |
| Locals it uses | must be effectively final | must be effectively final |
| After compiling | no class file; the JVM makes its class at run time | a class file of its own, such as `Dog$1.class` |

Choose a lambda when the code is one small behaviour. Choose a class, anonymous or named, when it needs state, several methods or a `this` of its own.

## Common mistakes

```predict-output
{
  "title": "Counting inside a lambda",
  "code": [
    "List<String> names = List.of(\"Rex\", \"Bo\", \"Max\");",
    "int count = 0;",
    "names.forEach(name -> count++);",
    "System.out.println(count);"
  ],
  "options": ["3", "0", "Compile error"],
  "answer": 2,
  "error": "local variables referenced from a lambda expression must be final or effectively final",
  "why": "count++ assigns count, so it isn't effectively final, and the lambda would only hold a copy to add to. Use names.size(), or count with a plain loop."
}
```

```predict-output
{
  "title": "A field changed after the lambda was made",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Dog rex = new Dog(\"Rex\");",
    "        Runnable greet = rex.greeter();",
    "        rex.name = \"Max\";",
    "        greet.run();",
    "    }",
    "}",
    "",
    "class Dog {",
    "    String name;",
    "",
    "    Dog(String name) { this.name = name; }",
    "",
    "    Runnable greeter() {",
    "        return () -> System.out.println(\"Hi \" + name);",
    "    }",
    "}"
  ],
  "options": ["Hi Rex", "Hi Max", "Compile error"],
  "answer": 1,
  "output": ["Hi Max"],
  "why": "name is a field, not a local, so the rule about effectively final doesn't apply. The lambda captured this, an arrow to the Dog, and reads name through it when it runs."
}
```

```predict-output
{
  "title": "this.name inside an anonymous class",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        new Dog().greeter().run();",
    "    }",
    "}",
    "",
    "class Dog {",
    "    String name = \"Rex\";",
    "",
    "    Runnable greeter() {",
    "        return new Runnable() {",
    "            public void run() {",
    "                System.out.println(\"Hi \" + this.name);",
    "            }",
    "        };",
    "    }",
    "}"
  ],
  "options": ["Hi Rex", "Hi null", "Compile error"],
  "answer": 2,
  "error": "error: cannot find symbol",
  "why": "Here this is the anonymous Runnable, and Runnable has no name field. Plain name or Dog.this.name finds the Dog's field. Written as a lambda, this.name would work."
}
```

```predict-output
{
  "title": "A lambda with var",
  "code": [
    "var greet = () -> System.out.println(\"Hi\");",
    "greet.run();"
  ],
  "options": ["Hi", "Compile error", "Nothing is printed"],
  "answer": 1,
  "error": "lambda expression needs an explicit target-type",
  "why": "A lambda has no type of its own. The compiler needs a target type, such as Runnable, to know which interface the object implements, and var gives it none."
}
```

## In the interview

### "What is a functional interface?"

An interface with exactly one abstract method, such as `Runnable`, `Comparator` or `Predicate`. That single method is what makes lambdas possible: a lambda supplies one unnamed method body, and the target interface's one abstract method tells the compiler which method it implements and with what parameter and return types. Default and static methods don't count, and neither do methods `Object` already has, which is why `Comparator` qualifies despite declaring `equals`. `@FunctionalInterface` is optional and makes the compiler reject a second abstract method.

**Next they ask:** "Name the main ones in `java.util.function`." `Function` turns a value into another, `Predicate` tests a value, `Supplier` produces a value from nothing, and `Consumer` takes a value and returns nothing.

### "Lambda vs anonymous class?"

Both create an object that implements an interface, and both may capture only effectively final locals. An anonymous class is a full class: it can implement an interface with several methods or extend a class, hold fields, and inside it `this` is the anonymous object. A lambda only implements a functional interface, can't declare fields, and `this` means the enclosing object. The compiler writes a class file for each anonymous class, while a lambda's body becomes a method of the enclosing class and the JVM builds its object at run time.

**Next they ask:** "What is a method reference?" A lambda that only calls one existing method, written by naming the method: `String::compareToIgnoreCase` means `(a, b) -> a.compareToIgnoreCase(b)`. It can name a static method, a method of one object, a method of the first parameter, or a constructor.

## Key takeaways

- A lambda is a short way to create an object that implements a functional interface, an interface with exactly one abstract method.
- The compiler reads a lambda against its target type, which supplies the interface, the method, and the parameter and return types.
- A method reference such as `String::compareToIgnoreCase` is a lambda that only calls one existing method.
- `Function`, `Predicate`, `Supplier` and `Consumer` cover most needs; declare your own interface, marked `@FunctionalInterface`, when a name like `FeeRule` helps.
- A lambda holds copies of the locals it uses, so they must be effectively final, while fields are read through `this` and may change.
- Inside a lambda `this` is the enclosing object; inside an anonymous class it is the anonymous object.

## Test your knowledge

```lesson-check
{
  "id": "oop-33-which-target",
  "label": "Quick check",
  "question": "Which of these can a lambda implement?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "An interface with two abstract methods", "feedback": "No. A lambda supplies one body, so the compiler couldn't tell which of the two methods it is for." },
    { "id": "b", "text": "An abstract class with one abstract method", "feedback": "No. A lambda can only implement an interface. An abstract class needs a real subclass, named or anonymous." },
    { "id": "c", "text": "An interface with one abstract method and three default methods", "feedback": "Correct. Defaults already have bodies, so exactly one method is left to write, which makes it a functional interface." }
  ]
}
```

```lesson-check
{
  "id": "oop-33-method-reference",
  "label": "Quick check",
  "question": "Comparator<String> c = String::compareToIgnoreCase; stands for which lambda?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "(a, b) -> a.compareToIgnoreCase(b)", "feedback": "Correct. compareToIgnoreCase is an instance method, so the first parameter becomes the object it runs on." },
    { "id": "b", "text": "(a, b) -> b.compareToIgnoreCase(a)", "feedback": "No. That would sort in reverse. The first parameter is the object the method runs on, the second is its argument." },
    { "id": "c", "text": "(a, b) -> String.compareToIgnoreCase(a, b)", "feedback": "No. String has no static compareToIgnoreCase. The reference calls the instance method on the first parameter." }
  ]
}
```

```lesson-check
{
  "id": "oop-33-capture-rule",
  "label": "Quick check",
  "question": "A method sets int limit = 5, creates Predicate<Integer> big = n -> n > limit, and later runs limit = 10. What happens?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "big uses 10, the latest value", "feedback": "No. A lambda never sees a local change. It holds a copy, which is why Java forbids the change." },
    { "id": "b", "text": "The method does not compile", "feedback": "Correct. limit is assigned twice, so it isn't effectively final, and a lambda may not capture it." },
    { "id": "c", "text": "big keeps using 5, the value it copied", "feedback": "No. That is what the copy would do, so Java refuses to compile the change rather than leave a stale copy." }
  ]
}
```
