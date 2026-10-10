---
title: "Methods and this: the hidden parameter"
description: "Every Dog shares one bark method. How that one method finds the right dog, why name = name leaves a field null, how calls chain, and why static code has no this."
section: "Objects and Memory"
order: 5
---

Here is a small puzzle about methods:

```java
Dog rex = new Dog("Rex");
Dog fido = new Dog("Fido");
rex.bark();    // Rex: woof
fido.bark();   // Fido: woof
```

The `bark` method is written once, inside the `Dog` class, and its body is a single line that prints `name` followed by `: woof`. It never mentions Rex or Fido. Yet the same line prints a different name on each call. How does one piece of code know which dog it is working for?

The answer is a parameter you never wrote. Once you can see it, three other things make sense too: a constructor bug that leaves a field `null`, calls that chain like `order.add(250).add(400)`, and the compile error you get when `main` calls `bark()` on its own.

> [!IDEA]
> An instance method is a function with a hidden first parameter, `this`, which points at the object the method was called on.

## Objects get their own fields, but share their methods

When you create an object with `new`, the heap gets a fresh set of that object's fields, and nothing else. Two Dogs means two `name` fields. The methods are not copied into each object: `bark` exists exactly once, stored with the `Dog` class, and every Dog uses that one copy. That is why adding methods to a class never makes its objects bigger.

A method declared without the word `static`, like `bark`, is called an instance method, because you call it on an instance: one particular object of the class. In `rex.bark()`, the object before the dot is the one the method is called on, sometimes called the receiver. So the puzzle becomes: when the one shared `bark` runs, how does it reach the object before the dot?

Step through both calls and watch the `bark()` frame on the stack. It has a slot you never declared. (The constructor's `this.name = name` gets a section of its own further down.)

```heap-view
{
  "title": "One bark method, two dogs",
  "code": [
    "public class Kennel {",
    "    public static void main(String[] args) {",
    "        Dog rex = new Dog(\"Rex\");",
    "        Dog fido = new Dog(\"Fido\");",
    "        rex.bark();",
    "        fido.bark();",
    "    }",
    "}",
    "",
    "class Dog {",
    "    String name;",
    "    Dog(String name) { this.name = name; }",
    "",
    "    void bark() {",
    "        System.out.println(name + \": woof\");",
    "    }",
    "}"
  ],
  "steps": [
    {
      "line": 3,
      "caption": "new builds Rex on the heap, an object holding just his name field. rex holds an arrow to it.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }]
    },
    {
      "line": 4,
      "caption": "Two Dogs, two name fields. bark has to read one of them, but its code names neither.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "fido": "@fido" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "fido", "class": "Dog", "fields": { "name": "\"Fido\"" } }
      ]
    },
    {
      "line": 5,
      "caption": "rex.bark() pushes a frame for bark. Java copies rex's arrow into a slot you never declared: this.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@rex", "fido": "@fido" } },
        { "frame": "bark()", "vars": { "this": "@rex" } }
      ],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "fido", "class": "Dog", "fields": { "name": "\"Fido\"" } }
      ]
    },
    {
      "line": 15,
      "caption": "name here means this.name. this leads to Rex's object, so the line prints Rex.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@rex", "fido": "@fido" } },
        { "frame": "bark()", "vars": { "this": "@rex" } }
      ],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "fido", "class": "Dog", "fields": { "name": "\"Fido\"" } }
      ],
      "out": ["Rex: woof"]
    },
    {
      "line": 6,
      "caption": "The first call returned and its frame is gone. fido.bark() pushes a new frame, and this now holds fido's arrow.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@rex", "fido": "@fido" } },
        { "frame": "bark()", "vars": { "this": "@fido" } }
      ],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "fido", "class": "Dog", "fields": { "name": "\"Fido\"" } }
      ]
    },
    {
      "line": 15,
      "caption": "The same line runs again. The code did not change; only the object at the end of this did.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@rex", "fido": "@fido" } },
        { "frame": "bark()", "vars": { "this": "@fido" } }
      ],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "fido", "class": "Dog", "fields": { "name": "\"Fido\"" } }
      ],
      "out": ["Fido: woof"]
    },
    {
      "line": 7,
      "caption": "bark has returned, so no frame holds a this any more. this lives in a method's frame, never inside the object.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex", "fido": "@fido" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "fido", "class": "Dog", "fields": { "name": "\"Fido\"" } }
      ]
    }
  ]
}
```

That is the whole trick behind instance methods: Java keeps one copy of the code and, on every call, hands it the object to work on in a hidden slot named `this`.

## `this` is a parameter Java fills in for you

You could write `bark` without Java's help. Make it `static`, which means it belongs to the class and runs without any object, and pass the Dog in yourself as an ordinary parameter. Here are both versions in one class. Compare the two bodies:

```java title="Hidden.java"
public class Hidden {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        rex.bark();
        Dog.barkFor(rex);
    }
}

class Dog {
    String name;

    Dog(String name) {
        this.name = name;
    }

    void bark() {
        System.out.println(this.name + ": woof");
    }

    static void barkFor(Dog self) {
        System.out.println(self.name + ": woof");
    }
}
```

```text title="Output"
Rex: woof
Rex: woof
```

`barkFor` gets its Dog as a parameter called `self`, and you pass it by hand: `Dog.barkFor(rex)`. `bark` gets the same Dog as a hidden parameter called `this`, and Java passes it for you: `rex.bark()` means "run `bark` with `this` set to `rex`". The two bodies are the same apart from the name, and the compiled code agrees. `javap -c Dog`, the JDK's tool for printing compiled code, shows identical instructions for both, each starting by loading local variable 0, the method's first slot, which holds `this` in one and `self` in the other. Python shows this parameter openly, which is why every Python method starts with `self`.

This time `bark` spells out `this.name`, but plain `name` means the same thing, which is how the heap view above worked. When a name in an instance method isn't a local variable or a parameter, the compiler looks for a field of that name and reads it through `this`. Method calls work the same way: inside another Dog method, a plain `bark()` means `this.bark()`, on the same object.

`this` follows the rules of any parameter, with one exception. It holds a copy of the caller's arrow, so a method can change the object through it ([lesson 06](/learn/oop-java/06-pass-by-value) shows exactly how far that reaches). Unlike the parameters you write, it can't be pointed anywhere else: `this = other;` does not compile.

## A parameter with a field's name hides the field

Most constructors take one value per field, and Java programmers give each parameter the same name as its field, because the name tells callers what the value is for. That habit comes with a trap. Here is the constructor written without `this.`:

```java title="Bad: name = name assigns the parameter to itself"
class Dog {
    String name;

    Dog(String name) {
        name = name;
    }
}
```

Inside this constructor, two things are called `name`: the field and the parameter. When two declarations share a name, Java picks the nearest one, so the parameter hides the field. This is called shadowing. Both sides of `name = name` mean the parameter, so the line copies the parameter into itself. It compiles without a single warning, even with `javac -Xlint:all`.

Step through it with a `bark` call afterwards, and watch where each `name` lives:

```heap-view
{
  "title": "name = name never reaches the field",
  "code": [
    "public class Shadow {",
    "    public static void main(String[] args) {",
    "        Dog rex = new Dog(\"Rex\");",
    "        rex.bark();",
    "    }",
    "}",
    "",
    "class Dog {",
    "    String name;",
    "",
    "    Dog(String name) {",
    "        name = name;",
    "    }",
    "",
    "    void bark() {",
    "        System.out.println(name + \": woof\");",
    "    }",
    "}"
  ],
  "steps": [
    {
      "line": 11,
      "caption": "new makes a Dog whose name starts as null, then runs the constructor. Its frame holds this and the parameter name.",
      "stack": [
        { "frame": "main", "vars": {} },
        { "frame": "Dog(String name)", "vars": { "this": "@rex", "name": "\"Rex\"" } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": null } }]
    },
    {
      "line": 12,
      "caption": "Both sides mean the nearest name, the parameter. It copies \"Rex\" into itself, and nothing changes anywhere.",
      "stack": [
        { "frame": "main", "vars": {} },
        { "frame": "Dog(String name)", "vars": { "this": "@rex", "name": "\"Rex\"" } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": null } }]
    },
    {
      "line": 3,
      "caption": "The constructor returns and its frame, parameter and all, is gone. rex gets the arrow to a Dog with no name.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": null } }]
    },
    {
      "line": 16,
      "caption": "bark reads this.name, the field on the heap, which still holds its default value.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@rex" } },
        { "frame": "bark()", "vars": { "this": "@rex" } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": null } }],
      "out": ["null: woof"]
    }
  ]
}
```

The two `name`s were never in the same place. The parameter lives in the constructor's frame, the field lives in the object on the heap, and the only road from the frame to the object is `this`. So the fix is to take that road:

```java title="Good: this.name is the field, plain name is the parameter"
class Dog {
    String name;

    Dog(String name) {
        this.name = name;
    }
}
```

`this.name` starts from `this`, follows its arrow to the object being built, and picks that object's `name` field. The right-hand side is still the parameter. Now `new Dog("Rex")` really holds `"Rex"`, as it did in the first heap view.

> [!TIP]
> Most IDEs flag `name = name` as a variable assigned to itself. Treat that warning as an error, because the line is never what you meant.

## Returning `this` lets calls chain

Since `this` is just an arrow to the current object, a method can return it. The caller gets back the very same object and can call another method on it straight away, without naming the variable again. Writing calls one after another like this is called method chaining. Look at how `add` ends, and at what `==` says about the object it hands back:

```java title="Receipt.java"
public class Receipt {
    public static void main(String[] args) {
        Order order = new Order().add(250).add(400).add(150);
        System.out.println("Total: " + order.total());

        Order same = order.add(100);
        System.out.println(same == order);
        System.out.println("Total: " + order.total());
    }
}

class Order {
    private long total;

    Order add(long price) {
        total += price;
        return this;
    }

    long total() {
        return total;
    }
}
```

```text title="Output"
Total: 800
true
Total: 900
```

`new Order().add(250)` returns the new Order itself, so `.add(400)` runs on that same Order, and so on down the chain. `same == order` prints `true` because `add` handed back an arrow to the existing Order, not a copy. The two variables are aliases, two names for one object ([lesson 03](/learn/oop-java/03-references)), so the extra 100 landed in the one Order there is.

Java's own `StringBuilder.append` works this way, and so do the builders in [lesson 48](/learn/oop-java/48-builder). Chaining reads well when every call changes the same object, as `add` does here.

## Static code has no `this`

`this` is the object a method was called on. A static method, such as `main` or `barkFor`, is called on no object at all, so it has no `this`. That explains the error in this classic beginner program:

```java title="Dog.java"
public class Dog {
    String name = "Rex";

    void bark() {
        System.out.println(name + ": woof");
    }

    public static void main(String[] args) {
        bark();
    }
}
```

```text title="Output"
Dog.java:9: error: non-static method bark() cannot be referenced from a static context
        bark();
        ^
1 error
error: compilation failed
```

Inside `main`, a plain `bark()` means `this.bark()`, and `main` has no `this` to call it on. "Static context" is the compiler's name for code that runs without an object. The fix is to make an object and call the method on it, `new Dog().bark();`, the way `barkFor` was handed its Dog. Static code may use as many objects as it likes, but it has to create them or be given them, because none comes for free. [Lesson 08](/learn/oop-java/08-static) covers `static` in full.

## Common mistakes

Each of these compiles, and each one surprises people. Try them before you reveal the answer.

```predict-output
{
  "title": "A setter without this",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Dog rex = new Dog(\"Rex\");",
    "        rex.rename(\"Max\");",
    "        System.out.println(rex.name);",
    "    }",
    "}",
    "",
    "class Dog {",
    "    String name;",
    "    Dog(String name) { this.name = name; }",
    "    void rename(String name) {",
    "        name = name;",
    "    }",
    "}"
  ],
  "options": ["Max", "Rex", "null"],
  "answer": 1,
  "output": ["Rex"],
  "why": "The constructor used this.name, so the Dog starts as Rex. rename forgot it: both sides mean the parameter, so the field keeps its old value."
}
```

```predict-output
{
  "title": "A local with a field's name",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Account account = new Account();",
    "        account.deposit(50);",
    "        System.out.println(account.balance());",
    "    }",
    "}",
    "",
    "class Account {",
    "    private long balance = 100;",
    "",
    "    void deposit(long amount) {",
    "        long balance = this.balance;",
    "        balance += amount;",
    "    }",
    "",
    "    long balance() { return balance; }",
    "}"
  ],
  "options": ["150", "100", "50"],
  "answer": 1,
  "output": ["100"],
  "why": "long balance declares a local that shadows the field. balance += amount updates that copy, which vanishes when deposit returns. Only this.balance += amount changes the field."
}
```

```predict-output
{
  "title": "Two chains that look alike",
  "code": [
    "StringBuilder sb = new StringBuilder(\"rex\");",
    "sb.append(\"!\");",
    "String s = \"rex\";",
    "s.concat(\"!\");",
    "System.out.println(sb + \" \" + s);"
  ],
  "options": ["rex! rex!", "rex! rex", "rex rex"],
  "answer": 1,
  "output": ["rex! rex"],
  "why": "append changes the builder and returns this, so ignoring its result loses nothing. concat cannot change s. It returns a new String, and this code threw it away."
}
```

## In the interview

### "What is `this` in Java? Where can't you use it?"

`this` is a reference to the object the current instance method or constructor is running on. Java passes it as a hidden first parameter: `rex.bark()` runs Dog's one shared `bark` with `this` pointing at rex, which is how a plain field name like `name` finds the right object. You use it to tell a field from a parameter of the same name, as in `this.name = name`, to return the current object so calls can chain, and to pass the object to other code. You can't use it in static code, which runs without an object, and you can't assign to it.

**Next they ask:** "Why can't `main` call an instance method directly?" Because a plain `bark()` means `this.bark()`, and a static method has no `this`. It can still call `someDog.bark()` on an object it creates or is given.

**And then:** "Can `this` ever be null?" No. Calling a method through a null reference throws a NullPointerException before the method starts, so inside an instance method `this` always points at a real object.

## Key takeaways

- An object holds only its fields; each method exists once, with the class, and every object shares it.
- An instance method gets a hidden first parameter, `this`, which holds an arrow to the object the method was called on.
- Inside an instance method, a plain field or method name means `this.name` or `this.method()`.
- A parameter or local variable with a field's name shadows the field, so write `this.name = name` to reach the field.
- Returning `this` hands back the same object, not a copy, which is what lets calls chain.
- Static methods run on no object, so they have no `this`, and a plain call to an instance method from them does not compile.

## Test your knowledge

```lesson-check
{
  "id": "oop-05-one-bark",
  "label": "Quick check",
  "question": "rex.bark() and fido.bark() both run. Which statement is true?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Each Dog object carries its own copy of bark's code.", "feedback": "No. Objects hold only their fields. bark exists once, with the Dog class." },
    { "id": "b", "text": "The same bark code runs twice, with this pointing at a different Dog each time.", "feedback": "Correct. Each call gets a fresh frame, and its this slot holds the arrow from before the dot." },
    { "id": "c", "text": "bark reads name from the Dog that was created most recently.", "feedback": "No. Inside bark, name means this.name, and this is the Dog the method was called on." }
  ]
}
```

```lesson-check
{
  "id": "oop-05-shadowed-field",
  "label": "Quick check",
  "question": "A constructor is written Dog(String name) { name = name; }. After new Dog(\"Rex\"), what does the object's name field hold?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "null", "feedback": "Correct. Both sides mean the parameter, so the field keeps its default value." },
    { "id": "b", "text": "\"Rex\"", "feedback": "No. That needs this.name = name. Without this., the line never reaches the field." },
    { "id": "c", "text": "Nothing: it does not compile.", "feedback": "No. Assigning a parameter to itself is legal Java, which is why the bug slips through." }
  ]
}
```

```lesson-check
{
  "id": "oop-05-static-no-this",
  "label": "Quick check",
  "question": "Why does a plain bark() call inside static main fail to compile?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Because main may only call methods of other classes.", "feedback": "No. main can call static methods of its own class without any problem." },
    { "id": "b", "text": "Because static methods cannot use objects at all.", "feedback": "No. Static code can call new Dog().bark() or use any Dog it is given. It just has no this." },
    { "id": "c", "text": "Because bark() means this.bark(), and main runs on no object, so it has no this.", "feedback": "Correct. Give the call an object, such as new Dog().bark(), and it compiles." }
  ]
}
```
